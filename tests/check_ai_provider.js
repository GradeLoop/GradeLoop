// Check that AI assistance refuses a provider it cannot use, and sends nothing.
//
//   cd <the GradeLoop folder>
//   node tests/check_ai_provider.js         (Playwright, one worker; about a minute)
//
// Steps: Check-in and 4 AI assistance. An invented exam in the browser's private storage, removed at the end, pass or fail: two booklets,
// 991 and 992, and units Q1 and Q2, cut from GradeLoop's own test set, checked for names against a stand-in and read. Its check-in then
// names, for reading, for categorizing and suggesting, or for both, a provider AI assistance cannot use. Keys are pasted, and Read and
// Suggest are taken as far as the page lets them go, Send included. Every request off the computer is caught here and counted.
//   AP1 none is sent, and the page says why in the ruled words        AP4 the check-in offers only the providers that can be used
//   AP2 the kind whose provider can be used still runs                AP5 a check-in that names another is shown in red, not changed
//   AP3 Test the connection sends nothing either                      AP6 the rule itself, in every spelling
// No real call is made; the keys are invented. Serves this folder on http://127.0.0.1:8848, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const C = require("../gl_checkin.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8848, B = `http://127.0.0.1:${PORT}/`, CASE = "ap99_exam", KEY = "INVENTED-NOT-A-KEY-0000", J = JSON.stringify;
const MODEL = "qwen2.5vl:7b", TESTED = "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc";
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const png = b => fs.readFileSync(path.join(ROOT, "tests", "check_for_names", "set2", b + ".png")).toString("base64");
const CROPS = { "991": { q00: png("B03"), q01: png("B05") }, "992": { q00: png("B06"), q01: png("B11") } };
const PLANTED = [["ollama", "Ollama, on this computer"], ["", "no AI provider"], ["invented_ai", "invented_ai"]];
const WORDS = (name, kind) => `This exam's check-in chooses ${name} for ${kind}. AI assistance can use only Amazon Bedrock or Anthropic. Change it at the check-in; nothing was sent.`, READ = "reading", SUGG = "categorizing and suggesting";

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
    const f = path.join(ROOT, path.normalize(u));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  let p = null;
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    p = await ctx.newPage(); const errs = [], off = []; p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), async r => {
      const u = r.request().url(), cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*, authorization, content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access", "access-control-allow-methods": "GET, POST" };
      const json = o => r.fulfill({ contentType: "application/json", headers: cors, body: J(o) });
      if (u.startsWith("http://127.0.0.1:11434/api/tags")) return json({ models: [{ name: MODEL, digest: TESTED }] });
      if (u.startsWith("http://127.0.0.1:11434/api/chat")) return json({ message: { content: J({ handwriting: "working", names: [], numbers: [], emails: [] }) }, done_reason: "stop" });
      if (r.request().method() === "OPTIONS") { off.push({ to: new URL(u).host, preflight: true }); return r.fulfill({ status: 204, headers: cors }); }
      const t = r.request().postData() || ""; off.push({ to: new URL(u).host, answer: /"type":"image"/.test(t) });
      const suggest = /GradeLoop kind: categorize_suggest/.test(t);
      return json({ content: [{ type: "text", text: suggest ? "@@ITEM 1 met\ninvented\n@@ITEM 2 not_met\ninvented\n@@REVIEW no\n@@END" : "invented reading\n@@FLAGS none\n@@END" }], usage: { input_tokens: 1000, output_tokens: 200 }, stop_reason: "end_turn" }); });
    const until = async (fn, arg, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(100); } return false; };
    const open = async page => { await p.goto(B + page + "?noauto=1&parallel=1"); await p.waitForTimeout(700); await p.evaluate(async n => openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), "exam"), CASE); await until(() => !document.body.hasAttribute("data-gl-busy")); };

    // ---------------------------------------------------------------- the fixture
    await p.goto(B + "GradeLoop_names.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(async ([n, crops]) => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(n, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(n, { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: n }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 });
      c.services.ai_grading = true;
      const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" };
      c.grading.ai = { service: "anthropic", region: "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } };
      GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-22T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading"), ex = await sub(g, "exam"), cr = await sub(g, "crops"), rb = await sub(g, "rubric"), names = ["Q1", "Q2"];
      const boxes = names.map((nm, i) => ({ name: nm, points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q0" + i, people_only: false }));
      await put(ex, "exam.json", JSON.stringify({ code: "AP99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes }));
      for (const [bk, units] of Object.entries(crops)) { const bd = await sub(cr, bk); for (const [u, b64] of Object.entries(units)) await put(bd, u + ".png", Uint8Array.from(atob(b64), ch => ch.charCodeAt(0))); }
      for (let i = 0; i < 2; i++) await put(rb, "q0" + i + ".json", JSON.stringify({ question: names[i], points: 10, mode: "add", answer: "invented answer", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-22T10:00:00Z",
        items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
      // the blank boxes already looked at: none, so Check for names is not held by that screen
      await put(await sub(g, "ai"), "blank.json", JSON.stringify({ boxes: [], confirmed: { by: "A. Tester99", at: "2026-12-22T10:00:00Z", choice: "looked", unmarked: [] } }));
    }, [CASE, CROPS]);

    // checked for names, and read, so that Suggest has everything it asks for
    await open("GradeLoop_names.html"); await p.evaluate(() => document.getElementById("goLocal").click()); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, 60000); await p.waitForTimeout(500);
    const io = (file, text) => p.evaluate(async ([n, file, text]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); const q = file.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); const h = await d.getFileHandle(q.at(-1));
      if (text === null) return (await h.getFile()).text(); const w = await h.createWritable(); await w.write(text); await w.close(); return text; }, [CASE, file, text]);
    const edit = async (file, how) => { const o = JSON.parse(await io(file, null)); how(o); await io(file, J(o)); return o; };
    for (const q of ["q00", "q01"]) await edit(`grading/ai/${q}.json`, o => { for (const a of Object.values(o.answers)) { a.reading = "invented reading"; a.reading_flags = []; } });
    // the check-in names a provider, by hand, as an older check-in or an edited file may
    const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" };
    const plant = (kinds, service) => edit("checkin.json", o => { o.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } }; for (const k of kinds) o.grading.ai_use[k] = { on: true, service, region: null, model: "invented-model" }; });
    // Read or Suggest, taken as far as the page goes
    const run = async go => { await open("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); off.length = 0;
      for (const id of ["#key", "#key2"]) if (await p.isVisible(id)) await p.fill(id, KEY);
      for (const c of await p.$$("[data-q]")) await c.check(); await p.evaluate(() => { document.getElementById("again").checked = true; }); await p.waitForTimeout(200); const early = await p.evaluate(() => { const e = document.getElementById("provRefused"); return e && e.checkVisibility() ? e.textContent : ""; });
      await p.click(go); await until(() => !document.getElementById("v3").classList.contains("hide") || !!document.getElementById("err2").textContent);
      const went = await p.evaluate(() => !document.getElementById("v3").classList.contains("hide")), said = await p.evaluate(() => document.getElementById("err2").textContent);
      if (went) { await p.check("#cOk"); await p.waitForTimeout(300); await p.click("#send"); await until(() => !document.getElementById("rDone").classList.contains("hide"), null, 60000); }
      await p.waitForTimeout(300); return { went, said, early, sent: off.filter(x => !x.preflight).length, answers: off.filter(x => x.answer).length, to: [...new Set(off.map(x => x.to))].join() }; };
    for (const [service, name] of PLANTED) for (const [where, kinds] of [["reading", ["reading"]], ["categorizing and suggesting", ["categorizing", "suggesting"]], ["both", ["reading", "categorizing", "suggesting"]]]) {
      await plant(kinds, service); const rd = kinds.includes("reading"), sg = kinds.includes("suggesting"), r = await run("#goRead"), s = await run("#goSuggest");
      const none = (x, kind) => !x.went && x.sent === 0 && x.to === "" && x.said === WORDS(name, kind), runs = x => x.went && x.answers > 0 && x.to === "api.anthropic.com";
      check(`AP1 "${service}" for ${where}: nothing leaves the computer for it, and the page says why${rd && sg ? "" : "; AP2 the other kind, on Anthropic, runs"}`,
        (rd ? none(r, READ) : runs(r)) && (sg ? none(s, SUGG) : runs(s)) && [r, s].every(x => x.early === [rd && WORDS(name, READ), sg && WORDS(name, SUGG)].filter(Boolean).join(" ")), J({ read: r, suggest: s }));
      if (rd && sg) { await open("GradeLoop_reader.html"); await p.fill("#key", KEY); off.length = 0; await p.evaluate(() => document.getElementById("test").click()); await until(() => !["", "testing…"].includes(document.getElementById("testMsg").textContent)); await p.waitForTimeout(300);
        const m = await p.textContent("#testMsg"); check(`AP3 "${service}" for both: Test the connection sends nothing and says why`, off.length === 0 && m === WORDS(name, READ), J([m, off])); }
    }
    await plant(["suggesting"], "ollama"); const half = await run("#goSuggest");
    check("AP1b categorizing on Anthropic and suggesting on a provider that cannot be used, in a file edited by hand: Suggest sends nothing", !half.went && half.sent === 0 && half.said === WORDS(PLANTED[0][1], SUGG), J(half));

    await plant(["reading", "categorizing", "suggesting"], "constructor"); await open("GradeLoop_reader.html"); const odd = await p.evaluate(() => document.getElementById("kindsLine").textContent);
    check("AP8 a provider named by a word JavaScript also knows is shown as the word it is", odd === "Reading: constructor, invented-model. Categorizing and suggesting: constructor, invented-model.", odd);

    // the check-in
    const text = await io("checkin.json", null); await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(900);
    const seen = t => p.evaluate(t => { C = GLC.load(t); fill(); return { said: GLC.problems(C, "grading").map(x => x.text), kinds: [...document.querySelectorAll("#aiKinds [data-kind]")].map(r => { const s = r.querySelector("select"); return { kind: r.dataset.kind, now: s.value, shows: s.selectedOptions[0].textContent, offers: [...s.options].filter(o => !o.disabled).map(o => o.textContent), red: s.className }; }), line: document.querySelector("#aiKinds + p").textContent, next: GLC.nextAvailable(C, "grading", {}) }; }, t);
    const o = JSON.parse(text); for (const k of ["reading", "categorizing", "suggesting"]) o.grading.ai_use[k] = { on: true, service: "anthropic", region: null, model: "claude-invented-1" };
    const good = await seen(J(o)); o.grading.ai_use.reading = { on: true, service: "ollama", region: null, model: MODEL }; const old = await seen(J(o));
    check("AP4 the check-in offers Amazon Bedrock and Anthropic for each kind, and no other", good.kinds.length === 3 && good.kinds.every(k => J(k.offers) === J(["Amazon Bedrock", "Anthropic"]) && k.now === "anthropic") && !good.said.length && !/Ollama/.test(good.line), J(good));
    check("AP5 a check-in that names Ollama for reading keeps it, in red, with the same words; the page does not go on", old.kinds[0].now === "ollama" && old.kinds[0].shows === "Ollama, on this computer" && J(old.kinds[0].offers) === J(["Amazon Bedrock", "Anthropic"]) && J(old.said) === J([WORDS(PLANTED[0][1], READ)]) && !old.next && /need/.test(old.kinds[0].red) && !/need/.test(old.kinds[1].red), J(old));
    check("AP6 the rule: only the two providers pass, by their exact names", ["bedrock", "anthropic"].every(s => C.aiRefusal && C.aiRefusal(s, "reading") === "") && ["ollama", "", null, undefined, "Anthropic", "anthropic ", "none", "constructor", "__proto__", "toString"].every(s => C.aiRefusal && /nothing was sent\.$/.test(C.aiRefusal(s, "suggesting"))));
    check("AP7 no error on any page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, String(e.message || e).slice(0, 600)); }
  finally { try { await p.evaluate(async n => (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }), CASE); } catch (e) {} await b.close(); srv.close(); }
  const bad = results.filter(r => !r.ok).length; console.log(bad ? `\nFAIL: ${bad} of ${results.length}` : `\nPASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
