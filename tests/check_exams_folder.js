// Another exams folder can be opened (1.4.2; F1, E127): Change on Assessments in GradeLoop and the door's third button open the browser's
// folder window, and an exam remembered from the old folder is forgotten. Driven through the pages, as a person does it.
//
//   cd <the GradeLoop folder>
//   npm install playwright@1.63.0      (once; the version check_no_data_kept.js was run with)
//   npx playwright install chromium    (once)
//   node tests/check_exams_folder.js   [--show]
//
// Needs Node 18 or later. GL_CHROME=<path> runs it with that Chrome in place of Playwright's own. The folders are made in
// the browser's private file system, with an invented exam and no student; the browser's folder window is stood in for by a
// function that hands over the folder the test names, and counts how often it was opened. Serves this folder on
// http://127.0.0.1:8795, GET only; every other address is refused. It ends with PASS or FAIL; the browser profile is
// deleted at the end, pass or fail.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8795, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const J = JSON.stringify;
function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end("Only GET"); }
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(req.method === "HEAD" ? undefined : fs.readFileSync(f));
  });
  return new Promise(r => srv.listen(PORT, "127.0.0.1", () => r(srv)));
}
// in every page: the stand-in folder window (localStorage "test-pick": the folder's path; "" is a window closed without a
// choice) and the browser's Allow ("test-deny": a folder's name whose permission is refused)
const STAND_IN = () => {
  const at = async p => { let d = await navigator.storage.getDirectory(); for (const q of p.split("/")) d = await d.getDirectoryHandle(q); return d; };
  window.showDirectoryPicker = async o => { localStorage.setItem("test-opened", +(localStorage.getItem("test-opened") || 0) + 1); localStorage.setItem("test-options", JSON.stringify(o || {}));
    const p = localStorage.getItem("test-pick"); if (!p) throw new DOMException("closed", "AbortError"); return at(p); };
  const P = FileSystemHandle.prototype, says = async h => localStorage.getItem("test-deny") === h.name ? "denied" : "granted";
  P.queryPermission = function () { return says(this); }; P.requestPermission = function () { return says(this); };
};
(async () => {
  const srv = await serve(), PROF = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_folder_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: !process.argv.includes("--show"), viewport: { width: 1366, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  const ERRS = [];
  try {
    await b.route(u => !/^(http:\/\/127\.0\.0\.1[:/]|blob:|data:)/.test(u.href), r => r.abort());
    await b.addInitScript(STAND_IN);
    const open = async page => { const p = await b.newPage(); p.on("pageerror", e => ERRS.push(e.message)); await p.goto(B + page); await p.waitForTimeout(700); return p; };
    const p = await open("index.html");
    // two exams folders, one exam in each, and a third exams folder that holds the first one's assessment folder inside it
    await p.evaluate(async exam => { const root = await navigator.storage.getDirectory();
      const put = async (at, text) => { const parts = at.split("/"); let d = root; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(text); await w.close(); };
      for (const f of ["Big/Exams A/OLD_Quiz", "Exams B/NEW_Quiz"]) { await put(f + "/exam/exam.json", exam); await put(f + "/author/author_input.md", "invented"); } }, fs.readFileSync(path.join(ROOT, "demo", "DEMO101_exam", "exam", "exam.json"), "utf8"));
    const set = (p, o) => p.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem(k, v); }, o);
    const opened = p => p.evaluate(() => +(localStorage.getItem("test-opened") || 0));
    const kept = p => p.evaluate(async () => { const out = {}; for (const k of ["exams-parent", "exam-folder", "print-root", "grade-package"]) { const h = await GLW.DB.get(k); out[k] = h ? h.name : null; } return out; });
    // what the browser itself remembers, beside this tab's own (a key without a tab id)
    const shared = p => p.evaluate(async () => { const d = await GLW.DB.open(); const get = k => new Promise(r => { const q = d.transaction("handles").objectStore("handles").get(k); q.onsuccess = () => r(q.result ? q.result.name : null); });
      return { exam: await get("exam-folder"), print: await get("print-root") }; });
    const buttons = (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel + " button")].map(x => [x.id, x.textContent, x.className]), sel);
    const list = p => p.evaluate(() => ({ view: [...document.querySelectorAll("[data-view]")].find(s => !s.classList.contains("hide")).id, parent: document.getElementById("parentName").textContent, folders: [...document.querySelectorAll("#examList .exfolder")].map(x => x.textContent), refused: document.getElementById("changeRefuse").textContent }));
    const remember = (p, o) => p.evaluate(async o => { const root = await navigator.storage.getDirectory(); for (const [k, v] of Object.entries(o)) { let d = root; for (const q of v.split("/")) d = await d.getDirectoryHandle(q); await GLW.DB.set(k, d); } }, o);

    // ---- the door
    check("X1 the door with no folder remembered: the two buttons of 1.4.1 and no third", J(await buttons(p, ".door .choices")) === J([["bYes", "Yes: open it", ""], ["bNo", "No: help me make one", "quiet"]]), J(await buttons(p, ".door .choices")));
    await set(p, { "test-pick": "Big/Exams A" });
    await p.click("#bYes"); await p.waitForURL(/GradeLoop_checkin\.html#exams/); await p.waitForTimeout(900);
    let L = await list(p);
    check("X2 a first folder: Yes opens the folder window, and Assessments in GradeLoop lists its exam", L.view === "v-which" && L.parent === "Exams A" && J(L.folders) === '["OLD_Quiz"]' && await opened(p) === 1, J(L));
    await p.goto(B + "index.html"); await p.waitForTimeout(700);
    check("X3 the door with a folder remembered: Yes names it, then \"Yes: open a different folder\" (outlined), then No", J(await buttons(p, ".door .choices")) === J([["bYes", "Yes: open Exams A", ""], ["bOther", "Yes: open a different folder", "quiet"], ["bNo", "No: help me make one", "quiet"]]), J(await buttons(p, ".door .choices")));
    await set(p, { "test-pick": "Exams B" });
    await p.click("#bYes"); await p.waitForURL(/GradeLoop_checkin\.html#exams/); await p.waitForTimeout(700); L = await list(p);
    check("X4 Yes still opens the folder remembered, with no folder window", L.parent === "Exams A" && await opened(p) === 1, J([L, await opened(p)]));

    // ---- the door's third button
    await remember(p, { "exam-folder": "Big/Exams A/OLD_Quiz", "print-root": "Big/Exams A/OLD_Quiz", "grade-package": "Big" });
    await p.goto(B + "index.html"); await p.waitForTimeout(700);
    await set(p, { "test-pick": "" }); await p.click("#bOther"); await p.waitForTimeout(400);
    const closed = await kept(p);
    check("X5 the folder window closed without a choice: nothing changes", /index\.html$/.test(p.url()) && await opened(p) === 2 && closed["exams-parent"] === "Exams A" && closed["exam-folder"] === "OLD_Quiz" && await p.evaluate(() => document.getElementById("refuse").textContent) === "", J(closed));
    await set(p, { "test-pick": "Exams B" }); await p.click("#bOther"); await p.waitForURL(/GradeLoop_checkin\.html#exams/); await p.waitForTimeout(900);
    L = await list(p); let K = await kept(p), S = await shared(p);
    check("X6 Yes: open a different folder: the window opens at Documents to read and write, and Assessments in GradeLoop lists the new folder's exam", await opened(p) === 3 && J(JSON.parse(await p.evaluate(() => localStorage.getItem("test-options")))) === J({ mode: "readwrite", startIn: "documents" }) && L.view === "v-which" && L.parent === "Exams B" && J(L.folders) === '["NEW_Quiz"]', J(L));
    check("X7 the exam remembered from the old folder is forgotten, the browser's and this tab's, on the step pages and on Typeset; the assistant grader package stays", K["exams-parent"] === "Exams B" && K["exam-folder"] === null && K["print-root"] === null && S.exam === null && S.print === null && K["grade-package"] === "Big", J([K, S]));

    // ---- Change on Assessments in GradeLoop
    await p.click("#examList button[data-before]"); await p.waitForTimeout(900);
    const inExam = await kept(p);
    await p.goto(B + "GradeLoop_checkin.html?v=2#exams"); await p.waitForTimeout(700);
    await set(p, { "test-pick": "" }); await p.click("#bChangeParent"); await p.waitForTimeout(400); L = await list(p);
    check("X8 Change opens the folder window at once, on the same page; closed without a choice, nothing changes", await opened(p) === 4 && L.view === "v-which" && L.parent === "Exams B" && L.refused === "" && inExam["exam-folder"] === "NEW_Quiz" && (await kept(p))["exam-folder"] === "NEW_Quiz", J([L, inExam]));
    await set(p, { "test-pick": "Exams B/NEW_Quiz" }); await p.click("#bChangeParent"); await p.waitForTimeout(400); L = await list(p);
    const W1 = await p.evaluate(() => GLW.DOOR.exam), beside = await p.evaluate(() => document.getElementById("changeRefuse").previousElementSibling.id);
    check("X9 one exam's folder is refused beside Change, in the door's words, and nothing changes", L.refused === W1 && beside === "bChangeParent" && L.parent === "Exams B" && (await kept(p))["exams-parent"] === "Exams B", J(L));
    await set(p, { "test-pick": "Big/Exams A", "test-deny": "Exams A" }); await p.click("#bChangeParent"); await p.waitForTimeout(400); L = await list(p);
    check("X10 Allow not given: refused beside Change, in the door's words, and nothing changes", L.refused === await p.evaluate(() => GLW.DOOR.denied) && L.parent === "Exams B" && (await kept(p))["exam-folder"] === "NEW_Quiz", J(L));
    await set(p, { "test-pick": "Exams B", "test-deny": "" }); await p.click("#bChangeParent"); await p.waitForTimeout(700); L = await list(p);
    check("X11 the same folder chosen again changes nothing: the remembered exam stays, and the refusal is gone", L.parent === "Exams B" && L.refused === "" && (await kept(p))["exam-folder"] === "NEW_Quiz", J([L, await kept(p)]));
    // an exam open in the check-in, then Change: another tab keeps its own exam
    const t2 = await open("index.html"); await remember(t2, { "exam-folder": "Exams B/NEW_Quiz" });
    await p.click("#examList button[data-before]"); await p.waitForTimeout(900);
    await p.evaluate(() => go("which")); await p.waitForTimeout(500);
    const before = await p.evaluate(() => dir && dir.name);
    await set(p, { "test-pick": "Big/Exams A" }); await p.click("#bChangeParent"); await p.waitForTimeout(900); L = await list(p); K = await kept(p);
    check("X12 Change to another folder: its exams are listed, the old exam is forgotten, and the check-in lets go of the exam it had open", before === "NEW_Quiz" && await p.evaluate(() => dir) === null && L.parent === "Exams A" && J(L.folders) === '["OLD_Quiz"]' && K["exam-folder"] === null, J([before, L, K]));
    check("X13 another open tab keeps its own exam", (await kept(t2))["exam-folder"] === "NEW_Quiz", J(await kept(t2)));
    // an exam that lies inside the new folder stays
    await remember(p, { "exam-folder": "Big/Exams A/OLD_Quiz", "print-root": "Big/Exams A/OLD_Quiz" });
    await set(p, { "test-pick": "Big" }); await p.click("#bChangeParent"); await p.waitForTimeout(700); K = await kept(p); S = await shared(p);
    check("X14 a remembered exam that lies inside the new folder is kept", K["exams-parent"] === "Big" && K["exam-folder"] === "OLD_Quiz" && K["print-root"] === "OLD_Quiz" && S.exam === "OLD_Quiz", J([K, S]));

    // ---- the check-in's own door
    await set(p, { "test-deny": "Big" }); await p.goto(B + "GradeLoop_checkin.html?again=1"); await p.waitForTimeout(700);
    check("X15 the check-in opened with nothing handed over: the same three buttons, the first naming the folder", await p.evaluate(() => !document.getElementById("v-welcome").classList.contains("hide")) && J((await buttons(p, "#v-welcome .actions")).map(x => x.slice(0, 2))) === J([["bYes", "Yes: open Big"], ["bOther", "Yes: open a different folder"], ["bNo", "No: help me make one"]]), J(await buttons(p, "#v-welcome .actions")));
    const n = await opened(p); await set(p, { "test-pick": "Exams B" }); await p.click("#bOther"); await p.waitForTimeout(900); L = await list(p);
    check("X16 its third button opens the folder window and lists the folder chosen", await opened(p) === n + 1 && L.view === "v-which" && L.parent === "Exams B" && J(L.folders) === '["NEW_Quiz"]', J(L));
    check("no page errors", !ERRS.length, ERRS.join(" | "));
  } catch (e) { check("the test ran to the end", false, e.stack.slice(0, 600)); }
  finally { await b.close(); srv.close(); fs.rmSync(PROF, { recursive: true, force: true }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `\nFAIL (${bad} of ${results.length} checks failed)` : `\nPASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
