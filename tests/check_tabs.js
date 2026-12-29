// Two tabs, one exam: the header never interrupts a run, each tab keeps its own exam, and one tab writes an exam at a
// time (phase 2b, addendum 6: D2, D3, D4). Runs the demo exam's Sort and match in a fresh browser.
//
//   cd <the GradeLoop folder>
//   npm install playwright@1.63.0      (once; the version check_no_data_kept.js was run with)
//   npx playwright install chromium    (once)
//   node tests/check_tabs.js            [--show]
//
// Needs Node 18 or later, GradeLoop's libraries in lib/ and the demo exam in demo/DEMO101_exam (invented students only).
// GL_CHROME=<path> runs it with that Chrome in place of Playwright's own. The exam folders are copies of the demo exam
// in the browser's private file system (the only place a test can give a page a folder without a person clicking), as
// in check_no_data_kept.js. Serves this folder on http://127.0.0.1:8798, GET only; every other address is refused.
// It ends with PASS or FAIL. The browser profile is deleted at the end, pass or fail.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), os = require("os"), http = require("http");

const ROOT = path.resolve(__dirname, "..");
const PORT = 8798, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now();
const SHOW = process.argv.includes("--show");
const DEMO = path.join(ROOT, "demo", "DEMO101_exam");
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
    ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".pdf": "application/pdf", ".zip": "application/zip", ".whl": "application/zip", ".md": "text/markdown" };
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

