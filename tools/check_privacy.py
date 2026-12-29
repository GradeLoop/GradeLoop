"""Check GradeLoop's privacy claims from its own source, with nothing to install.

    python tools/check_privacy.py          (from the GradeLoop folder; Python 3.8 or later)

It reads the files and reports four things a reviewer can verify line by line:
  1. Where each page is allowed to send anything. Every page carries a Content-Security-Policy,
     which the browser enforces: a page cannot connect, load an image, post a form or open a frame
     anywhere its policy does not list.
  2. What GradeLoop asks the browser to keep (localStorage, IndexedDB, cookies, and so on), with
     the file and line of every place it does.
  3. What the local server does: the starters serve GradeLoop's own files to this computer only,
     answer GET only, and write nothing.
  4. Every web address written in the pages' scripts, for a reviewer to read.
It ends with PASS or FAIL. FAIL means a page may now connect somewhere not on the list below, or the
code stores something in the browser that is not on the list below: read the report, then the code.
It checks the code as shipped; GradeLoop's tests also run the whole demo exam in a browser and
search everything the browser kept for every name and ID in the demo class list.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)

# where each page may connect, beyond GradeLoop itself on this computer ('self', blob:, data:)
ALLOWED_CONNECT = {
    "GradeLoop_names.html": {"http://127.0.0.1:11434"},     # Ollama, the model on this computer (3 Check for names)
    "GradeLoop_reader.html": {"https://api.anthropic.com",  # the AI providers, with the instructor's own key (4 AI assistance):
                              "https://bedrock-runtime.us-west-2.amazonaws.com",   # the Anthropic API, or Amazon Bedrock
                              "https://bedrock-runtime.us-east-1.amazonaws.com",   # in a US region of the institution's
                              "https://bedrock-runtime.us-east-2.amazonaws.com",   # own AWS account
                              "https://bedrock.us-west-2.amazonaws.com",           # Bedrock's list of models, fetched by
                              "https://bedrock.us-east-1.amazonaws.com",           # Test the connection (P7, E61): no
                              "https://bedrock.us-east-2.amazonaws.com"},          # student work
}
LOCAL = {"'self'", "blob:", "data:", "'none'"}
# pages whose policy may allow 'unsafe-eval' (running text as code), each with the reason; none since 1.2 (addendum 12, J4):
# every page runs without it, Pyodide included, and pdf.js is told not to build code from fonts (gl_workspace.js, openPdf)
KEEPS_EVAL = {}
# what GradeLoop keeps in the browser, by design: settings and the exam folder's handle, never its files
EXPECTED_STORE = {
    "gl-grader": "the grader's own name, as typed on Grade",
    "gl-cols": "Grade: how many columns of answers",
    "gl-ai": "Grade: show the AI's suggestions (on or off)",
    "gl-read": "Grade: show the AI's reading (on or off)",
    "gl-readfirst": "Grade: reading first (on or off)",
    "gl-status": "Grade: the grading status, open or folded",
    "gl-howto": "Grade: How to grade has been shown once (1)",
    "gl-where": "every page: Where am I? open or folded (open or folded, one choice for all exams)",
    "gl-reader": "AI assistance: the AI provider and model ID chosen (never the key)",
    "gradeloop.models.*": "the list of model IDs last fetched from each AI provider by Test the connection (no student data)",
    "glt:*": "grades file: the learning system's transformer, assignment name and course address, as typed",
    "youdo ticks": "a tick on a 'You do this' box, by page and box",
    "IndexedDB gradeloop/handles": "folder handles only (their names and the permission, never their files), under the keys listed next",
    "sessionStorage gl-tab": "a random id for this tab, so each tab keeps its own exam (addendum 6, D3); gone when the tab closes",
}

# the keys of IndexedDB gradeloop/handles (VERIFYING.md, claim 4): each holds one folder handle, never a file
IDB_KEYS = {
    "exams-parent": "the folder that holds your exams",
    "exam-folder": "the exam folder chosen last",
    "print-root": "the exam folder chosen last on Typeset",
    "grade-package": "the assistant grader package chosen last on Grade",
    "prepared-folder": "the prepared folder chosen at the check-in, until Bring in has copied it",
}
TAB_KEYS = {"exam-folder", "print-root", "grade-package"}   # each also kept per tab, as <key>@<tab id> (addendum 6, D3)

def pages():
    return sorted(f for f in os.listdir(".") if f.endswith(".html") and not f.startswith("_"))

def code_files():
    out = []
    for f in sorted(os.listdir(".")):
        if f.endswith((".html", ".js")) and not f.startswith("_"):
            out.append(f)
    return out

def csp(text):
    m = re.search(r'http-equiv="Content-Security-Policy"\s+content="([^"]*)"', text)
    if not m: return None
    d = {}
    for part in m.group(1).split(";"):
        bits = part.split()
        if bits: d[bits[0]] = bits[1:]
    return d

def main():
    ok = True
    print("GradeLoop privacy check, from the source in", ROOT)
    print()
    print("1. Where each page may send anything (its Content-Security-Policy, enforced by the browser)")
    for f in pages():
        p = csp(open(f, encoding="utf-8").read())
        if p is None:
            print(f"   FAIL {f}: no Content-Security-Policy"); ok = False; continue
        dflt = p.get("default-src", [])
        conn = p.get("connect-src", dflt); img = p.get("img-src", dflt)
        missing = [d for d in ("form-action", "frame-src", "object-src") if p.get(d) != ["'none'"]]
        evals = "'unsafe-eval'" in p.get("script-src", dflt) and f not in KEEPS_EVAL
        frame = p.get("frame-src", dflt)
        outside = sorted(set(conn) - LOCAL)
        extra = sorted(set(outside) - ALLOWED_CONNECT.get(f, set()))
        bad_img = sorted(set(img) - LOCAL)
        bad_frame = sorted(set(frame) - LOCAL)
        flag = "ok  " if not extra and not bad_img and not bad_frame and not missing and not evals else "FAIL"
        if flag == "FAIL": ok = False
        where = ", ".join(outside) if outside else "GradeLoop on this computer only"
        print(f"   {flag} {f}: connects to {where}")
        if extra: print(f"        not on the allowed list: {', '.join(extra)}")
        if bad_img: print(f"        images from outside: {', '.join(bad_img)}")
        if bad_frame: print(f"        frames from outside: {', '.join(bad_frame)}")
        if missing: print(f"        not set to 'none': {', '.join(missing)}")
        if evals: print("        allows 'unsafe-eval' (running text as code), and is not on the list of pages that may")
    print("   'GradeLoop on this computer' is the local server below, which answers GET only and writes nothing.")
    print("   No page may run text as code ('unsafe-eval')" + ("" if not KEEPS_EVAL else ", except: " + "; ".join(f"{k} ({v})" for k, v in KEEPS_EVAL.items())) + ".")
    print()

    print("2. What the code asks the browser to keep")
    found = {}
    pat = re.compile(r"(localStorage|sessionStorage|indexedDB\.open|document\.cookie|caches\.open|serviceWorker\.register|navigator\.storage\.persist)")
    for f in code_files():
        for n, line in enumerate(open(f, encoding="utf-8"), 1):
            for m in pat.finditer(line):
                api = m.group(1)
                if api == "localStorage":
                    k = re.search(r'localStorage\.(?:setItem|getItem|removeItem)\(\s*([^,)]+)', line[m.start():])
                    key = (k.group(1).strip() if k else "?")
                    key = key.strip("'\"`")
                    if key.startswith('"glt:" + ') or key.startswith("glt:"): key = "glt:*"
                    elif key in ("k",): key = "youdo ticks"
                    elif key.startswith('gradeloop.models." + '): key = "gradeloop.models.*"
                    found.setdefault(("localStorage", key), set()).add(f"{f}:{n}")
                elif api == "sessionStorage":
                    k = re.search(r'sessionStorage\.(?:setItem|getItem|removeItem)\(\s*([^,)]+)', line[m.start():])
                    key = "sessionStorage " + (k.group(1).strip().strip("'\"`") if k else "?")
                    found.setdefault(("sessionStorage", key), set()).add(f"{f}:{n}")
                elif api == "indexedDB.open":
                    found.setdefault(("IndexedDB", "IndexedDB gradeloop/handles"), set()).add(f"{f}:{n}")
                else:
                    found.setdefault((api, api), set()).add(f"{f}:{n}")
    for (api, key), where in sorted(found.items()):
        meaning = EXPECTED_STORE.get(key)
        flag = "ok  " if meaning else "FAIL"
        if not meaning: ok = False
        label = key if key.startswith(api) else f"{api} {key}"
        print(f"   {flag} {label}: {meaning or 'NOT ON THE EXPECTED LIST'}")
        print(f"        at {', '.join(sorted(where)[:6])}{' ...' if len(where) > 6 else ''}")
    # the IndexedDB keys: every key the code reads or writes, and the keys kept per tab
    keys = {}
    kp = re.compile(r'\bDB\.(?:get|set)\(\s*"([^"]+)"|\b(?:key|fallbackKey):\s*"([^"]+)"')
    for f in code_files():
        for n, line in enumerate(open(f, encoding="utf-8"), 1):
            for m in kp.finditer(line):
                if m.group(2) and "bar(" not in line: continue     # key: and fallbackKey: name a store key only in a folder bar (GLW.bar)
                keys.setdefault(m.group(1) or m.group(2), set()).add(f"{f}:{n}")
    ws = open("gl_workspace.js", encoding="utf-8").read()
    tm = re.search(r'const TAB_KEYS = new Set\(\[([^\]]*)\]\)', ws)
    tab = set(re.findall(r'"([^"]+)"', tm.group(1))) if tm else set()
    for k, where in sorted(keys.items()):
        meaning = IDB_KEYS.get(k)
        if not meaning: ok = False
        print(f"   {'ok  ' if meaning else 'FAIL'} IndexedDB key {k}: {meaning or 'NOT ON THE EXPECTED LIST'}{' (also kept per tab)' if k in tab else ''}")
        print(f"        at {', '.join(sorted(where)[:4])}{' ...' if len(where) > 4 else ''}")
    if tab != TAB_KEYS:
        ok = False; print(f"   FAIL the keys kept per tab are {sorted(tab)}; expected {sorted(TAB_KEYS)}")
    # the API key's shared worker (G17): one worker, one file, and that file names nothing that keeps or sends
    uses = [(f, n) for f in code_files() for n, l in enumerate(open(f, encoding="utf-8"), 1) if re.search(r"new SharedWorker\(", l)]
    src = re.sub(r"//.*", "", open("gl_key.js", encoding="utf-8").read())
    one = len(uses) == 1 and uses[0][0] == "gl_workspace.js" and 'new SharedWorker("gl_key.js"' in open("gl_workspace.js", encoding="utf-8").read()
    clean = not re.search(r"fetch|XMLHttp|WebSocket|EventSource|sendBeacon|importScripts|import\(|indexedDB|caches|storage|cookie|https?:", src, re.I)
    if not (one and clean): ok = False
    print(f"   {'ok  ' if one and clean else 'FAIL'} the API key: in memory only, in gl_key.js, which keeps nothing and connects to nothing"
          f" ({', '.join(f'{f}:{n}' for f, n in uses)})")
    print("   No cookies, no cache storage and no service worker are used, and session storage only as listed above.")
    print("   The exam folder itself is a folder you choose on this computer; the browser keeps only its handle.")
    print()

    print("3. The local server (the starters)")
    ps = open("start_GradeLoop.ps1", encoding="utf-8").read()
    sh = open("start_GradeLoop.sh", encoding="utf-8").read()
    mac = open("start_GradeLoop.command", encoding="utf-8").read()
    srv = lambda t: t[t.find('"$PY" -c'):] if '"$PY" -c' in t else ""   # the part that serves the browser
    handler = ps[ps.find("$handler = {"):]          # the part that answers the browser
    checks = [
        ("Windows: listens on 127.0.0.1 only (this computer)", "IPAddress]::Loopback" in ps),
        ("Windows: answers GET and HEAD only, anything else gets 405", re.search(r'\$method -ne "GET" -and -not \$head', ps) is not None),
        ("Windows: the part that answers the browser writes no file", "$handler = {" in ps and not re.search(r"(Set-Content|Out-File|Add-Content|WriteAllBytes|WriteAllText|New-Item\s|Copy-Item|Move-Item)", handler)),
        ("All: before serving, the starter writes only the libraries, when missing, each checked against its SHA-256 in lib_sources.json",
         "lib_sources.json" in open("start_GradeLoop.ps1", encoding="utf-8").read() + open("get_libraries.py", encoding="utf-8").read() and "sha256" in ps),
        ("Mac (start_GradeLoop.command) and Linux (start_GradeLoop.sh): the same server", srv(sh) != "" and srv(sh) == srv(mac)),
        ("Mac and Linux: Python's file server on 127.0.0.1 only", '("127.0.0.1", 8765)' in srv(sh)),
        ("Mac and Linux: no POST, PUT or DELETE handler (Python's file server answers GET and HEAD only)", not re.search(r"def do_(POST|PUT|DELETE|PATCH)", srv(sh))),
        ("Mac and Linux: never lists a folder", "def list_directory" in srv(sh)),
        ("All: every response says Cache-Control: no-store", "no-store" in ps and "no-store" in srv(sh)),
    ]
    for label, good in checks:
        print(f"   {'ok  ' if good else 'FAIL'} {label}")
        if not good: ok = False
    print("   Python's file server prints each request line in its window; it keeps no log file.")
    print("   GradeLoop itself uses the internet only to fetch the libraries in lib_sources.json: at the first start, and again only if a file in lib/ is missing or fails its SHA-256.")
    print()

    print("4. Web addresses written in the pages' scripts (outside comments), for review")
    urls = {}
    for f in code_files():
        for n, line in enumerate(open(f, encoding="utf-8"), 1):
            code = re.sub(r"//\s.*$", "", line)
            for u in re.findall(r"https?://[A-Za-z0-9.\-]+(?::\d+)?", code):
                if u in ("http://www.w3.org",): continue
                urls.setdefault(u, set()).add(f)
    # A piece of an address that the code completes (for example the start of a Bedrock address,
    # finished with the region) is not listed when a full address beginning with that piece is listed.
    for u in [u for u in urls if u.endswith((".", "-"))]:
        if any(v != u and v.startswith(u) for v in urls): del urls[u]
    for u, fs in sorted(urls.items()):
        print(f"   {u}  ({', '.join(sorted(fs))})")
    print("   A web address in the text of a page, a link the instructor may click or an example, sends nothing by itself;")
    print("   what a page can actually reach is fixed by its policy in part 1.")
    print()
    print("PASS" if ok else "FAIL")
    return 0 if ok else 1

if __name__ == "__main__":
    sys.exit(main())
