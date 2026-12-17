"""Check that the pdf.js GradeLoop ships is a version with the fix for advisory GHSA-wgrm-67xf-hhpq (CVE-2024-4367).

    python tests/check_pdfjs_version.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: every step that reads a PDF. Invariants: 1 and 5.
Why: pdf.js before 4.2.67 may build and run code from a font inside a PDF it opens. GradeLoop 1.1 and earlier pinned
pdf.js 3.11.174. 1.2 pins a fixed version, and keeps isEvalSupported: false on every call (tests/check_pdf_open.js) as a
second guard. This test reads the version twice, from lib_sources.json (what get_libraries.py downloads) and from the
library's own files in lib/ (what the pages run), and fails if the two differ or if either is below 4.2.67. Whether a
later advisory names the shipped version is checked by tools/check_advisories.py, a release step that needs the network.

It ends with PASS (exit 0) or FAIL (exit 1).
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXED = (4, 2, 67)   # the first pdf.js release with the fix (advisory GHSA-wgrm-67xf-hhpq)


def ver(s):
    return tuple(int(x) for x in s.split("."))


def main():
    results = []
    with open(os.path.join(ROOT, "lib_sources.json"), encoding="utf-8") as f:
        srcs = [s for s in json.load(f) if "/pdfjs-dist/" in s["url"]]
    pinned = None
    if len(srcs) == 1:
        m = re.search(r"/pdfjs-dist-(\d+\.\d+\.\d+)\.tgz$", srcs[0]["url"])
        n = re.search(r"pdf\.js (\d+\.\d+\.\d+)", srcs[0]["name"])
        if m and n and m.group(1) == n.group(1):
            pinned = m.group(1)
    results.append(("1 lib_sources.json pins one pdf.js, the same version in its name and its download",
                    pinned is not None, f"pinned: {pinned}"))
    results.append(("2 the pinned version is 4.2.67 or later", pinned is not None and ver(pinned) >= FIXED, f"pinned: {pinned}"))

    # the library's own statement of its version, in each pdf.js script lib_sources.json downloads into lib/ (files an
    # older GradeLoop downloaded may still lie in lib/pdfjs; no page loads them, as tests/check_outside_code.js shows)
    found = {}
    scripts = [f["path"] for f in srcs[0]["files"] if f["path"].endswith((".js", ".mjs"))] if len(srcs) == 1 else []
    for rel in scripts:
        p = os.path.join(ROOT, "lib", *rel.split("/"))
        if not os.path.exists(p):
            found[rel] = ["missing"]
            continue
        with open(p, encoding="utf-8", errors="replace") as f:
            t = f.read()
        # pdf.js states its version where the library and its worker check each other: the library sends
        # apiVersion:"x.y.z"; the worker compares that with its own constant (other bundled code states other versions)
        vs = {a or b for a, b in re.findall(r'apiVersion:"(\d+\.\d+\.\d+)"|apiVersion:\w+\}=\w+,\w+="(\d+\.\d+\.\d+)"', t)}
        found[rel] = sorted(vs)
    shipped = {v for vs in found.values() for v in vs}
    results.append(("3 every pdf.js script in lib/ states the pinned version, and no other",
                    len(found) > 0 and all(v == [pinned] for v in found.values()), f"in lib/pdfjs: {found}"))
    results.append(("4 the shipped version is 4.2.67 or later", len(shipped) == 1 and ver(next(iter(shipped))) >= FIXED,
                    f"shipped: {sorted(shipped)}"))

    fail = 0
    for name, ok, detail in results:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else "\n        " + detail))
        fail += not ok
    print(f"\nFAIL ({fail} of {len(results)} checks)" if fail else f"\nPASS ({len(results)} checks)")
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())
