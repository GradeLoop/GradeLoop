// Run the whole demo exam in a fresh browser, then show that GradeLoop sent nothing outside this computer
// and that the browser kept no student data.
//
//   cd <the GradeLoop folder>
//   npm install playwright@1.63.0      (once; the version this test was run with)
//   npx playwright install chromium    (once)
//   node tests/check_no_data_kept.js   [--show] [--keep] [--plant]
//
// Needs Node 18 or later, and GradeLoop's libraries in lib/ (the starter fetches them the first time).
// --show runs the browser on screen; --keep leaves the browser profile for you to look at. GL_CHROME=<path> runs it
// with that Chrome in place of Playwright's own.
// --plant tests the test: it stores two demo students' details in local storage and cache storage before the end,
// and the run must then FAIL, naming where it found them.
//
// What it does, with the invented students of demo/DEMO101_exam only:
//  1. Serves this folder on http://127.0.0.1:8799, GET only, the way the starters do.
//  2. Opens a fresh Chromium profile and refuses, and records, every request to any address other than 127.0.0.1.
//  3. Runs every step: Sort and match, naming a kept exam, Check for names, rubrics, grading, a grader package and
//     its hand-back, Return and the grades file. AI assistance is opened, a made-up API key typed in, and its confirm
//     screen shows the answers it would send, but nothing is sent: Send is never pressed and no real key is used. The check for names gets staged replies in place of Ollama's (the page and
//     everything it does with the replies are real), so the test needs no GPU and no Ollama.
//  4. Reads everything the browser kept: local and session storage, IndexedDB, cookies, cache storage, service workers.
//     It opens the exam the way a person does: the door, Yes, Assessments in GradeLoop, the exam's board (phase 2b, addendum 5, C6).
//  5. Closes the browser and searches every file of the profile for every name, student ID, SIS ID and login in the
//     demo class list, and for the made-up key.
//  6. Records the options of every call to pdf.js's getDocument in every page (Print's check of the exam PDF is opened
//     last, on a copy of the demo exam's source folder), and fails unless each of the six pages that read PDFs made a
//     call and every call passed isEvalSupported: false (1.2: pdf.js before 4.2.67 may run code built from a font
//     inside a PDF; advisory GHSA-wgrm-67xf-hhpq). The recording wraps the library in the page; it keeps nothing.
// The assessment folder: a real assessment folder is a folder on the instructor's disk. Here it is the browser's private file
// system, the only place a test can give a page a folder without a person clicking; the test copies the demo exam
// there (in a folder "GradeLoop exams", the folder that holds the exams), straight from disk, never through the browser's HTTP cache. That one folder is where student data belongs,
// so the search in step 5 leaves it out.
// It ends with PASS or FAIL, and writes the full record to a JSON file next to the profile.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http"), zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const PORT = 8799, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now();
const SHOW = process.argv.includes("--show"), KEEP = process.argv.includes("--keep"), PLANT = process.argv.includes("--plant");
const DEMO = path.join(ROOT, "demo", "DEMO101_exam");
const FAKE_KEY = "sk-ant-api03-MADEUPKEY-for-the-retention-test-0000";
// what GradeLoop keeps in the browser, by design (VERIFYING.md, claim 4)
// the keys of IndexedDB gradeloop/handles (VERIFYING.md, claim 4; tools/check_privacy.py, IDB_KEYS): the folder that holds
// the exams, and the assessment folder, Print's folder and the grader package chosen last, these three also per tab (<key>@<tab id>)
const EXPECTED_IDB = /^(exams-parent|(exam-folder|print-root|grade-package)(@[0-9a-z]+-[0-9a-z]+)?)$/;
const EXPECTED_LOCAL = [/^gl-grader$/, /^gl-cols$/, /^gl-ai$/, /^gl-read$/, /^gl-readfirst$/, /^gl-reader$/, /^glt:/, /^gl-youdo:/, /^gl-status$/, /^gl-howto$/];

function serve() {   // GradeLoop's own files, to this computer only, GET and HEAD only, nothing written
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
    ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".pdf": "application/pdf", ".zip": "application/zip", ".whl": "application/zip" };
  const srv = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end("Only GET"); }
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store", "x-content-type-options": "nosniff" });
    res.end(req.method === "HEAD" ? undefined : fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(PORT, "127.0.0.1", () => r(srv)));
}
function filesUnder(dir, pre = "") { const out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
  if (e.name.startsWith(".")) continue; const rel = pre ? pre + "/" + e.name : e.name;
  if (e.isDirectory()) out.push(...filesUnder(path.join(dir, e.name), rel)); else out.push(rel); } return out; }
