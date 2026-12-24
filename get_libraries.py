#!/usr/bin/env python3
"""Fetch the outside libraries GradeLoop runs on, into lib/.

GradeLoop's own files are under the MIT License (see LICENSE). The libraries
the pages run on are not part of this repository: this script downloads each
one, once, from the project's own official distribution, checks every file
against the SHA-256 written in lib_sources.json, and saves it in lib/ together with that
library's own licence text. After that GradeLoop runs with no network.
Any file in lib/ that lib_sources.json does not list (an earlier release's
library, after an update) is removed, and each one is named.

Run it from the GradeLoop folder:
    python get_libraries.py              remove what is not listed, download
                                         what is missing, check all
    python get_libraries.py --check      check lib/ only, change nothing; a
                                         file not listed is reported as a failure
    python get_libraries.py --from DIR   take files from another lib/ folder
                                         when their SHA-256 matches, download
                                         the rest
    python get_libraries.py --sbom       write sbom.cdx.json, the same list in
                                         a standard format (CycloneDX 1.5);
                                         download nothing, change nothing else

Needs only Python 3.8 or later; nothing else to install. The start scripts run
it for you the first time.
"""
import argparse
import hashlib
import io
import json
import os
import re
import shutil
import ssl
import sys
import tarfile
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, "lib")

# The list of libraries, with the download of each and the SHA-256 of every file taken from it, is in
# lib_sources.json, which start_GradeLoop.ps1 (the Windows starter without Python) reads too: one list for both.
# Each source is one download; "member" is the path inside the archive, or null for the download itself.
with open(os.path.join(HERE, "lib_sources.json"), encoding="utf-8") as _f:
    SOURCES = [{"name": s["name"], "url": s["url"],
                "files": {x["path"]: (x["member"], x["sha256"]) for x in s["files"]}} for s in json.load(_f)]


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def file_sha(path):
    with open(path, "rb") as f:
        return sha256(f.read())