(async () => {
  if (!fs.existsSync(path.join(ROOT, "lib", "pdfjs")) || !fs.existsSync(DEMO)) { console.log("lib/ or demo/DEMO101_exam is missing."); process.exit(2); }
  const srv = await serve();
  const PROF = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_tabs_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: !SHOW, viewport: { width: 1366, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  const ERRS = [];
  try {
    await b.route(u => !/^(http:\/\/127\.0\.0\.1[:/]|blob:|data:)/.test(u.href), r => r.abort());
    await b.route(/\/__testdata\//, r => { const rel = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\/__testdata\//, "");
      return r.fulfill({ body: fs.readFileSync(path.join(DEMO, rel)), headers: { "cache-control": "no-store", "content-type": "application/octet-stream" } }); });
    const open = async () => { const p = await b.newPage(); p.on("pageerror", e => ERRS.push(e.message)); return p; };
    const demoFiles = filesUnder(DEMO);
    const copyIn = (p, folder) => p.evaluate(async ([folder, files]) => { const root = await navigator.storage.getDirectory();
      try { await root.removeEntry(folder, { recursive: true }); } catch (e) {}
      const top = await root.getDirectoryHandle(folder, { create: true });
      for (const f of files) { const parts = f.split("/"); let d = top; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(await (await fetch("/__testdata/" + f)).arrayBuffer()); await w.close(); } }, [folder, demoFiles]);
    const pick = (p, name) => p.evaluate(async name => { const r = await navigator.storage.getDirectory(); const d = await r.getDirectoryHandle(name); window.showDirectoryPicker = async () => d; }, name);
    // Sort and match, on an assessment folder, up to Start (the class list read in, as a person does)
    const toStart = async (p, folder) => {
      await p.goto(B + "GradeLoop_scan_in.html" + V()); await p.waitForTimeout(800); await pick(p, folder);
      await p.click((await p.$("#wsBar [data-choose]")) ? "#wsBar [data-choose]" : "#wsBar [data-open]"); await p.waitForTimeout(3000);     // this folder, not the one remembered
      if (await p.$("#lmsInBox .glt-go")) {     // the class list, read in once: a second tab on the same exam finds it done
        await p.waitForFunction(() => document.querySelector("#lmsInBox .glt-go").getAttribute("aria-disabled") !== "true", null, { timeout: 180000 });
        await p.click("#lmsInBox .glt-go"); await p.waitForFunction(() => /Written|Nothing written/.test(document.querySelector("#lmsInBox .glt-out").textContent), null, { timeout: 120000 });
      }
      await p.waitForTimeout(1500);
    };
    const running = p => p.evaluate(() => !document.getElementById("v2").classList.contains("hide") && document.getElementById("v3").classList.contains("hide") && document.getElementById("v4").classList.contains("hide"));
    const finished = p => p.waitForSelector("#v3:not(.hide), #v4:not(.hide)", { timeout: 900000 });

    const p1 = await open();
    await p1.goto(B + "index.html" + V());
    console.log("  copying the demo exam in, three times"); await copyIn(p1, "TABS_A"); await copyIn(p1, "TABS_B"); await copyIn(p1, "TABS_C");

    // ---------------------------------------------------------------- D2: the header never interrupts
    console.log("  D2: Sort and match, then Help and a leave mid-run");
    await toStart(p1, "TABS_A");
    await p1.click("#start"); await p1.waitForTimeout(1500);
    const [help] = await Promise.all([b.waitForEvent("page", { timeout: 10000 }), p1.click("header.top a[href^='help.html']")]);
    await p1.waitForTimeout(500);
    check("D2a Help, pressed mid-sort, opens in a new tab; the sort goes on in its own tab", !!help && /help\.html/.test(help.url()) && /GradeLoop_scan_in\.html/.test(p1.url()) && await running(p1),
      `help: ${help && help.url()}, this tab: ${p1.url()}`);
    await help.close();
    let asked = null; p1.once("dialog", d => { asked = d.type(); d.dismiss().catch(() => {}); });
    await p1.evaluate(() => { location.href = "index.html"; }).catch(() => {}); await p1.waitForTimeout(1500);
    check("D2b leaving Sort and match mid-sort gets the browser's leave-page question; staying keeps the run", asked === "beforeunload" && /GradeLoop_scan_in\.html/.test(p1.url()) && await running(p1), `dialog: ${asked}, url ${p1.url()}`);
    const stayed = /GradeLoop_scan_in\.html/.test(p1.url()); if (stayed) await finished(p1);
    check("D2c the sort finishes in its tab", stayed && await p1.evaluate(() => !document.getElementById("v3").classList.contains("hide") || !document.getElementById("v4").classList.contains("hide")));
    let after = null; p1.once("dialog", d => { after = d.type(); d.accept().catch(() => {}); });
    await p1.goto(B + "index.html" + V()); await p1.waitForTimeout(500);
    check("D2d once nothing is being written, leaving asks nothing", after === null && /index\.html/.test(p1.url()), `dialog: ${after}`);

    // ---------------------------------------------------------------- D3: each tab carries its own exam
    console.log("  D3: tab 1 on Grade for exam A; tab 2 opens exam B from Assessments in GradeLoop");
    const fromYourExams = async (p, folder) => {      // the door's Yes is a folder window: the exams folder is handed over as the door does
      await p.goto(B + "index.html" + V()); await p.evaluate(async () => { await GLW.DB.set("exams-parent", await navigator.storage.getDirectory()); });
      await p.goto(B + "GradeLoop_checkin.html#exams"); await p.waitForTimeout(1500);
      await p.click(`#examList [data-made="before-checkin"]:has(.exfolder:text-is("${folder}")) [data-before]`); await p.waitForTimeout(1500);   // 1.4 (G11)
    };
    const shows = (p, a, b2) => p.evaluate(([a, b2]) => { const t = document.body.innerText; return t.includes(a) && !t.replace(/Another tab opened [^.]*\./, "").includes(b2); }, [a, b2]);
    await fromYourExams(p1, "TABS_A");
    const boardA = await p1.evaluate(() => document.getElementById("boardTitle").textContent);
    await p1.goto(B + "GradeLoop_grade.html" + V()); await p1.waitForTimeout(2500);
    const p2 = await open(); await fromYourExams(p2, "TABS_B");
    const boardB = await p2.evaluate(() => document.getElementById("boardTitle").textContent);
    await p1.waitForTimeout(1500);
    const line = await p1.evaluate(() => (document.getElementById("otherTab") || {}).textContent || "");
    check("D3a tab 2 opens exam B on its board; tab 1, on Grade for exam A, stays on A and says so in one line",
      boardA === "TABS_A" && boardB === "TABS_B" && line === "Another tab opened TABS_B. This tab stays on TABS_A." && await shows(p1, "TABS_A", "TABS_B"), `boards ${boardA}/${boardB}; line "${line}"`);
    await p1.reload(); await p1.waitForTimeout(2500);
    check("D3b tab 1 reloaded: still exam A", await shows(p1, "TABS_A", "TABS_B"));
    const fresh = await open(); await fresh.goto(B + "GradeLoop_grade.html" + V()); await fresh.waitForTimeout(2500);
    check("D3d a tab opened fresh, with nothing handed to it, takes the browser's remembered assessment folder (the last one opened: B)", await shows(fresh, "TABS_B", "TABS_A"));
    await fresh.close();
    await p1.click("nav.glsteps a[href^='GradeLoop_checkin.html#board']"); await p1.waitForTimeout(2500);
    const back = await p1.evaluate(() => document.getElementById("boardTitle").textContent);
    await p1.click("#bContinue"); await p1.waitForTimeout(2500);
    check("D3c tab 1's Your board and Continue: exam A's board, and its next page on exam A", back === "TABS_A" && await shows(p1, "TABS_A", "TABS_B"), `board ${back}, page ${p1.url()}`);

    // ---------------------------------------------------------------- D4: one writer per exam
    console.log("  D4: both tabs on Sort and match for the same exam; tab 1 starts, then tab 2");
    await toStart(p1, "TABS_C"); await toStart(p2, "TABS_C");
    const read2 = await p2.evaluate(() => document.body.innerText.includes("TABS_C"));
    await p1.click("#start"); await p1.waitForTimeout(1500);
    const busy1 = await running(p1);
    await p2.click("#start"); await p2.waitForTimeout(1500);
    const refused = await p2.evaluate(() => [(document.getElementById("lockLine") || {}).textContent || "", document.getElementById("v2").classList.contains("hide"), GLW.isWriting()]);
    check("D4a tab 2, reading the same exam, may open it; its Start, while tab 1 sorts, is refused with the line and does not start (nothing written by it)",
      read2 && busy1 && refused[0] === "This exam is being worked on in another tab. Finish there, or close that tab." && refused[1] === true && refused[2] === false && await running(p1), JSON.stringify(refused));
    await finished(p1);
    await p2.click("#start"); await p2.waitForTimeout(1500);
    check("D4b once tab 1 is done, tab 2 may start: the line goes", await p2.evaluate(() => !document.getElementById("lockLine")) && (await running(p2) || await p2.evaluate(() => !document.getElementById("v3").classList.contains("hide") || !document.getElementById("v4").classList.contains("hide"))));
    await finished(p2);

    check("no page error", !ERRS.length, ERRS.slice(0, 5).join(" | "));
  } catch (e) { check("the run itself", false, e.message.split("\n")[0]); }
  finally {
    await b.close(); srv.close(); try { fs.rmSync(PROF, { recursive: true, force: true }); } catch (e) {}
  }
  const failed = results.filter(r => !r.ok).length;
  console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
  process.exit(failed ? 1 : 0);
})();