function unzip(buf) {   // stored and deflated entries, read from the central directory
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const out = {};
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nlen).toString("utf8"); p += 46 + nlen + xlen + clen;
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), data = buf.slice(start, start + csize);
    if (!name.endsWith("/")) out[name] = method === 0 ? data : zlib.inflateRawSync(data);
  } return out;
}
function csvRows(text) { const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows; }

(async () => {
  if (!fs.existsSync(path.join(ROOT, "lib", "pdfjs"))) { console.log("lib/ is missing: start GradeLoop once (or run python get_libraries.py) first."); process.exit(2); }
  const rows = csvRows(fs.readFileSync(path.join(DEMO, "classlist", fs.readdirSync(path.join(DEMO, "classlist")).find(f => f.endsWith(".csv"))), "utf8")).slice(2).filter(r => r[0]);
  const student = fam => { const r = rows.find(r => r[0].startsWith(fam + ",")); const [f, g] = r[0].split(",").map(s => s.trim()); return { fam: f, giv: g, id: r[1], sis: r[2], login: r[3] }; };
  const srv = await serve();
  const PROF = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_check_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: !SHOW, viewport: { width: 1400, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  const NET = [], BLOCKED = [], ERRS = [];
  await b.route(u => !/^(http:\/\/127\.0\.0\.1[:/]|blob:|data:)/.test(u.href), r => { BLOCKED.push(r.request().url()); return r.abort(); });
  // the test's own setup: files handed to the page straight from disk (not through the HTTP cache), counted apart
  await b.route(/\/__testdata\//, r => { const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/__testdata\//, "");
    return r.fulfill({ body: fs.readFileSync(path.join(PROF + "_setup", rel)), headers: { "cache-control": "no-store", "content-type": "application/octet-stream" } }); });
  b.on("request", r => NET.push({ method: r.method(), url: r.url(), setup: /\/__testdata\//.test(r.url()) }));
  // Check for names: staged replies in place of Ollama; answer 17 is made to look as if it showed a name
  let calls = 0;
  await b.route("http://127.0.0.1:11434/**", r => {
    if (r.request().url().endsWith("/api/tags")) return r.fulfill({ contentType: "application/json", body: JSON.stringify({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] }) });
    calls++; const hit = calls === 17;
    return r.fulfill({ contentType: "application/json", body: JSON.stringify({ message: { content: JSON.stringify(hit
      ? { handwriting: "R = V/I, see Chris", names: ["Chris"], numbers: [], emails: [] } : { handwriting: "", names: [], numbers: [], emails: [] }) } }) });
  });
  // 6. every call to pdf.js's getDocument, by page, with the one option that matters, recorded as the library arrives
  const PDFCALLS = [];
  await b.exposeBinding("__glPdfOpen", ({ page }, rec) => { PDFCALLS.push({ page: new URL(page.url()).pathname.slice(1), ...rec }); });
  await b.addInitScript(() => { let lib;
    Object.defineProperty(globalThis, "pdfjsLib", { configurable: true, enumerable: true, get: () => lib, set(v) {
      lib = v && typeof v.getDocument === "function" ? new Proxy(v, { get: (t, k) => k !== "getDocument" ? Reflect.get(t, k)
        : src => { globalThis.__glPdfOpen({ isEvalSupported: src && "isEvalSupported" in src ? src.isEvalSupported : "not set" }); return t.getDocument(src); } }) : v; } }); });
  const p = await b.newPage();
  p.on("pageerror", e => ERRS.push(e.message)); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) ERRS.push(m.text().slice(0, 200)); });
  const step = s => console.log("  " + s);
  const pick = name => p.evaluate(async name => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }); const d = await r.getDirectoryHandle(name); window.showDirectoryPicker = async () => d; }, name);
  const copyIn = async (folder, files) => p.evaluate(async ([folder, files]) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }), top = await root.getDirectoryHandle(folder, { create: true });
    for (const f of files) { const parts = f.split("/"); let d = top; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
      const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(await (await fetch("/__testdata/" + folder + "/" + f)).arrayBuffer()); await w.close(); } }, [folder, files]);
  const setupDir = (folder, files, from) => { for (const f of files) { const t = path.join(PROF + "_setup", folder, f); fs.mkdirSync(path.dirname(t), { recursive: true }); fs.writeFileSync(t, from(f)); } };

  console.log("GradeLoop: the demo exam in a fresh browser, every outside request refused");
  // the instructor's assessment folder, copied in from demo/
  const demoFiles = filesUnder(DEMO);
  setupDir("DEMO101_exam", demoFiles, f => fs.readFileSync(path.join(DEMO, f)));
  await p.goto(B + "index.html" + V());
  await copyIn("DEMO101_exam", demoFiles);

  // the exam opened the way a person does (phase 2b, addendum 5, C6; About is removed, addendum 6, D1): the door, Yes
  // (the folder that holds the exams), Assessments in GradeLoop, and the demo exam, made before the check-in, opens on its board
  step("The door: Yes, Assessments in GradeLoop, the demo exam's board");
  await p.goto(B + "index.html" + V()); await p.waitForTimeout(800);
  await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }); window.showDirectoryPicker = async () => r; });
  await p.click("#bYes"); await p.waitForURL(/GradeLoop_checkin\.html#exams/, { timeout: 10000 }); await p.waitForTimeout(1500);
  await p.click('#examList [data-made="before-checkin"]:has(.exfolder:text-is("DEMO101_exam")) [data-before]'); await p.waitForTimeout(1500);   // 1.4 (G11): listed like the others
  if ((await p.$eval("#boardTitle", e => e.textContent)) !== "DEMO101_exam") throw new Error("the demo exam did not open on its board");

  step("2 Sort and match");
  await p.goto(B + "GradeLoop_scan_in.html" + V()); await p.waitForTimeout(800);
  await p.click("#wsBar [data-open], #wsBar [data-choose]"); await p.waitForTimeout(4000);
  await p.waitForFunction(() => document.querySelector("#lmsInBox .glt-go").getAttribute("aria-disabled") !== "true", null, { timeout: 180000 });
  await p.click("#lmsInBox .glt-go"); await p.waitForFunction(() => /Written|Nothing written/.test(document.querySelector("#lmsInBox .glt-out").textContent), null, { timeout: 120000 });
  await p.waitForTimeout(2000); await p.click("#start");
  await p.waitForSelector("#v3:not(.hide), #v4:not(.hide)", { timeout: 900000 }); await p.waitForTimeout(800);
  if (await p.$("#voidAll")) await p.click("#voidAll");
  if (await p.$('[data-k="009"][data-d="keep"]')) await p.click('[data-k="009"][data-d="keep"]');
  await p.waitForSelector("#review", { timeout: 20000 }); await p.click("#confirmCalls"); await p.waitForSelector("#v4:not(.hide)", { timeout: 300000 });
  await p.click("#routeGL"); await p.click("#mkGrading");
  await p.waitForFunction(() => /grading folder is ready/.test(document.getElementById("nextBox").textContent), null, { timeout: 180000 });

  step("2b Name kept exams");
  await p.goto(B + "GradeLoop_match.html" + V()); await p.waitForTimeout(500); await p.click("[data-open]"); await p.waitForTimeout(1500);
  const j = await p.$eval("#list .card", c => c.id.slice(1)); await p.fill("#sid" + j, student("Testfam08").sis);   // exam 009 belongs to this demo student await p.dispatchEvent("#sid" + j, "input"); await p.waitForTimeout(500);
  await p.click("#ok" + j); await p.waitForTimeout(1000);

  step("3 Check for names (staged model replies)");
  await p.goto(B + "GradeLoop_names.html" + V()); await p.waitForTimeout(500);
  if (await p.$("#wsBar [data-open]")) { await p.click("#wsBar [data-open]"); await p.waitForTimeout(1200); }
  // 1.4 (G1, E35): the blank-box page first; Check for names then starts by itself
  await p.waitForFunction(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent), null, { timeout: 120000 });
  await p.click("#blankGo"); await p.waitForTimeout(1500);
  // the run's own end line (addendum 7, E0): since 2b no step page disables a button (grey is aria-disabled)
  await p.waitForFunction(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, { timeout: 300000 }); await p.waitForTimeout(800);
  const held = await p.$$eval("[data-clear]", x => x.length);
  const c0 = await p.$("[data-clear]"); if (c0) { await c0.click(); await p.waitForTimeout(800); }

  step("4 AI assistance: a made-up key typed in, the answers looked at on the confirm screen; nothing is sent");
  await p.goto(B + "GradeLoop_reader.html" + V()); await p.waitForTimeout(800);
  if (await p.$("#wsBar [data-open]")) { await p.click("#wsBar [data-open]"); await p.waitForTimeout(1500); }
  await p.fill("#key", FAKE_KEY); await p.fill("#model", "claude-opus-5-5"); await p.dispatchEvent("#model", "change"); await p.waitForTimeout(300);
  // the confirm screen, and the answers it would send cut from the answer PDFs and shown; then Back: Send is never pressed
  await p.waitForSelector("[data-q]", { timeout: 60000 }); await (await p.$("[data-q]")).check(); await p.waitForTimeout(300);
  await p.click("#goRead"); await p.waitForSelector("#lookBox", { state: "visible", timeout: 60000 });
  await p.click("#lookBox summary"); await p.waitForFunction(() => document.querySelectorAll("#looks .thumbs > *").length > 0, null, { timeout: 180000 });
  await p.waitForTimeout(500); await p.click("#cBack"); await p.waitForTimeout(500);

  step("5 Grade: rubrics, grading, a grader package");
  await p.goto(B + "GradeLoop_grade.html?settle=1&noauto=1&v=" + Date.now()); await p.waitForTimeout(600);
  await p.fill("#grader", "Demo Instructor"); await p.click("[data-open]"); await p.waitForSelector("#v6:not(.hide)"); await p.waitForTimeout(1200);
  // 1.4.1 (W24, E95): the demo ships with its five rubrics approved, so Grade opens with nothing to copy or approve
  const appr = await p.evaluate(async () => (await GLW.solutionsState(examRoot)).questions.map(x => x.ok));
  if (appr.length !== 5 || !appr.every(Boolean) || (await p.getAttribute("#toGrade", "aria-disabled")) === "true") throw new Error("Grade did not open the demo with all five rubrics approved: " + JSON.stringify(appr));
  // who grades, on Bring in your exam (E106): Q3 and Q4 to an assistant grader, who sees both; then Grade again
  await p.click("#whoLink"); await p.waitForSelector("#sWho:not(.hide)"); await p.waitForTimeout(500);
  for (const q of ["q03", "q04"]) { await p.click(`[data-other="${q}"]`); await p.fill(`[data-as="${q}"]`, "Sam"); }
  await p.click('[data-gl-view="both"]'); await p.click("#whoSave"); await p.waitForFunction(() => /^Saved by /.test(document.getElementById("whoSaid").textContent), null, { timeout: 20000 });
  await p.goto(B + "GradeLoop_grade.html?settle=1&noauto=1&v=" + Date.now()); await p.waitForTimeout(600);
  await p.fill("#grader", "Demo Instructor"); await p.click("[data-open]"); await p.waitForSelector("#v6:not(.hide)"); await p.waitForTimeout(1200);
  await p.click("#toGrade"); await p.waitForSelector("#v2:not(.hide)");
  const gradeAll = async () => { await p.waitForFunction(() => document.querySelectorAll(".card").length > 0, null, { timeout: 180000 }); await p.waitForTimeout(300);
    const n = await p.$$eval(".card", c => c.length); for (let k = 0; k < n; k++) { await p.keyboard.press("1"); if (k % 2) await p.keyboard.press("2"); await p.keyboard.press("Enter"); }
    await p.waitForTimeout(300); await p.click("#handBack"); await p.waitForSelector("#v2:not(.hide)"); };
  for (const q of [0, 1, 2]) { await p.click(`[data-take="${q}"]`); await p.waitForSelector("#v3:not(.hide)", { timeout: 30000 }); await gradeAll(); }
  await p.click("#toPlan"); await p.waitForTimeout(150); if (await p.isVisible("#toPlanYes")) await p.click("#toPlanYes"); await p.waitForSelector("#v6:not(.hide)"); await p.click('[data-mk="Sam"]');
  await p.waitForFunction(() => /Made|not made/.test(document.getElementById("pkMsg").textContent), null, { timeout: 180000 }); await p.waitForTimeout(500);

  step("The other grader: the package, unzipped, graded, handed back");
  const z = await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }), hd = await (await r.getDirectoryHandle("DEMO101_exam")).getDirectoryHandle("handoff");
    for await (const [nm, h] of hd.entries()) if (nm.endsWith(".zip")) { const u8 = new Uint8Array(await (await h.getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); } });
  const pkg = unzip(Buffer.from(z, "base64")), pkgFiles = Object.keys(pkg);
  // E112: the assistant graders' guide is in the package, byte for byte, without its logo line and the empty line under it
  { const g = fs.readFileSync(path.join(ROOT, "ASSISTANT_GRADERS.md")), cut = g.subarray(g.indexOf(10, g.indexOf(10) + 1) + 1);
    if (!pkg["START_HERE.txt"] || Buffer.compare(Buffer.from(pkg["START_HERE.txt"]), cut)) throw new Error("START_HERE.txt in the package is not ASSISTANT_GRADERS.md without its first two lines"); }
  setupDir("Sam_package", pkgFiles, f => pkg[f]); await copyIn("Sam_package", pkgFiles);
  await p.goto(B + "GradeLoop_grade.html?settle=1&noauto=1&v=" + Date.now()); await p.waitForTimeout(500);
  await p.fill("#grader", "Sam"); await pick("Sam_package"); await p.click("[data-choose]"); await p.waitForSelector("#v2:not(.hide)"); await p.waitForTimeout(800);
  for (const q of await p.$$eval("[data-take]", x => x.map(e => +e.dataset.take))) { await p.click(`[data-take="${q}"]`); await p.waitForSelector("#v3:not(.hide)", { timeout: 30000 }); await gradeAll(); }
  if (await p.evaluate(() => document.getElementById("hbMake").classList.contains("quiet"))) throw new Error("every answer is graded, and Make the file with my grades is still outlined (1240)");
  await p.click("#hbMake"); await p.waitForTimeout(1000);
  await p.click("#openChange"); await p.waitForSelector("#v1:not(.hide)");
  await p.fill("#grader", "Demo Instructor"); await pick("DEMO101_exam"); await p.click("[data-choose]"); await p.waitForSelector("#v6:not(.hide)"); await p.waitForTimeout(800);
  await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }), pk = await r.getDirectoryHandle("Sam_package"); let h = null;
    for await (const [nm, x] of pk.entries()) if (nm.startsWith("handback_")) h = x; window.showOpenFilePicker = async () => [h]; });
  await p.click("#hbAdd"); await p.waitForTimeout(1500);

  step("6 Return, and the grades file for Canvas");
  await p.goto(B + "GradeLoop_return.html" + V()); await p.waitForTimeout(500); await p.click("[data-open], [data-choose]"); await p.waitForTimeout(2000);
  await p.click("#make"); await p.waitForSelector("#done:not(.hide)", { timeout: 600000 }); await p.waitForTimeout(800);
  await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }), c = await (await r.getDirectoryHandle("DEMO101_exam")).getDirectoryHandle("classlist");
    let h; for await (const [nm, x] of c.entries()) if (nm.startsWith("Grades-")) h = x; window.showOpenFilePicker = async () => [h]; });
  await p.waitForSelector("#lmsOut .glt-pick", { timeout: 60000 }); await p.click("#lmsOut .glt-pick"); await p.waitForTimeout(500);
  await p.fill('#lmsOut [data-k="0"]', "Demo Final"); await p.fill('#lmsOut [data-k="1"]', "https://canvas.example.edu/courses/12345"); await p.dispatchEvent('#lmsOut [data-k="1"]', "input");
  await p.click("#lmsOut .glt-go"); await p.waitForFunction(() => /Written|Nothing written/.test(document.querySelector("#lmsOut .glt-out").textContent), null, { timeout: 120000 });
  await p.check("#sentTick"); await p.waitForTimeout(1000);
  { const end = await p.evaluate(() => { const e = document.getElementById("retNext"), b = e.querySelector("button"); return JSON.stringify([(e.querySelector("[data-gl-alldone]") || {}).textContent, b && b.textContent, e.querySelectorAll("a").length, [...document.querySelectorAll("button.need")].filter(x => x.getClientRects().length).length]); });      // 30 December 2026: done is a line, never a red button
    if (end !== '["Done: this exam is finished.","Back to your board",0,0]') throw new Error("every step is done, and Return does not say so with a line and one plain button: " + end); }
  const finished = await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle("GradeLoop exams", { create: true }), ex = await r.getDirectoryHandle("DEMO101_exam");
    try { await (await ex.getDirectoryHandle("return")).getFileHandle("grades.csv"); return true; } catch (e) { return false; } });

  step("1 Print: the exam PDF checked, on a copy of the demo exam's source folder (with no author folder, Print checks the PDF)");
  const srcFiles = demoFiles.filter(f => f.startsWith("source/"));
  setupDir("DEMO101_print", srcFiles, f => fs.readFileSync(path.join(DEMO, f))); await copyIn("DEMO101_print", srcFiles);
  await p.goto(B + "GradeLoop_print.html" + V()); await p.waitForTimeout(800);
  await pick("DEMO101_print"); await p.click("#choose");
  await p.waitForFunction(() => /ready|to fix/.test(document.getElementById("checkTitle").textContent), null, { timeout: 120000 }); await p.waitForTimeout(500);

  if (PLANT) { const a = student("Testfam05"), c = student("Testfam03");
    await p.evaluate(async ([x, y]) => { localStorage.setItem("planted", x); await (await caches.open("planted")).put("/planted", new Response(y)); },
      [a.fam + " " + a.login, c.giv + " " + c.sis]); }
  // what the browser kept, read from a fresh page
  const q = await b.newPage(); await q.goto(B + "help.html"); await q.waitForTimeout(500);
  const kept = await q.evaluate(async () => {
    const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); ls[k] = localStorage.getItem(k); }
    const ss = {}; for (let i = 0; i < sessionStorage.length; i++) { const k = sessionStorage.key(i); ss[k] = sessionStorage.getItem(k); }
    const idb = [];
    for (const d of await indexedDB.databases()) { const db = await new Promise(res => { const r = indexedDB.open(d.name); r.onsuccess = () => res(r.result); });
      for (const st of db.objectStoreNames) { const recs = await new Promise(res => { const out = []; const c = db.transaction(st).objectStore(st).openCursor();
          c.onsuccess = () => { const cur = c.result; if (!cur) return res(out); const v = cur.value;
            out.push({ key: String(cur.key), value: v && v.kind ? { handle: v.kind, name: v.name } : v }); cur.continue(); }; });
        idb.push({ db: d.name, store: st, records: recs }); }
      db.close(); }
    return { localStorage: ls, sessionStorage: ss, indexedDB: idb, cacheStorage: "caches" in self ? await caches.keys() : [],
      serviceWorkers: navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0, cookie: document.cookie };
  });
  kept.cookies = await b.cookies();
  await b.close(); srv.close();

  // search the whole profile, except the stand-in assessment folder, for every student string and the made-up key
  const needles = new Set(); for (const r of rows) { const [fam, giv] = r[0].split(",").map(s => s.trim()); [fam, giv, r[1], r[2], r[3]].forEach(s => s && needles.add(s)); }
  needles.add("MADEUPKEY");
  const rx = n => /^\d+$/.test(n) ? new RegExp("(?<![0-9A-Za-z.])" + n + "(?![0-9A-Za-z])") : new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const skip = path.join(PROF, "Default", "File System"), hits = {}; let scanned = 0, bytes = 0;
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name);
    if (f.startsWith(skip)) continue; if (e.isDirectory()) { walk(f); continue; } if (!e.isFile()) continue;
    let buf; try { buf = fs.readFileSync(f); } catch (err) { continue; } scanned++; bytes += buf.length;
    const t8 = buf.toString("latin1"), t16 = buf.toString("latin1").replace(/\x00/g, "");
    for (const n of needles) { const r = rx(n); if (r.test(t8) || r.test(t16)) (hits[f.slice(PROF.length)] ||= []).push(n); } } };
  walk(PROF);

  // the verdict
  const app = NET.filter(r => !r.setup), outside = NET.filter(r => !/^(http:\/\/127\.0\.0\.1[:/]|blob:|data:)/.test(r.url));
  const local = Object.keys(kept.localStorage), unexpected = local.filter(k => !EXPECTED_LOCAL.some(rx => rx.test(k)));
  const readerKept = kept.localStorage["gl-reader"] || "";
  const idbBad = kept.indexedDB.filter(s => s.db !== "gradeloop" || s.store !== "handles" || s.records.some(r => r.value !== null && !(r.value && r.value.handle)));
  const idbKeys = kept.indexedDB.flatMap(s => s.records.map(r => r.key)), idbUnexpected = idbKeys.filter(k => !EXPECTED_IDB.test(k));
  const READERS = ["GradeLoop_print.html", "GradeLoop_scan_in.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_grade.html", "GradeLoop_return.html"];
  const pdfBad = PDFCALLS.filter(c => c.isEvalSupported !== false), pdfBy = READERS.map(r => `${r.replace(/^GradeLoop_|\.html$/g, "")} ${PDFCALLS.filter(c => c.page === r).length}`).join(", ")
    + (pdfBad.length ? `; without the option: ${pdfBad.map(c => c.page + " (" + c.isEvalSupported + ")").join(", ")}` : "");
  const pdfOk = pdfBad.length === 0 && READERS.every(r => PDFCALLS.some(c => c.page === r));
  const checks = [
    ["The whole demo ran, to the grades file", finished],
    ["No request to any address other than this computer was attempted", BLOCKED.length === 0 && outside.length === 0],
    ["The check for names held back the staged answer, and it was cleared by a person", held >= 1],
    ["The browser kept only the expected settings and IndexedDB keys (VERIFYING.md, claim 4)", unexpected.length === 0 && idbUnexpected.length === 0],
    ["IndexedDB holds only the assessment folder's handle, never its files", idbBad.length === 0],
    // session storage: only the tab's random id, gl-tab (addendum 6, D3; VERIFYING.md, claim 4)
    ["Session storage holds only the tab's id (gl-tab); no cookies, cache storage or service workers", Object.keys(kept.sessionStorage).every(k => k === "gl-tab" && /^[0-9a-z]+-[0-9a-z]+$/.test(kept.sessionStorage[k])) && !kept.cookies.length && !kept.cacheStorage.length && !kept.serviceWorkers && !kept.cookie],
    ["The API key was not kept (the reader kept the service and model only)", !/MADEUPKEY/.test(JSON.stringify(kept)) && !/key/i.test(Object.keys(JSON.parse(readerKept || "{}")).join(","))],
    [`No student name, ID, SIS ID or login, and not the key, anywhere in the browser profile (${scanned} files, ${(bytes / 1e6).toFixed(0)} MB)`, Object.keys(hits).length === 0],
    ["No page errors", ERRS.length === 0],
    [`Every PDF opened with isEvalSupported: false, in each of the six pages that read PDFs (${PDFCALLS.length} calls: ${pdfBy})`, pdfOk],
  ];
  const record = { when: new Date().toISOString(), requests: { app: app.length, test_setup: NET.length - app.length, by_address: app.reduce((m, r) => { const u = new URL(r.url); const k = r.method + " " + (u.host || u.protocol); m[k] = (m[k] || 0) + 1; return m; }, {}), blocked: BLOCKED },
    kept, pdf_calls: PDFCALLS, search: { students: rows.length, strings: needles.size, files: scanned, bytes, left_out: "Default/File System (the stand-in assessment folder)", hits }, errors: ERRS,
    checks: checks.map(([c, ok]) => ({ check: c, ok })) };
  const out = PROF + "_record.json"; fs.writeFileSync(out, JSON.stringify(record, null, 1));
  console.log("\nRequests made by GradeLoop: " + app.length + ", by address: " + JSON.stringify(record.requests.by_address));
  console.log("What the browser kept: local storage " + JSON.stringify(local) + "; IndexedDB " + JSON.stringify(kept.indexedDB.map(s => s.records.map(r => r.key + "=" + (r.value && r.value.handle ? r.value.handle + " " + r.value.name : JSON.stringify(r.value))))));
  console.log("Session storage " + JSON.stringify(Object.keys(kept.sessionStorage)) + (unexpected.length || idbUnexpected.length ? "; NOT EXPECTED: " + JSON.stringify([...unexpected, ...idbUnexpected]) : ""));
  console.log("");
  for (const [c, ok] of checks) console.log((ok ? "  ok    " : "  FAIL  ") + c);
  const pass = checks.every(([, ok]) => ok);
  console.log("\n" + (pass ? "PASS" : "FAIL") + (PLANT ? " (with --plant, FAIL is the right answer: found in " + Object.keys(hits).join(", ") + ")" : "") + "\nFull record: " + out);
  if (KEEP) console.log("Browser profile kept at: " + PROF); else { fs.rmSync(PROF, { recursive: true, force: true }); fs.rmSync(PROF + "_setup", { recursive: true, force: true }); }
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("The test stopped: " + e.message.slice(0, 600)); process.exit(1); });
