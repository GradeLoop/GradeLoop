#!/usr/bin/env python3
"""Run GradeLoop's Check for names on the invented test sets, and score it.

Each image is one answer box, written by hand with invented names, ID numbers and emails (planted) or with
ordinary working and traps (physicists' laws, long numbers) that must not be held. No student data.

The check is GradeLoop's own: the instruction to the model and the model name are read from
GradeLoop_names.html, and an answer is held by the same rule as on that page (a name, a number shaped like a
9-digit student ID, or an email). Everything runs on this computer, through Ollama at 127.0.0.1.

    python run_check.py            both sets
    python run_check.py set2       one set

Needs Python 3.8 or later and Ollama with the model installed (ollama pull qwen2.5vl:7b). Nothing else.
"""
import base64, json, os, re, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "..", "..", "GradeLoop_names.html")
OLLAMA = "http://127.0.0.1:11434"


def from_page():
    """The model name, the instruction and the cap on a reply, exactly as GradeLoop_names.html sends them."""
    html = open(PAGE, encoding="utf-8").read()
    model = re.search(r'LOCAL_MODEL = "([^"]+)"', html).group(1)
    block = re.search(r"const LOCAL_ASK = (.*?);\n", html, re.S).group(1)
    parts = re.findall(r'"((?:[^"\\]|\\.)*)"|\'((?:[^\'\\]|\\.)*)\'', block)
    ask = "".join(json.loads('"' + (a or b.replace('"', '\\"')) + '"') for a, b in parts)
    return model, ask, int(re.search(r'LOCAL_CAP = (\d+)', html).group(1))


def id_numbers(text):
    """As idNumbers() in GradeLoop_names.html: 9 digits, possibly grouped by single spaces, dashes or one line
    break; not part of a longer number or a decimal; not ending in 00000."""
    out = []
    for m in re.finditer(r"(?<![\d.])(\d[\d \t\n\-]{7,16}\d)(?![\d.])", str(text or "")):
        for part in re.split(r"\s{2,}", m.group(1)):
            d = re.sub(r"\D", "", part)
            if len(d) == 9 and not d.endswith("00000"):
                out.append(d)
    return out


def kinds(j):
    """As localFound() in GradeLoop_names.html: what kind of thing was seen. A field may be a list, a single string or
    a list of objects, under names or name (numbers, number, ids, id; emails, email); a reply with none of the fields
    is not usable."""
    if isinstance(j, list) and len(j) == 1 and isinstance(j[0], dict):
        j = j[0]
    if not isinstance(j, dict):
        return {"no usable reply"}
    keys = {"names": ["names", "name"], "numbers": ["numbers", "number", "ids", "id"], "emails": ["emails", "email"]}

    def flat(v):
        if v is None:
            return []
        if isinstance(v, list):
            return [x for y in v for x in flat(y)]
        if isinstance(v, dict):
            return [x for y in v.values() for x in flat(y)]
        return [str(v)]

    def lst(k):
        out = [x.strip() for kk in keys[k] for x in flat(j.get(kk))]
        return [x for x in out if x and x.lower() not in ("none", "null", "n/a")]
    if not any(k in j for k in [k for v in keys.values() for k in v] + ["handwriting"]):
        return {"no usable reply"}
    found = set()
    if lst("names"): found.add("name")
    if id_numbers("  ".join(flat(j.get("handwriting"))) + "  " + "  ".join(lst("numbers"))): found.add("number")
    if any("@" in e for e in lst("emails")): found.add("email")
    return found


def ask_model(model, ask, cap, png):
    body = json.dumps({"model": model, "stream": False, "format": "json", "options": {"temperature": 0, "num_predict": cap},
                       "messages": [{"role": "user", "content": ask, "images": [base64.b64encode(png).decode()]}]}).encode()
    req = urllib.request.Request(OLLAMA + "/api/chat", body, {"content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=600) as r:
        try:   # as localOne() in GradeLoop_names.html: JSON text, in a code fence or not, or already an object
            j = json.loads(r.read())
            if j.get("done_reason") == "length":   # stopped at the cap: not whole, so not usable
                return None
            c = j["message"]["content"]
            if isinstance(c, (dict, list)):
                return c
            c = re.sub(r"\s*```$", "", re.sub(r"^```(?:json)?\s*", "", str(c).strip(), flags=re.I))
            return json.loads(c)
        except (ValueError, KeyError, TypeError):
            return None


def run(name, model, ask, cap):
    folder = os.path.join(HERE, name)
    truth = json.load(open(os.path.join(folder, "truth.json"), encoding="utf-8"))
    rows, t0 = [], time.time()
    for k, t in enumerate(truth, 1):
        png = open(os.path.join(folder, t["box"] + ".png"), "rb").read()
        found = kinds(ask_model(model, ask, cap, png))
        planted, held = bool(t["expected"]), bool(found)
        rows.append((t["box"], planted, held, sorted(found), t["expected"]))
        print(f"  {name} {k:>2}/{len(truth)}  {t['box']:<12} planted: {', '.join(t['expected']) or '-':<14} held: {'yes' if held else 'no':<4} {', '.join(sorted(found))}", flush=True)
    p = [r for r in rows if r[1]]; c = [r for r in rows if not r[1]]
    caught = sum(r[2] for r in p); flagged = sum(r[2] for r in c)
    secs = (time.time() - t0) / max(1, len(rows))
    return f"| {name} | {caught} of {len(p)} | {flagged} of {len(c)} | {secs:.1f} |", \
           [r[0] for r in p if not r[2]], [r[0] for r in c if r[2]]


def main():
    try:
        with urllib.request.urlopen(OLLAMA + "/api/tags", timeout=5) as r:
            tags = [m["name"] for m in json.loads(r.read()).get("models", [])]
    except OSError:
        sys.exit("Ollama is not running on this computer. Start it, then run this again.")
    model, ask, cap = from_page()
    if model not in tags:
        sys.exit(f"The model {model} is not installed. In a terminal: ollama pull {model}")
    sets = sys.argv[1:] or ["set1", "set2"]
    print(f"Model {model}, on this computer. The instruction is read from GradeLoop_names.html.\n")
    out = ["| Set | Planted answers held | Other answers held | Seconds an answer |", "|---|---|---|---|"]
    notes = []
    for s in sets:
        line, missed, extra = run(s, model, ask, cap)
        out.append(line)
        if missed: notes.append(f"{s}: planted but not held: {', '.join(missed)}")
        if extra: notes.append(f"{s}: held but nothing planted: {', '.join(extra)}")
    print("\n" + "\n".join(out + [""] + notes))


if __name__ == "__main__":
    main()
