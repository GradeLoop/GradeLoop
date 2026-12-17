#!/usr/bin/env python3
"""List the published security advisories that affect the libraries GradeLoop pins.

    python tools/check_advisories.py       (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: none (a release step). Invariants: 1 and 5, through the outside code GradeLoop's pages run.
Why: pdf.js 3.11.174, pinned until 1.1, carried a published fault (advisory GHSA-wgrm-67xf-hhpq) that nothing in
GradeLoop's release steps looked for. This script asks, for every library in lib_sources.json, a public advisory
database for advisories affecting the pinned version: the npm registry's own advisory service (the one `npm audit`
uses) for npm packages, and PyPI's record of each release (its "vulnerabilities", from the Python advisory database)
for the Pyodide wheels. Downloads that are not packages (licence texts, fonts) are named as not checked.

It needs the network, so it is not part of the offline suites: the certifier runs it for every release, and
THIRD_PARTY_NOTICES.md records the date and release it was last run for.
It ends with "No open advisory" (exit 0), the advisories found (exit 1), or the service that could not be reached (exit 2).
It sends only library names and version numbers.
"""
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NPM_URL = re.compile(r"^https://registry\.npmjs\.org/((?:@[^/]+/)?[^/]+)/-/[^/]+-(\d+\.\d+\.\d+[^/]*)\.tgz$")
WHEEL = re.compile(r"/([A-Za-z0-9_.]+?)-(\d[^-]*)-[^/]*\.whl$")


def post(url, body):
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return json.load(r)


def main():
    with open(os.path.join(HERE, "lib_sources.json"), encoding="utf-8") as f:
        sources = json.load(f)
    npm, pypi, other = {}, [], []
    for s in sources:
        m, w = NPM_URL.match(s["url"]), WHEEL.search(s["url"])
        if m:
            npm.setdefault(m.group(1), []).append(m.group(2))
        elif w:
            pypi.append((w.group(1).replace("_", "-"), w.group(2)))
        else:
            other.append(s["name"])

    found = []
    try:
        adv = post("https://registry.npmjs.org/-/npm/v1/security/advisories/bulk", npm)
    except Exception as e:
        print(f"The npm registry's advisory service could not be reached ({e}). Nothing was checked.")
        return 2
    for name, versions in sorted(npm.items()):
        hits = adv.get(name, [])
        print(f"npm   {name} {', '.join(versions)}: " + ("no advisory" if not hits else f"{len(hits)} advisory(ies)"))
        for a in hits:
            found.append(f"{name} {', '.join(versions)}: {a.get('url')} ({a.get('severity')}), affects {a.get('vulnerable_versions')}: {a.get('title')}")
    for name, version in pypi:
        try:
            d = get(f"https://pypi.org/pypi/{name}/{version}/json")
        except Exception as e:
            print(f"PyPI could not be reached for {name} {version} ({e}). Not checked.")
            return 2
        vs = d.get("vulnerabilities") or []
        print(f"PyPI  {name} {version}: " + ("no advisory" if not vs else f"{len(vs)} advisory(ies)"))
        for v in vs:
            found.append(f"{name} {version}: {v.get('id')} {', '.join(v.get('aliases') or [])}, fixed in {', '.join(v.get('fixed_in') or []) or 'no fixed version listed'}")
    for n in other:
        print(f"not a package, not checked: {n}")

    print()
    if found:
        print("Open advisories:")
        for x in found:
            print("  " + x)
        return 1
    print("No open advisory for any pinned library.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
