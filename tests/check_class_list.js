// Check the class list's check on Sort and match (fault F3, ruling E118, 23 December 2026).
//   F3a  the course and the term are compared without regard to capital letters or extra spaces, and nothing else is loosened
//   F3b  a list for another course or term is refused in the ruled words, with the list's own value and this exam's
//   F3c  every refusal of the class list says why; what it quotes from the list is text, never markup
//
//   cd <the GradeLoop folder>
//   node tests/check_class_list.js         (Playwright, one worker; about a minute, most of it Python loading in the browser)
//
// The exam is the demo exam's layout (demo/DEMO101_exam/exam: DEMO 101, FQ 2026); every student is invented, with a number that
// starts with 99. The lists are written to the browser's private storage. Serves this folder on http://127.0.0.1:8821, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8821, B = `http://127.0.0.1:${PORT}/`, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); };
const J = JSON.stringify, CELL = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
const ID = n => "99" + String(n).padStart(7, "0");
const list = (...sections) => "student_id,name,section\n" + sections.map((s, i) => `${ID(i + 1)},"Testfam${i}, Testgiv${i}",${CELL(s)}\n`).join("");
const REFUSAL = v => `The class list is for another course or term: its Section column says "${v}". This exam is DEMO 101 FQ 2026. Download the class list from this exam's course, put it in the assessment folder's classlist folder in place of this one, then reload this page.`;
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".pdf": "application/pdf" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext(); await ctx.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(120000); p.on("pageerror", e => errs.push(e.message));
    await p.goto(B + "GradeLoop_scan_in.html?noauto=1"); await p.evaluate(() => engine);
    const read = csv => p.evaluate(async csv => { const top = await navigator.storage.getDirectory(); try { await top.removeEntry("cl99", { recursive: true }); } catch (e) {}
      const d = await top.getDirectoryHandle("cl99", { create: true }), put = async (sub, n, data) => { const w = await (await (await d.getDirectoryHandle(sub, { create: true })).getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      for (const n of ["exam.json", "front_blank.pdf"]) await put("exam", n, await (await fetch("demo/DEMO101_exam/exam/" + n)).arrayBuffer());
      await put("classlist", "classlist.csv", csv); await openExam(d);
      const li = [...document.querySelectorAll("#checklist li")].find(e => /^.Class list/.test(e.textContent)), sp = li.querySelector("b").nextElementSibling;
      return { below: document.getElementById("err1").textContent, ok: !!li.querySelector(".okmark"), text: sp.textContent.replace(/^classlist\\classlist\.csv: /, ""), tags: [...sp.querySelectorAll("*")].map(e => e.tagName).join() }; }, csv);
    const all = async o => { const bad = []; for (const [what, csv, want] of o) { const r = await read(csv); if (!want(r)) bad.push(what + ": " + J(r)); } return bad; };
    const taken = r => r.ok && /^[1-9]\d* students; class list saved /.test(r.text), refused = t => r => !r.ok && r.text === t && r.tags === "CODE";

    const a = await all(["DEMO 101 001 FQ 2026", "Demo 101 001 FQ 2026", "demo  101 001 fq 2026", "dEmO 101 001 Fq  2026", "DEMO 0101 001 FQ 2026", "\tDemo\t101  001 fq 2026"].map(s => [s, list(s, s), taken]).concat([["no Section filled in", list("", ""), taken]]));
    check("F3a the course and term are taken in any capital letters and with extra spaces, as is a list with no Section filled in", !a.length, a.join("; "));
    const other = ["DEMO 102 001 FQ 2026", "Demo 102 001 fq 2026", "DEMO 101 001 WQ 2027", "DEMO 101 001 FQ 2025", "DEMOS 101 001 FQ 2026", "DEM 101 001 FQ 2026", "DEMO 101A 001 FQ 2026", "101 001 FQ 2026", "Demonstrations"];
    const c = await all(other.map(s => [s, list(s), refused(REFUSAL(s))]));
    check("F3b another course number, letters or term is refused, in the ruled words, with the list's value as written and this exam's course and term", !c.length, c.join("; "));
    const f = await read(list("Demo 101 001 FQ 2026", "ENG 6 001 FQ 2026", "ENG 17 001 FQ 2026"));
    check("F3b one row of several: the first value that differs is the one shown", !f.ok && f.text === REFUSAL("ENG 6 001 FQ 2026"), J(f));
    check("F3b the line below the checklist names no button the page does not have", f.below === "Put what is marked ✗ in the assessment folder, then reload this page.", f.below);
    const m = '<img src=x onerror="window.hit=1"><b>ENG 6</b> & co', mk = await read(list(m)), hit = await p.evaluate(() => window.hit || 0);
    check("F3c a value from the list is shown as text, never as markup", !mk.ok && mk.text === REFUSAL(m) && mk.tags === "CODE" && !hit, J({ mk, hit }));
    const rest = await all([
      ["wrong columns", "id,who\n99x,Testfam\n", refused("The class list needs the columns student_id, name.")],
      ["an empty file", "", refused("The class list needs the columns student_id, name.")],
      ["a gradebook export", "Student,ID,SIS User ID,Section\n", refused("This is a gradebook export from your learning system, not GradeLoop's class list: make classlist.csv from it with a transformer (Sort and match does it).")],
      ["no students", "student_id,name\n", refused("The class list holds no enrolled students.")],
      ["every number too short", "student_id,name\n9901,Testfam\n", r => !r.ok && /^Every enrolled row of the class list was set aside \(1: numbers not 9 digits or listed twice\)/.test(r.text)],
      ["a file that cannot be read as a table", 'student_id,name\n' + ID(1) + ',"' + "x".repeat(140000) + '"\n', r => !r.ok && r.text.trim().length > 10 && !/Traceback/.test(r.text)]]);
    check("F3c every other refusal of the class list says why, in full: wrong columns, a gradebook export, no students, numbers of the wrong length, a file that cannot be read", !rest.length, rest.join("; "));
    check("no page errors", !errs.length, errs.join(" | "));
    await p.evaluate(async () => { await (await navigator.storage.getDirectory()).removeEntry("cl99", { recursive: true }); });
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