def save(rel, data):
    path = os.path.join(LIB, *rel.split("/"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".part"
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, path)


# Python's own list of trusted certificates, or, where that list is empty, the one the operating system keeps.
# Python installed from python.org on a Mac starts with an empty list until its "Install Certificates" step is run,
# and every download then fails with CERTIFICATE_VERIFY_FAILED; macOS keeps its own list in /etc/ssl/cert.pem.
# Either way the website's certificate is checked, and every file is checked again against its SHA-256 below.
SYSTEM_CERTS = ("/etc/ssl/cert.pem", "/etc/ssl/certs/ca-certificates.crt", "/etc/pki/tls/certs/ca-bundle.crt")


def tls_context():
    ctx = ssl.create_default_context()
    if not ctx.cert_store_stats().get("x509_ca"):
        for f in SYSTEM_CERTS:
            if os.path.isfile(f):
                ctx.load_verify_locations(cafile=f)
                break
    return ctx


TLS = tls_context()


def download(url):
    req = urllib.request.Request(url, headers={"User-Agent": "GradeLoop-get_libraries"})
    with urllib.request.urlopen(req, timeout=120, context=TLS) as r:
        return r.read()


# Files in lib/ that lib_sources.json does not list, such as an earlier GradeLoop's libraries, are removed: no page
# loads them, but a security scanner on the computer would still report an old library (ruling of the lead maintainer,
# 17 December 2026). Only files inside lib/; lib/README.md is GradeLoop's own and stays.
# One rule in two languages: start_GradeLoop.ps1 (the Windows starter, which needs no Python) does the same before it
# fetches; tests/check_lib_cleanup.py checks that both keep the same rule.
KEEP = {"README.md"}


def unlisted():
    listed = {rel for s in SOURCES for rel in s["files"]} | KEEP
    out = []
    for d, _, names in os.walk(LIB):
        for n in names:
            rel = os.path.relpath(os.path.join(d, n), LIB).replace(os.sep, "/")
            if rel not in listed:
                out.append(rel)
    return sorted(out)


# The software bill of materials (ruling E114): lib_sources.json in a standard format, CycloneDX 1.5, for the tools that
# institutions read such lists with. A name in lib_sources.json reads "pdf.js 6.5.438 (Apache 2.0)": the name, the version
# (a licence text has none) and the licence. No time and no random number goes in, and the line ends are always LF, so
# the same list always gives the same bytes, on every system. tests/check_sbom.py checks it.
SBOM = "sbom.cdx.json"
NPM = re.compile(r"^https://registry\.npmjs\.org/((?:@[^/]+/)?[^/]+)/-/[^/]+-(\d[^/]*)\.tgz$")


def sbom_bytes():
    components = []
    for s in SOURCES:
        what, licence = re.match(r"^(.*?) \((.*)\)$", s["name"]).groups()
        named = re.match(r"^(.*?) (\d+(?:\.\d+)+)(?: .*)?$", what)
        c = {"type": "library", "name": named.group(1) if named else what}
        if named:
            c["version"] = named.group(2)
        c["description"] = s["name"]
        c["licenses"] = [{"license": {"name": licence}}]
        npm = NPM.match(s["url"])
        if npm:
            c["purl"] = "pkg:npm/%s@%s" % (npm.group(1).replace("@", "%40"), npm.group(2))
        c["externalReferences"] = [{"type": "distribution", "url": s["url"]}]
        c["components"] = [{"type": "file", "name": rel, "hashes": [{"alg": "SHA-256", "content": want}]}
                           for rel, (member, want) in s["files"].items()]
        components.append(c)
    bom = {"bomFormat": "CycloneDX", "specVersion": "1.5", "version": 1, "components": components}
    return (json.dumps(bom, indent=1, ensure_ascii=True) + "\n").encode("ascii")


def main():
    ap = argparse.ArgumentParser(description="Fetch GradeLoop's outside libraries into lib/.")
    ap.add_argument("--check", action="store_true", help="check lib/ only; download nothing")
    ap.add_argument("--from", dest="src", help="another lib/ folder to copy matching files from")
    ap.add_argument("--sbom", action="store_true", help="write sbom.cdx.json from lib_sources.json; download nothing")
    a = ap.parse_args()

    if a.sbom:
        with open(os.path.join(HERE, SBOM), "wb") as f:
            f.write(sbom_bytes())
        print("written: %s, %d libraries and licence texts, %d files." % (SBOM, len(SOURCES), sum(len(s["files"]) for s in SOURCES)))
        return 0

    # 1 What is already in place and correct
    missing = {}
    for s in SOURCES:
        for rel, (member, want) in s["files"].items():
            p = os.path.join(LIB, *rel.split("/"))
            if not (os.path.isfile(p) and file_sha(p) == want):
                missing.setdefault(s["name"], []).append(rel)
    total = sum(len(s["files"]) for s in SOURCES)
    if a.check:
        bad = sum(len(v) for v in missing.values())
        print("lib/: %d of %d files present and correct." % (total - bad, total))
        for n, rels in missing.items():
            for rel in rels:
                print("  missing or changed: lib/%s  (%s)" % (rel, n))
        extra = unlisted()
        for rel in extra:
            print("  not listed in lib_sources.json: lib/%s  (python get_libraries.py removes it)" % rel)
        return 0 if not bad and not extra else 1

    # 1b Remove what lib_sources.json no longer lists, inside lib/ only, each file named
    for rel in unlisted():
        os.remove(os.path.join(LIB, *rel.split("/")))
        print("removed  lib/%s  (not in lib_sources.json)" % rel)

    # 2 Copy what another lib/ folder already holds, byte for byte
    if a.src:
        for s in SOURCES:
            for rel, (member, want) in s["files"].items():
                if rel not in missing.get(s["name"], []):
                    continue
                q = os.path.join(a.src, *rel.split("/"))
                if os.path.isfile(q) and file_sha(q) == want:
                    with open(q, "rb") as f:
                        save(rel, f.read())
                    missing[s["name"]].remove(rel)
                    print("copied   lib/%s" % rel)

    # 3 Download the rest
    failed = []
    for s in SOURCES:
        need = missing.get(s["name"])
        if not need:
            continue
        print("download %s\n         %s" % (s["name"], s["url"]))
        try:
            blob = download(s["url"])
        except Exception as e:  # noqa: BLE001 (report every failure plainly)
            failed.append("%s: %s" % (s["url"], e))
            continue
        tar = None
        for rel in need:
            member, want = s["files"][rel]
            if member is None:
                data = blob
            else:
                if tar is None:
                    tar = tarfile.open(fileobj=io.BytesIO(blob), mode="r:*")
                try:
                    data = tar.extractfile(member).read()
                except (KeyError, AttributeError):
                    failed.append("%s: %s not in the download" % (rel, member))
                    continue
            if sha256(data) != want:
                failed.append("lib/%s: SHA-256 does not match; not saved" % rel)
                continue
            save(rel, data)
            print("saved    lib/%s" % rel)

    if failed:
        print("\nNot done:")
        for f in failed:
            print("  " + f)
        print("Nothing above was changed by a failed download.")
        if any("CERTIFICATE_VERIFY_FAILED" in f for f in failed):
            print("Python could not check the websites' certificates. On a Mac with Python from python.org:")
            print("open Applications, then the Python 3 folder, double-click Install Certificates.command, and run this again.")
        else:
            print("Check the internet connection and run this again.")
        return 1
    print("\nlib/ is complete: %d files, each checked against its SHA-256." % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
