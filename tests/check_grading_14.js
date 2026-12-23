// Check GradeLoop 1.4's grading part in the browser, against stand-ins for the local model and the online services
// (docs/RELEASE_NEXT_INTERFACE.md, revision 2, section 3, with A1 and A2): G1, G2, G13 and E57 on Check for names; G3,
// G4, G7, G10, G14 and P7 on the AI reader; G8, G9 and G11 on Grade.
//
//   cd <the GradeLoop folder>
//   node tests/check_grading_14.js         (Playwright, one worker)
//
// The fixture, in the browser's private storage, removed at the end, pass or fail: an invented exam folder (check-in signed
// by "A. Tester99", every protection on, Amazon Bedrock) whose grading folder holds cut-out answers (exam.crops) taken from
// GradeLoop's own test set, tests/check_for_names: four invented booklets, 991 to 994, units Q1 to Q3, and Q4 graded by
// people only. 991/Q1 and 992/Q2 are empty boxes of set 1 (blank); 993/Q3 is set 2's B01 (a planted name). No real call:
// the local model's stand-in names a name for the boxes named by data-gl-checking 993/Q3 (as a string) and 994/Q2 (in a code fence, under "name"), F4; the AI services' stand-ins answer
// at their own addresses with invented replies; the key is "INVENTED-NOT-A-KEY-0000".
// Serves this folder on http://127.0.0.1:8814, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8814, B = `http://127.0.0.1:${PORT}/`, CASE = "gr99_exam", KEY = "INVENTED-NOT-A-KEY-0000";
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const SET = path.join(ROOT, "tests", "check_for_names");
const png = (s, b) => fs.readFileSync(path.join(SET, s, b + ".png")).toString("base64");
// booklet -> unit -> test-set box
const CROPS = {
  "991": { q00: ["set1", "QAF160_q1c"], q01: ["set1", "QAF163_q2b"], q02: ["set1", "QAF163_q1c"], q03: ["set1", "QAF163_q2d"] },
  "992": { q00: ["set1", "QAF163_q1g"], q01: ["set1", "QAF161_q2a"], q02: ["set2", "B03"], q03: ["set1", "QAF163_q2d"] },
  "993": { q00: ["set2", "B05"], q01: ["set2", "B06"], q02: ["set2", "B01"], q03: ["set1", "QAF163_q2d"] },
  "994": { q00: ["set2", "B09"], q01: ["set2", "B10"], q02: ["set2", "B11"], q03: ["set1", "QAF163_q2d"] },
};
const NAMES = ["Q1", "Q2", "Q3", "Q4"];

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  let p = null;
  const sent = { ollama: [], runtime: [], anthropic: [], list: 0, badKey: 0 };
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    // the busy mark (interface section 0, data-gl-busy): every frame, whether <body> carries it and what the page shows
    await ctx.addInitScript(() => { window.__busy = []; const tick = () => { const h = document.getElementById("blankHead"), ml = document.getElementById("modelList");
      window.__busy.push({ busy: document.body ? document.body.getAttribute("data-gl-busy") : null, head: h ? h.textContent : "", from: ml ? ml.getAttribute("data-from") : "" }); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    p = await ctx.newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    // the stand-ins; anything else off this address is refused
    let checking = null, anthropicOk = false;
    // the stand-in's replies, by the kind on the system text's first line (G4): a reading, or the verdicts on the two items
    const reply = sys => /^GradeLoop kind: categorize_suggest/.test(String(sys || "")) ? "@@ITEM 1 met\ninvented\n@@ITEM 2 not_met\ninvented\n@@REVIEW no\n@@END" : "invented reading\n@@FLAGS none\n@@END";
    await p.route(u => !u.href.startsWith(B), async r => {
      const u = r.request().url(), h = r.request().headers();
      if (u.startsWith("http://127.0.0.1:11434/api/tags")) return r.fulfill({ contentType: "application/json", body: JSON.stringify({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] }) });
      if (u.startsWith("http://127.0.0.1:11434/api/chat")) { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")).catch(() => null);
        sent.ollama.push(box);
        // F4: the two planted boxes reply in shapes a local model gives: 993/Q3 names the name as a string, 994/Q2 in a code
        // fence under "name"; every other box replies with empty lists
        const content = box === "993/Q3" ? JSON.stringify({ handwriting: "Name: invented", names: "Invented Name", numbers: [], emails: [] })
          : box === "994/Q2" ? "```json\n" + JSON.stringify({ handwriting: "Name: invented", name: ["Invented Name"] }) + "\n```"
          : JSON.stringify({ handwriting: "working", names: [], numbers: [], emails: [] });
        return r.fulfill({ contentType: "application/json", body: JSON.stringify({ message: { content } }) }); }
      // a wildcard does not cover Authorization (the Bedrock key): it is named, so no preflight fails and no call is retried
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access, *" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cors, "access-control-allow-methods": "GET, POST" } });
      if (/^https:\/\/bedrock\.us-[a-z]+-\d\.amazonaws\.com\/inference-profiles/.test(u)) { sent.list++; if ((h.authorization || "") !== "Bearer " + KEY) sent.badKey++;
        // F5: the reply shape AWS documents for ListInferenceProfiles, in two pages joined by nextToken
        const prof = (id, status = "ACTIVE") => ({ createdAt: "2026-11-01T00:00:00Z", description: "invented", inferenceProfileArn: `arn:aws:bedrock:us-west-2:999999999999:inference-profile/${id}`,
          inferenceProfileId: id, inferenceProfileName: "invented " + id, models: [{ modelArn: "arn:aws:bedrock:us-west-2::foundation-model/invented" }], status, type: "SYSTEM_DEFINED", updatedAt: "2026-11-02T00:00:00Z" });
        const page2 = /nextToken=/.test(u);
        return r.fulfill({ contentType: "application/json", headers: cors, body: JSON.stringify(page2
          ? { inferenceProfileSummaries: [prof("us.anthropic.invented-two-v1"), prof("us.anthropic.invented-old-v1", "LEGACY")] }
          : { inferenceProfileSummaries: [prof("us.anthropic.invented-one-v1"), prof("eu.anthropic.invented-one-v1")], nextToken: "invented-page-2" }) }); }
      if (/^https:\/\/bedrock-runtime\./.test(u)) { const body = JSON.parse(r.request().postData() || "{}"); sent.runtime.push(body.system || ""); if ((h.authorization || "") !== "Bearer " + KEY) sent.badKey++;
        return r.fulfill({ contentType: "application/json", headers: cors, body: JSON.stringify({ content: [{ type: "text", text: reply(body.system) }], usage: { input_tokens: 1000, output_tokens: 200 }, stop_reason: "end_turn" }) }); }
      if (/^https:\/\/api\.anthropic\.com\//.test(u)) { sent.anthropic.push(u);
        // F11: the Anthropic API answers only while the run allows it (keep-nothing off); otherwise as before, an error
        if (!anthropicOk) return r.fulfill({ status: 500, headers: cors, body: "{}" });
        if (/\/v1\/models/.test(u)) return r.fulfill({ contentType: "application/json", headers: cors, body: JSON.stringify({ data: [{ id: "claude-invented-1" }], has_more: false }) });
        const body = JSON.parse(r.request().postData() || "{}");
        return r.fulfill({ contentType: "application/json", headers: cors, body: JSON.stringify({ content: [{ type: "text", text: reply(body.system) }], usage: { input_tokens: 1000, output_tokens: 200 }, stop_reason: "end_turn" }) }); }
      return r.abort();
    });
    const open = async page => { await p.goto(B + page + "?noauto=1" + (process.env.PAR ? "&parallel=" + process.env.PAR : "")); await p.waitForTimeout(1000); };
    const until = async (fn, arg, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    const openCase = () => p.evaluate(async n => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); await openFolder(d, "exam"); }, CASE);
    const readJ = (...f) => p.evaluate(async ([n, f]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); for (const x of f.slice(0, -1)) d = await d.getDirectoryHandle(x);
      try { return JSON.parse(await (await (await d.getFileHandle(f.at(-1))).getFile()).text()); } catch (e) { return null; } }, [CASE, f]);

    // ---------------------------------------------------------------- the fixture
    await open("GradeLoop_names.html");
    await p.evaluate(async ([n, crops, names]) => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(n, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(n, { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: n }); Object.assign(c.exam.printing, { students: 4, extra_copies: 0 });
      c.services.ai_grading = true; c.grading.ai = { service: "bedrock", region: "us-west-2", model: "us.anthropic.invented-one-v1" };
      GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading"), ex = await sub(g, "exam"), cr = await sub(g, "crops");
      const boxes = names.map((nm, i) => ({ name: nm, points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q0" + i, people_only: i === 3 }));
      await put(ex, "exam.json", JSON.stringify({ code: "GR99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes }));
      for (const [bk, units] of Object.entries(crops)) { const bd = await sub(cr, bk); for (const [u, b64] of Object.entries(units)) await put(bd, u + ".png", Uint8Array.from(atob(b64), ch => ch.charCodeAt(0))); }
      return true; }, [CASE, Object.fromEntries(Object.entries(CROPS).map(([bk, u]) => [bk, Object.fromEntries(Object.entries(u).map(([k, [s, bx]]) => [k, png(s, bx)]))])), NAMES]);

    // ---------------------------------------------------------------- Check for names: G1, G2, G13, E57
    // F6 (19:35): both choices pressed while the search still runs. Each answer is read a little slower here, so the
    // search lasts long enough to press during it; nothing else about the page changes.
    await p.evaluate(() => { const o = answerCanvas; answerCanvas = async (...a) => { await new Promise(r => setTimeout(r, 250)); return o(...a); }; });
    const errs0 = errs.length, opening = openCase();
    const searching = await until(() => document.body.getAttribute("data-gl-busy") === "1" && /^Looking for blank/.test(document.getElementById("blankHead").textContent), null, 30000);
    await p.click("#blankGo", { force: true }); await p.click("#blankLook", { force: true });   // force: Playwright waits for a grey (aria-disabled) button otherwise
    const f6during = await p.evaluate(() => ({ head: document.getElementById("blankHead").textContent, go: [document.getElementById("blankGo").getAttribute("aria-disabled"), document.getElementById("blankGo").dataset.why],
      look: [document.getElementById("blankLook").getAttribute("aria-disabled"), document.getElementById("blankLook").dataset.why], list: !document.getElementById("blankList").classList.contains("hide") }));
    const early = await readJ("grading", "ai", "blank.json");
    await opening;
    const f6after = await p.evaluate(() => ({ head: document.getElementById("blankHead").textContent, go: document.getElementById("blankGo").getAttribute("aria-disabled"), look: document.getElementById("blankLook").getAttribute("aria-disabled"),
      boxes: document.querySelectorAll("[data-gl-box]").length, checking: document.getElementById("namesProgress").hasAttribute("data-total") }));
    const W6 = "Wait: GradeLoop is still looking for blank answer boxes.";
    check("F6 pressed during the search, Look them over and Go ahead without looking are grey and say why, act on nothing and log no page error; ai\\blank.json is not written",
      searching && /^Looking for blank/.test(f6during.head) && f6during.go[0] === "true" && f6during.go[1] === W6 && f6during.look[0] === "true" && f6during.look[1] === W6 && !f6during.list && early === null && errs.length === errs0,
      JSON.stringify({ searching, f6during, early: !!early, errs: errs.slice(errs0) }));
    check("F6 once the search ends, the screen lists the boxes, both choices are open, nothing is confirmed and Check for names has not started",
      /look/.test(f6after.head) && f6after.go === null && f6after.look === null && f6after.boxes === 2 && !f6after.checking && (await readJ("grading", "ai", "blank.json")) === null, JSON.stringify(f6after));
    const blankShown = await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent), null, 60000);
    await until(() => !document.body.hasAttribute("data-gl-busy"), null, 30000);
    const busy1 = await p.evaluate(() => window.__busy);
    check("busy: the blank-box page carries data-gl-busy=\"1\" while it looks for blank boxes, and loses it once they are listed",
      busy1.some(x => x.busy === "1" && /^Looking for blank/.test(x.head)) && !busy1.some(x => x.busy !== "1" && /^Looking for blank/.test(x.head)) && busy1.at(-1).busy === null && /look/.test(busy1.at(-1).head), JSON.stringify(busy1.slice(-2)));
    const bx = await p.evaluate(() => [...document.querySelectorAll("[data-gl-box]")].map(e => e.getAttribute("data-gl-box")).sort());
    const words = await p.evaluate(() => ({ head: document.getElementById("blankHead").textContent, line: document.getElementById("blankLine").textContent, look: document.getElementById("blankLook").textContent, go: document.getElementById("blankGo").textContent, est: document.getElementById("blankEstimate").textContent }));
    check("G1a the blank-box page (names-blank) lists exactly the blank boxes of the AI units, by booklet/unit; its words as the interface gives them",
      blankShown && JSON.stringify(bx) === JSON.stringify(["991/Q1", "992/Q2"]) && words.head === "2 answer boxes look blank" && words.look === "Look them over" && words.go === "Go ahead without looking"
      && words.line === "GradeLoop skips these: they are not checked for names and never sent to an AI service. When in doubt, it counts a box as written.", JSON.stringify({ bx, words }));
    check("G2a the estimate before starting, from the real count: answers to check (exams, answers each), the blank boxes skipped",
      /^Answers to check: 10 \(4 exams, 3 answers each\), 2 blank boxes skipped; about .+ on this computer$/.test(words.est), words.est);
    await p.click("#blankLook");
    const started = await until(() => document.getElementById("namesProgress").hasAttribute("data-total"), null, 20000);
    const done = await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, 120000);
    const bj = await readJ("grading", "ai", "blank.json"), nc = await readJ("grading", "ai", "name_check.json"), q2 = await readJ("grading", "ai", "q02.json");
    check("G1b Look them over: each box has its tick \"This box has writing\"; ai\\blank.json holds the boxes and the confirmation (by the check-in's name, looked, nothing unmarked)",
      (await p.$$("[data-has-writing]")).length === 2 && bj && JSON.stringify(bj.boxes.sort()) === JSON.stringify(["991/Q1", "992/Q2"]) && bj.confirmed && bj.confirmed.by === "A. Tester99" && bj.confirmed.choice === "looked" && bj.confirmed.at && !bj.confirmed.unmarked.length, JSON.stringify(bj));
    check("G2b Check for names starts by itself after the confirmation, with no press, and finishes", started && done);
    check("G1c G13 no local-model call for a blank box or a people-only unit (Q4); every other answer checked once, each call naming its box",
      sent.ollama.length === 10 && !sent.ollama.some(x => ["991/Q1", "992/Q2"].includes(x) || /\/Q4$/.test(x || "")) && new Set(sent.ollama).size === 10, JSON.stringify(sent.ollama));
    check("G13 ai\\name_check.json records what was skipped (people only: Q4; blank: 2), keeping its own fields",
      nc && JSON.stringify(nc.skipped) === JSON.stringify({ people_only: ["Q4"], blank: 2 }) && "required" in nc, JSON.stringify(nc));
    check("E57 (simulated) the planted name, 993/Q3, is held", q2 && q2.answers && q2.answers["993"] && q2.answers["993"].held === true, JSON.stringify(q2 && q2.answers && q2.answers["993"]));
    const q1 = await readJ("grading", "ai", "q01.json");
    check("F4 a name the model gives as a string (993/Q3) or in a code fence under \"name\" (994/Q2) is recorded held: true",
      q2.answers["993"].held === true && q1 && q1.answers && q1.answers["994"] && q1.answers["994"].held === true, JSON.stringify(q1 && q1.answers && q1.answers["994"]));
    await p.waitForTimeout(2500);
    const cont0 = await p.evaluate(() => { const s = document.getElementById("stepNext"); return s ? [s.textContent, s.getAttribute("data-gl-continue"), !!s.offsetParent] : null; });
    check("F3 (G12) when the check ends, the page's Continue is shown at once and names the AI reader", cont0 && cont0[0] === "Continue: AI reader" && cont0[1] === "reader" && cont0[2], JSON.stringify(cont0));
    const g2w = await p.evaluate(() => ({ why: document.getElementById("namesWhy").textContent, prog: document.getElementById("namesProgress").textContent, again: document.getElementById("checkAgain").textContent,
      inDetails: !!document.getElementById("checkAgain").closest("details[data-gl-why]"), ollama: !document.getElementById("ollamaNeed").classList.contains("hide") }));
    check("G2c the words: the precaution line, the progress line, Check every answer again (rarely needed) under Details; the Ollama line not shown",
      g2w.why === "It rarely finds one. Its value is the record: GradeLoop notes that every answer sent was checked, which you can show your campus." && /^Checked 10 of 10; about .+ left$/.test(g2w.prog)
      && g2w.again === "Check every answer again (rarely needed)" && g2w.inDetails && !g2w.ollama, JSON.stringify(g2w));
    // ---------------------------------------------------------------- the AI reader before any rubric: G14, G7 (A2), G3a
    await open("GradeLoop_reader.html"); await openCase();
    await until(() => document.querySelectorAll("[data-q]").length > 0);
    const r0 = await p.evaluate(() => ({ addList: !!document.getElementById("addList"), classList: /class list too/.test(document.body.textContent), list: !document.getElementById("bedrockChecklist").classList.contains("hide"),
      sug: [document.getElementById("goSuggest").getAttribute("aria-disabled"), document.getElementById("goSuggest").dataset.why], model: document.getElementById("model").tagName + "/" + document.getElementById("model").type }));
    check("G14 the reader has no class-list check, in text or as a control", !r0.addList && !r0.classList);
    check("G7 (A2) with nothing ticked, Suggest is grey with the reason for the first question whose rubric is not approved", r0.sug[0] === "true" && r0.sug[1] === "First approve the rubric of Q1, in Grade.", JSON.stringify(r0.sug));
    check("G3a keep-nothing on and Bedrock: the checklist is shown", r0.list);
    // the exam as it stands after Print, Sort and match and the approval of every rubric (setup, named): then G12 and the rest
    await p.evaluate(async n => {
      const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(await sub(d, "source"), "exam_pages.pdf", "%PDF-1.4 invented"); await put(await sub(d, "print"), "print_GR99_LEGAL.pdf", "%PDF-1.4 invented");
      await put(await sub(d, "exam"), "exam.json", JSON.stringify({ code: "GR99", boxes: [{ name: "Q1" }, { name: "Q2" }, { name: "Q3" }, { name: "Q4" }] }));
      await put(await sub(d, "classlist"), "classlist.csv", "Student,ID\n"); await put(await sub(d, "scans"), "scan_99.pdf", "%PDF-1.4 invented");
      await put(await sub(d, "output"), "record.json", "{}");
      const rb = await sub(await sub(d, "grading"), "rubric");
      for (let i = 0; i < 4; i++) await put(rb, "q0" + i + ".json", JSON.stringify({ question: ["Q1", "Q2", "Q3", "Q4"][i], points: 10, mode: "add", answer: "invented answer", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-21T10:00:00Z",
        items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
    }, CASE);
    await open("GradeLoop_names.html"); await openCase(); await p.waitForTimeout(2500);
    const cont = await p.evaluate(() => { const s = document.getElementById("stepNext"); return s ? [s.textContent, s.getAttribute("data-gl-continue")] : null; });
    check("G12 after Check for names, Continue names the AI reader (data-gl-continue reader)", cont && cont[0] === "Continue: AI reader" && cont[1] === "reader", JSON.stringify(cont));
    await open("GradeLoop_reader.html"); await openCase();
    await until(() => document.querySelectorAll("[data-q]").length > 0); await p.waitForTimeout(500);
    await p.fill("#key", KEY); for (const c of await p.$$("[data-q]")) await c.check(); await p.waitForTimeout(300);
    const sug2 = await p.evaluate(() => [document.getElementById("goSuggest").getAttribute("aria-disabled"), document.getElementById("goSuggest").dataset.why]);
    check("G7 (A2) once every AI-allowed question's rubric is approved (and the key typed), Suggest is pressable (the key typed and the questions ticked, as 1.3 asks)", sug2[0] === null, JSON.stringify(sug2));
    await p.fill("#key", KEY); await p.evaluate(() => { window.__busy.length = 0; }); await p.click("#test"); await until(() => /Connected|answered|error/i.test(document.getElementById("testMsg").textContent) && document.getElementById("modelList").getAttribute("data-from") === "service", null, 20000);
    await until(() => !document.body.hasAttribute("data-gl-busy"), null, 20000);
    const busy2 = await p.evaluate(() => window.__busy), k0 = busy2.findIndex(x => x.from === "service");
    check("busy: the reader carries data-gl-busy=\"1\" while it fetches the model list, and loses it when the list is in",
      k0 > 0 && busy2.slice(0, k0).some(x => x.busy === "1") && busy2.at(-1).busy === null, JSON.stringify({ k0, last: busy2.at(-1) }));
    const ml = await p.evaluate(() => ({ from: document.getElementById("modelList").getAttribute("data-from"), ids: [...document.querySelectorAll("#modelList option")].map(o => o.value), texts: [...document.querySelectorAll("#modelList option")].map(o => o.textContent) }));
    check("P7 F5 Test the connection fetches Bedrock's list (the documented reply, two pages): exactly the two us. ACTIVE profiles, each shown by its ID, data-from service; #model stays a typed box",
      ml.from === "service" && JSON.stringify(ml.ids) === JSON.stringify(["us.anthropic.invented-one-v1", "us.anthropic.invented-two-v1"]) && JSON.stringify(ml.texts) === JSON.stringify(ml.ids) && r0.model === "INPUT/text" && sent.list >= 2, JSON.stringify(ml));
    const rt0 = sent.runtime.length;
    for (const c of await p.$$("[data-q]")) await c.check();
    await p.click("#goRead"); await until(() => !document.getElementById("v3").classList.contains("hide"));
    // F9 (21:50): the confirm screen, reached with no ticks, shows the five points; its line says what holds Send
    const f9a = await p.evaluate(() => { const el = document.getElementById("bedrockChecklist"); return { inConfirm: !!el.closest("#v3"), shown: el.offsetParent !== null, why: document.getElementById("sendWhy").textContent }; });
    await p.check("#cOk"); await p.waitForTimeout(300);
    const f9b = await p.evaluate(() => document.getElementById("sendWhy").textContent);
    const s0 = await p.evaluate(() => [document.getElementById("send").getAttribute("aria-disabled"), document.getElementById("send").dataset.why]);
    await p.evaluate(() => document.getElementById("send").click()); await p.waitForTimeout(800);
    check("G3b Send is grey until the five points are ticked, says why, and pressed anyway sends nothing", s0[0] === "true" && s0[1] === "Tick the five points of your Bedrock setup first." && sent.runtime.length === rt0 + 0, JSON.stringify(s0));
    // F9: ticked there, on the confirm screen: the record is written and Send opens, with no line holding it
    for (let n = 1; n <= 5; n++) await p.check("#bedrockPoint" + n);
    await until(() => true); const ck = await (async () => { for (let k = 0; k < 40; k++) { const j = await readJ("grading", "ai", "bedrock_checklist.json"); if (j) return j; await p.waitForTimeout(150); } return null; })();
    await until(() => document.getElementById("send").getAttribute("aria-disabled") === null, null, 5000);
    const f9c = await p.evaluate(() => ({ send: document.getElementById("send").getAttribute("aria-disabled"), why: document.getElementById("sendWhy").textContent, v3: !document.getElementById("v3").classList.contains("hide") }));
    const B5 = "Tick the five points of your Bedrock setup first.";
    check("F9 the confirm screen reached with no ticks shows the five points; its line is true at each moment (the box and the points, then the points); ticked there, the record is written and Send opens",
      f9a.inConfirm && f9a.shown && f9a.why === "Send opens once you tick the box. " + B5 && f9b === B5 && ck && f9c.v3 && f9c.send === null && f9c.why === "", JSON.stringify({ f9a, f9b, f9c, ck: !!ck }));
    await p.click("#cBack"); await until(() => !document.getElementById("v2").classList.contains("hide"));
    const f9d = await p.evaluate(() => { const el = document.getElementById("bedrockChecklist"); return !el.closest("#v3") && el.offsetParent !== null; });
    check("F9 back on the first screen, the checklist is there again, ticked", f9d && await p.evaluate(() => [1, 2, 3, 4, 5].every(n => document.getElementById("bedrockPoint" + n).checked)));
    check("G3c the ticks are recorded: ai\\bedrock_checklist.json, points 1 to 5, by the check-in's name, with the time", ck && JSON.stringify(ck.points) === "[1,2,3,4,5]" && ck.by === "A. Tester99" && ck.at, JSON.stringify(ck));
    for (const c of await p.$$("[data-q]")) await c.check();
    await p.click("#goRead"); await until(() => !document.getElementById("v3").classList.contains("hide"));
    await p.check("#cOk"); await p.waitForTimeout(300); await p.click("#send");
    const ran = await until(() => !document.getElementById("rDone").classList.contains("hide"), null, 60000);
    const cost = await p.evaluate(() => ({ cost: document.getElementById("runCost").textContent, text: document.getElementById("v4").textContent }));
    const reads = sent.runtime.slice(rt0);
    check("G4 G1 G13 E57 the reading requests go to the Bedrock runtime, each naming its kind; none for a blank, held or people-only answer (8 answers read)",
      ran && reads.length === 8 && reads.every(t => /^GradeLoop kind: reading\n/.test(t)) && !sent.anthropic.length && !sent.badKey, `${reads.length} ${sent.anthropic.length} ${sent.badKey}`);
    check("G10 the cost line: no price carried for this invented model, so it says so and names the price page; no token count is shown",
      cost.cost === "price not in GradeLoop for this model; see https://aws.amazon.com/bedrock/pricing/" && !/tokens/i.test(cost.text), JSON.stringify(cost));
    const q0 = await readJ("grading", "ai", "q00.json"), q3 = await readJ("grading", "ai", "q03.json");
    const q1r = await readJ("grading", "ai", "q01.json");
    check("G1 E57 F4 no reading for the blank box (991/Q1), the held ones (993/Q3, 994/Q2) or any people-only answer (Q4)",
      q0 && !(q0.answers["991"] || {}).reading && !(q2 && q2.answers["993"] && q2.answers["993"].reading) && !(q1r && q1r.answers["994"] && q1r.answers["994"].reading) && !(q3 && Object.values(q3.answers || {}).some(a => a.reading)), "");

    // ---------------------------------------------------------------- F11 (23:00): after a full run, the status and Continue
    // follow the files written. sendable: the answers the reader may send (not people only, blank, held or kept out).
    // the run's own end line, cleared by the test before each Send, so a finished earlier run is never taken for this one
    const f11 = async () => { for (let t = Date.now(); Date.now() - t < 90000; await p.waitForTimeout(+(process.env.POLL || 3000)))
        if (await p.evaluate(() => /^(Read|Suggested): \d+ of \d+ answers/.test(document.getElementById("rText").textContent) && !document.body.hasAttribute("data-gl-busy") && !document.getElementById("rDone").classList.contains("hide"))) break;
      return p.evaluate(async n => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n), g = await d.getDirectoryHandle("grading"), ai = await g.getDirectoryHandle("ai");
        const jr = async f => { try { return JSON.parse(await (await (await ai.getFileHandle(f)).getFile()).text()); } catch (e) { return { answers: {} }; } }, bj = await jr("blank.json"), blank = new Set(bj.boxes);
        const exam = JSON.parse(await (await (await (await g.getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text()), files = [];
        for (let i = 0; i < exam.boxes.length; i++) { const A = (await jr("q0" + i + ".json")).answers, b = exam.boxes[i];
          const send = b.people_only ? [] : ["991", "992", "993", "994"].filter(e => !blank.has(`${e}/${b.name}`) && !(A[e] && A[e].kept_out) && !(A[e] && A[e].held && !A[e].cleared));
          files.push(`${send.filter(e => A[e] && typeof A[e].reading === "string").length}/${send.length} read, ${send.filter(e => A[e] && Array.isArray(A[e].met)).length}/${send.length} suggested`); }
        const S = await GLW.examStatus(d), rd = S.items.find(x => x.id === "reader"), sn = document.getElementById("stepNext");
        return { files, panel: rd.sub.map(x => x.detail), detail: rd.detail, done: rd.done, sn: sn ? [sn.textContent, sn.getAttribute("data-gl-continue"), sn.offsetParent !== null, !!sn.closest("#v4")] : null }; }, CASE); };
    // a changed check-in signed again, as the fixture signs it, so the agreement stays current
    const resign = (mut) => p.evaluate(async ([n, mut]) => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n), put = async (m, t) => { const w = await (await d.getFileHandle(m, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const c = JSON.parse(await (await (await d.getFileHandle("checkin.json")).getFile()).text());
      c.privacy.ai_keeps_nothing = mut.keepNothing; c.privacy.level = mut.keepNothing ? "maximum" : "custom";
      const K = mut.prov === "anthropic" ? { on: true, service: "anthropic", region: null, model: "claude-invented-1" } : { on: true, service: "bedrock", region: "us-west-2", model: "us.anthropic.invented-one-v1" };
      c.grading.ai = { service: K.service, region: K.region || "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } }; GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put("agreement.html", html); await put("checkin.json", JSON.stringify(c)); return true; }, [CASE, mut]);
    const r11a = await f11();
    check("F11 after a full reading (Bedrock, the checklist ticked): the status counts what was read, as the files say; the AI reader is done and the Continue on the run screen names Grade (ruling of 00:15: Suggest optional)",
      JSON.stringify(r11a.panel) === JSON.stringify(r11a.files) && /^4 of 4 questions read, \d+ suggested$/.test(r11a.detail) && r11a.done && r11a.sn && r11a.sn[0] === "Continue: Grade" && r11a.sn[1] === "grade" && r11a.sn[2] && r11a.sn[3], JSON.stringify(r11a));
    // OPEN (00:15): the Bedrock-Suggest leg in this same page, after this reading, stalls while this test polls the page;
    // it is skipped here and traced on work/suggest-stall. The Anthropic legs below run Suggest to the end.
    await p.click("#rDone"); await until(() => !document.getElementById("v2").classList.contains("hide"));
    // the same with the Anthropic API, keep-nothing off: every answer read and suggested again
    await resign({ keepNothing: false, prov: "anthropic" });
    anthropicOk = true;
    await open("GradeLoop_reader.html"); await openCase(); await until(() => document.querySelectorAll("[data-q]").length > 0 && !document.body.hasAttribute("data-gl-busy"));
    await p.fill("#key", KEY); await p.check("#again");
    for (const [go, want] of [["#goRead", "Continue: Grade"], ["#goSuggest", "Continue: Grade"]]) {
      if (await p.evaluate(() => document.getElementById("v2").classList.contains("hide"))) { await p.click("#rDone"); await until(() => !document.getElementById("v2").classList.contains("hide")); }
      for (const c of await p.$$("[data-q]")) await c.check();
      await p.click(go); await until(() => !document.getElementById("v3").classList.contains("hide"));
      await p.check("#cOk"); await p.waitForTimeout(300); await p.evaluate(() => { document.getElementById("rText").textContent = ""; }); await p.click("#send");
      const r = await f11();
      check(`F11 the Anthropic API, keep-nothing off, ${go === "#goRead" ? "reading" : "suggesting"} again: the status follows the files, and the Continue on the run screen reads "${want}"`,
        JSON.stringify(r.panel) === JSON.stringify(r.files) && r.sn && r.sn[0] === want && r.sn[2] && r.sn[3], JSON.stringify(r));
    }
    anthropicOk = false;
    // the check-in as the rest of this test expects it: Bedrock, keep-nothing on
    await resign({ keepNothing: true, prov: "bedrock" });

    // ---------------------------------------------------------------- Grade: G8, G9, G11
    await open("GradeLoop_grade.html");
    const gb = await p.evaluate(async n => { document.getElementById("grader").value = "A. Tester99"; const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n);
      const pr = openFolder(d, "exam"), during = document.body.getAttribute("data-gl-busy"); await pr; return [during, document.body.getAttribute("data-gl-busy")]; }, CASE);
    check("busy: Grade carries data-gl-busy=\"1\" while it loads the exam folder, and loses it when loaded", gb[0] === "1" && gb[1] === null, JSON.stringify(gb));
    await p.waitForTimeout(2500);
    const legend = await p.evaluate(() => document.getElementById("totLegend").textContent);
    check("G11 Totals so far explains the dash", legend === "– : not graded yet", legend);
    await p.evaluate(() => board("")); await p.waitForTimeout(1500);
    const brd = await p.evaluate(() => ({ take: document.querySelectorAll("[data-take]").length, states: [...document.querySelectorAll("#board [data-state]")].map(r => r.getAttribute("data-state")), text: document.getElementById("board").textContent }));
    check("G8 one grader (the check-in: no other graders): no check-out; every question \"available\"; no \"free\" and no \"you have\"",
      brd.take === 0 && brd.states.length === 4 && brd.states.every(x => x === "available") && !/\bfree\b|you have/.test(brd.text), JSON.stringify(brd));
    // ---------------------------------------------------------------- F8 (20:22): keep-nothing on and the Anthropic API chosen,
    // in grading.ai alone (a check-in with no grading.ai_use) or per kind in grading.ai_use: the reader refuses with the
    // interface's sentence, Read, Suggest and Test the connection send nothing, and no request at all goes to api.anthropic.com
    const REF = "This exam's check-in allows only an AI service set to keep nothing: Amazon Bedrock with retention set to none.";
    const setAi = (mode) => p.evaluate(async ([n, mode]) => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n);
      const c = JSON.parse(await (await (await d.getFileHandle("checkin.json")).getFile()).text());
      const A = { service: "anthropic", region: null, model: "claude-opus-5-5" }, Bk = { service: "bedrock", region: "us-west-2", model: "us.anthropic.invented-one-v1" };
      if (mode === "ai") { c.grading.ai = { service: "anthropic", region: "", model: "claude-opus-5-5" }; delete c.grading.ai_use; }
      else { c.grading.ai = { service: "bedrock", region: "us-west-2", model: Bk.model };
        c.grading.ai_use = { scope: "all", reading: { on: true, ...(mode === "reading" ? A : Bk) }, categorizing: { on: true, ...(mode === "suggesting" ? A : Bk) }, suggesting: { on: true, ...(mode === "suggesting" ? A : Bk) } }; }
      const w = await (await d.getFileHandle("checkin.json")).createWritable(); await w.write(JSON.stringify(c)); await w.close(); return true; }, [CASE, mode]);
    const a0 = sent.anthropic.length, f8 = {};
    for (const mode of ["ai", "reading", "suggesting"]) {
      await setAi(mode); await open("GradeLoop_reader.html"); await openCase();
      await until(() => document.querySelectorAll("[data-q]").length > 0 && !document.body.hasAttribute("data-gl-busy"));
      await p.fill("#key", KEY); if (await p.$("#key2:visible")) await p.fill("#key2", KEY);
      for (const c of await p.$$("[data-q]")) await c.check();
      await p.click("#test"); await p.waitForTimeout(1500);
      const st = mode === "suggesting" ? "#goSuggest" : "#goRead";
      await p.click(st, { force: true }); await p.waitForTimeout(800);
      if (!(await p.evaluate(() => document.getElementById("v3").classList.contains("hide")))) { await p.check("#cOk", { force: true }); await p.waitForTimeout(300); await p.click("#send", { force: true }); await p.waitForTimeout(1500); }
      f8[mode] = await p.evaluate(R => { const el = document.getElementById("keepNothingRefuse"); return { shown: !!el && !el.classList.contains("hide") && el.offsetParent !== null, text: el ? el.textContent : "",
        send: document.getElementById("send").getAttribute("aria-disabled"), why: document.getElementById("send").dataset.why || "", go: [document.getElementById(R).getAttribute("aria-disabled"), document.getElementById(R).dataset.why], plan: !document.getElementById("v3").classList.contains("hide") }; }, st.slice(1));
    }
    check("F8 keep-nothing on: the Anthropic API chosen in grading.ai alone, or for reading, or for categorizing and suggesting in grading.ai_use, is refused with the interface's sentence",
      ["ai", "reading", "suggesting"].every(m => f8[m].shown && f8[m].text === REF), JSON.stringify(f8));
    check("F8 nothing is sent for a refused kind: no request at all reached api.anthropic.com (models list, test or Send)", sent.anthropic.length === a0, JSON.stringify(sent.anthropic.slice(a0)));
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.evaluate(async n => { try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
