// Check that the API key is asked for once while GradeLoop is open, and is never written anywhere (order 1050, G17).
//
//   cd <the GradeLoop folder>
//   node tests/check_key_memory.js         (Playwright, one worker, about 2 minutes; GL_CHROME=<path> runs that browser)
//
// The key is held by the shared worker gl_key.js, in memory. A fresh browser profile on disk, an invented exam in the browser's
// private storage, the invented key below. No call to an AI provider is made; every outside address is refused. Serves this
// folder on http://127.0.0.1:8831, GET only. The profile is removed at the end, pass or fail.
//
// --measure also reports how long the key stays after the last GradeLoop tab closes (about 3 minutes more).
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8831, B = `http://127.0.0.1:${PORT}/`, CASE = "km99_exam", KEY = "INVENTED-NOT-A-KEY-KEPT-0000", MEASURE = process.argv.includes("--measure");
const results = [];
function check(name, ok, detail) { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const wait = ms => new Promise(r => setTimeout(r, ms));
// the files of the browser profile that hold the key, as bytes or as two-byte text
function onDisk(dir) {
  const hits = []; let n = 0;
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name);
    if (e.isDirectory()) { walk(f); continue; } if (!e.isFile()) continue;
    let t; try { t = fs.readFileSync(f).toString("latin1"); } catch (x) { continue; } n++; if (t.includes(KEY) || t.replace(/\x00/g, "").includes(KEY)) hits.push(path.relative(dir, f)); } };
  walk(dir); return { n, hits };
}

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
    if (u === "/probe") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<title>probe</title>"); }      // not a GradeLoop page: it holds no lock
    const f = path.join(ROOT, path.normalize(u));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const PROF = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_key_")), errs = [], out = [];
  const b = await chromium.launchPersistentContext(PROF, { viewport: { width: 1280, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let open = true;
  try {
    await b.route(u => !/^(http:\/\/127\.0\.0\.1:8831\/|blob:|data:)/.test(u.href), r => { out.push(r.request().url()); return r.abort(); });
    const tab = async () => { const p = await b.newPage(); p.on("pageerror", e => errs.push(e.message)); return p; };
    const go = async (p, page) => { await p.goto(B + page + "?noauto=1"); await p.waitForTimeout(500); };
    const reader = async p => { await go(p, "GradeLoop_reader.html");
      await p.evaluate(async n => { await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), "exam"); }, CASE);
      await p.waitForSelector("#key", { state: "visible", timeout: 30000 }); await p.waitForFunction(() => document.querySelectorAll("[data-q]").length > 0); await p.waitForTimeout(200); };
    const box = p => p.inputValue("#key");
    const blank = b.pages()[0]; await blank.goto("about:blank");      // keeps the browser open when GradeLoop's tabs are closed

    let p = await tab(); await go(p, "GradeLoop_checkin.html");
    await p.evaluate(async n => {
      const o = await navigator.storage.getDirectory(), d = await o.getDirectoryHandle(n, { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: n }); c.services.ai_grading = true;
      const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" };
      c.grading.ai = { service: "anthropic", region: "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } };
      GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-26T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading");
      await put(await sub(g, "exam"), "exam.json", JSON.stringify({ code: "KM99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes: [{ name: "Q1", points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q00", people_only: false }] }));
      await put(await sub(await sub(g, "crops"), "991"), "q00.png", new Uint8Array([1]));
    }, CASE);

    await reader(p); check("K1 the first visit asks for the key: the box is empty", (await box(p)) === "");
    await p.fill("#key", KEY);
    await go(p, "GradeLoop_grade.html"); await go(p, "help.html"); await go(p, "GradeLoop_checkin.html"); await reader(p);
    check("K2 after Grade, Help and the check-in, AI assistance has the key and does not ask again", (await box(p)) === KEY && await p.evaluate(() => keyFor("anthropic")) === KEY);
    check("K3 the key is given for its own AI provider only", (await p.evaluate(() => GLW.sessionKey.get("bedrock"))) === "");
    await go(p, "GradeLoop_grade.html"); await wait(40000); await reader(p);
    check("K4 40 seconds on Grade, longer than the time the key is kept with nothing open: still there", (await box(p)) === KEY);
    { const d = onDisk(PROF); check(`K5 the key is in no file of the browser's profile while the browser is open (${d.n} files)`, d.n > 20 && !d.hits.length, d.hits.join(", ")); }

    const p2 = await tab(); await reader(p2); const both = (await box(p2)) === KEY;
    await p.evaluate(() => { document.getElementById("more").open = true; }); await p.click("#keyForget"); await p2.waitForTimeout(500);
    const now = [await box(p), await box(p2)]; await p2.close(); await reader(p);
    check("K6 Forget the key empties the box here and in another open tab, and the next visit asks", both && now[0] === "" && now[1] === "" && (await box(p)) === "", JSON.stringify({ both, now }));

    await p.fill("#key", KEY); await p.close(); await wait(30000); p = await tab(); await reader(p);
    check("K7 the last GradeLoop tab closed for 30 seconds, the browser still open: the key is forgotten", (await box(p)) === "");

    if (MEASURE) for (const s of [2, 5, 10, 13, 16, 20]) {
      await reader(p); await p.fill("#key", KEY); await p.waitForTimeout(300); await p.close(); await wait(s * 1000);
      const q = await b.newPage(); await q.goto(B + "probe");
      const k = await q.evaluate(() => new Promise(res => { const w = new SharedWorker("gl_key.js", { name: "gl-key", extendedLifetime: true }); w.port.onmessage = e => res(e.data.key); w.port.postMessage({ do: "get", prov: "anthropic", n: 1 }); }));
      console.log(`      ${s} s after the last tab closed: ${k ? "still held" : "forgotten"}`); await q.close(); p = await tab(); await wait(25000);
    }

    // a browser that does not know extendedLifetime reads none of its options but the name
    await b.addInitScript(() => { const S = window.SharedWorker; if (S) window.SharedWorker = function (u, o) { return new S(u, { name: o && o.name }); }; });
    await p.close(); await wait(20000); p = await tab(); await reader(p); await p.fill("#key", KEY); const kept = await p.evaluate(() => GLW.sessionKey.kept());
    const works = await p.evaluate(() => keyFor("anthropic")); await go(p, "GradeLoop_grade.html"); await reader(p);
    check("K8 a browser without extendedLifetime: the key works on the page, is held nowhere else, and the next visit asks", !kept && works === KEY && (await box(p)) === "", JSON.stringify({ kept, works: works === KEY }));

    await p.fill("#key", KEY); await b.close(); open = false;
    { const d = onDisk(PROF); check(`K9 the key is in no file of the browser's profile after the browser is closed (${d.n} files)`, d.n > 20 && !d.hits.length, d.hits.join(", ")); }
    const src = fs.readFileSync(path.join(ROOT, "gl_key.js"), "utf8").replace(/\/\/.*$/gm, "");
    check("K10 gl_key.js names no storage, no address and no other file", !/fetch|XMLHttp|WebSocket|EventSource|sendBeacon|importScripts|import\(|indexedDB|caches|storage|cookie|https?:|BroadcastChannel/i.test(src));
    check("K11 no page error, and nothing was asked of any other address", !errs.length && !out.length, JSON.stringify({ errs, out }));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 500)); }
  finally { if (open) await b.close(); srv.close(); fs.rmSync(PROF, { recursive: true, force: true }); }
  const bad = results.filter(x => !x).length; console.log(`\n${results.length - bad} of ${results.length} checks passed`); process.exit(bad ? 1 : 0);
})();
