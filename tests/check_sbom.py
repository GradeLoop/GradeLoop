"""Check sbom.cdx.json, the software bill of materials: the outside libraries of lib_sources.json in CycloneDX 1.5 (ruling E114).

    python tests/check_sbom.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install, no network)

Step: none; the check covers the list of outside libraries. Invariants: none is touched (no student data, no connection).

Why: an institution's tools read this file in place of lib_sources.json, so the two must never differ. The checks:
  1. made again in a temporary folder that holds only get_libraries.py and lib_sources.json, the file is byte for byte the
     committed one, and nothing else is written there. (Where Git turned the committed file's line ends into Windows', they
     are read as LF; the script itself always writes LF.)
  2. every file of lib_sources.json, with its SHA-256, is in it, under the library it comes from, and nothing else is
  3. each library's name, version, licence and download address are those of lib_sources.json; an npm one has its purl
  4. it has the fields CycloneDX 1.5 requires, with allowed values, and no time or serial number
  5. planted faults, each caught: one SHA-256 changed in sbom.cdx.json; one file left out; one library's version changed
It ends with PASS (exit 0) or FAIL (exit 1), with one line per check.
"""
import copy
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def problems(bom, sources):
    """Every way bom fails to be the CycloneDX 1.5 form of sources."""
    out = []
    if bom.get("bomFormat") != "CycloneDX" or bom.get("specVersion") != "1.5" or type(bom.get("version")) is not int or bom["version"] < 1:
        out.append("4: the required fields of a CycloneDX 1.5 file")
    if set(bom) != {"bomFormat", "specVersion", "version", "components"}:
        out.append("4: a field that is not expected, such as a time or a serial number: %s" % sorted(bom))
    comps = bom.get("components", [])
    if len(comps) != len(sources):
        out.append("2: %d libraries, not %d" % (len(comps), len(sources)))
    for c, s in zip(comps, sources):
        who = s["name"]
        files = c.get("components", [])
        if c.get("type") != "library" or not c.get("name") or any(f.get("type") != "file" or not f.get("name") for f in files):
            out.append("4: %s: type and name are required" % who)
        got = [(f.get("name"), [(h.get("alg"), h.get("content")) for h in f.get("hashes", [])]) for f in files]
        if got != [(f["path"], [("SHA-256", f["sha256"])]) for f in s["files"]]:
            out.append("2: %s: its files are not those of lib_sources.json" % who)
        if any(not re.match(r"^[0-9a-f]{64}$", h[1] or "") for _, hs in got for h in hs):
            out.append("4: %s: a SHA-256 is 64 hexadecimal digits" % who)
        version = " " + c["version"] if "version" in c else ""
        lic = [x.get("license", {}).get("name") for x in c.get("licenses", [])]
        if not who.startswith(c.get("name", "?") + version) or len(lic) != 1 or not who.endswith("(%s)" % lic[0]) or c.get("description") != who:
            out.append("3: %s: name, version or licence" % who)
        if bool(version) == ("licence text" in who):
            out.append("3: %s: every library has a version; a licence text has none" % who)
        if c.get("externalReferences") != [{"type": "distribution", "url": s["url"]}]:
            out.append("3: %s: the download address" % who)
        m = re.match(r"^https://registry\.npmjs\.org/(.+)/-/", s["url"])
        if c.get("purl") != ("pkg:npm/%s@%s" % (m.group(1).replace("@", "%40"), c.get("version")) if m else None):
            out.append("3: %s: the purl" % who)
    return out


def main():
    results = []
    with open(os.path.join(ROOT, "lib_sources.json"), encoding="utf-8") as f:
        sources = json.load(f)
    with open(os.path.join(ROOT, "sbom.cdx.json"), "rb") as f:
        committed = f.read().replace(b"\r\n", b"\n")
    tmp = tempfile.mkdtemp(prefix="gradeloop_sbom_")
    try:
        for n in ("get_libraries.py", "lib_sources.json"):
            shutil.copy(os.path.join(ROOT, n), tmp)
        r = subprocess.run([sys.executable, "get_libraries.py", "--sbom"], cwd=tmp, capture_output=True, text=True)
        names = sorted(n for n in os.listdir(tmp) if n != "__pycache__")
        made = b""
        if "sbom.cdx.json" in names:
            with open(os.path.join(tmp, "sbom.cdx.json"), "rb") as f:
                made = f.read()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    results.append(("1 python get_libraries.py --sbom makes the committed sbom.cdx.json again, byte for byte, with LF line ends, and writes nothing else",
                    r.returncode == 0 and made == committed and b"\r" not in made and names == ["get_libraries.py", "lib_sources.json", "sbom.cdx.json"], r.stderr or str(names)))
    bom = json.loads(committed.decode("utf-8"))
    bad = problems(bom, sources)
    for n, label in (("2", "every file of lib_sources.json, with its SHA-256, is listed under its library, and nothing else is"),
                     ("3", "each library's name, version, licence, download address and purl are those of lib_sources.json"),
                     ("4", "the fields CycloneDX 1.5 requires, with allowed values; no time, no serial number")):
        mine = [b for b in bad if b.startswith(n)]
        results.append((n + " " + label, not mine, "; ".join(mine)))

    faults = []
    a = copy.deepcopy(bom); h = a["components"][0]["components"][0]["hashes"][0]; h["content"] = ("0" if h["content"][0] != "0" else "1") + h["content"][1:]
    b = copy.deepcopy(bom); b["components"][-1]["components"].pop()
    c = copy.deepcopy(bom); c["components"][1]["version"] = "9.9.9"
    for name, x in (("one SHA-256 changed", a), ("one file left out", b), ("one version changed", c)):
        if not problems(x, sources):
            faults.append(name)
    results.append(("5 planted faults, each caught: one SHA-256 changed, one file left out, one version changed", not faults, "not caught: " + ", ".join(faults)))

    ok = True
    for name, good, detail in results:
        print(("PASS  " if good else "FAIL  ") + name + ("" if good else "  (" + detail + ")"))
        ok = ok and good
    print("\nPASS" if ok else "\nFAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
