// Where am I?, Check for names and AI assistance after André Knoesen's walk of 27 December 2026 (G27; findings N1 to N16; E162):
// one count everywhere, held answers that start kept out, one line per approval, and a panel nothing sticks out of.
//   node tests/check_name_check_walk.js        (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// A homework of one typed question and eight answers, in the browser's private storage; invented, with invented students. The local
// model is a stand-in and no request leaves the page. Serves this folder on http://127.0.0.1:8838, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http"), W = require("../gl_workspace.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8838, B = `http://127.0.0.1:${PORT}/`, HW = "ENG99_NameCheckWalkWithAVeryLongFolderName_WQ2027_OFF", J = JSON.stringify;
const DIGEST = "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc";
let ok = 0, n = 0; const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || d === undefined ? "" : "  (" + (typeof d === "string" ? d : J(d)).slice(0, 1200) + ")")); };
const HELD_LINE = "Each of these is kept out of the AI and graded by you. Switch one to Clear only if what was seen is not a person, for example a variable called name.", CLEARED = "Cleared: this answer will go to the AI.";

// ---------------------------------------------------------------- the count and the switch alone
{ const boxes = [{ name: "1(a)" }, { name: "1(b)", people_only: true }], A = { 1: { local: { found: [] } }, 2: { local: { found: ["a name"] }, held: true, held_reason: "x" }, 3: { kept_out: true, kept_out_reason: "y" }, 4: {}, 5: { local: { found: ["a name"] }, held_reason: "x", cleared: true } };
  const C = W.namesCount(boxes, ["1", "2", "3", "4", "5", "6"], () => A, new Set(["6/1(a)"])), again = W.namesCount(boxes, ["1", "2", "3", "4", "5", "6"], () => A, new Set(["6/1(a)"]), new Set(["1/1(a)"]));
  check("K1 the one count: blank boxes and questions for people only are outside it; a held or kept-out answer is counted as checked; an answer being checked again is not, until it is", J([C.tot, C.chk, C.held, C.cleared, C.done]) === J([5, 4, 2, 1, false]) && again.chk === 3, [C, again]);
  const a = { local: { found: ["a name"] }, held: true, held_reason: "the check on this computer saw a name" }, why = () => { a.held = true; };
  W.decideHeld(a, true, "A. Tester99"); const c = J([a.cleared, a.held, W.keptOut(a), a.decisions.map(d => [d.what, d.by, /^20\d\d-/.test(d.at)])]); W.decideHeld(a, false, "A. Tester99", why);
  check("K2 the switch goes to Clear and back, and keeps who and when each time", c === J([true, null, false, [["cleared", "A. Tester99", true]]]).replace("null", "null") && !a.cleared && W.keptOut(a) && a.decisions.length === 2 && a.decisions[1].what === "kept_out", [c, a]);
  const own = { local: { found: [] }, kept_out: true, kept_out_reason: "kept out by the instructor before sending" }; W.decideHeld(own, true, "A"); const o1 = W.keptOut(own); W.decideHeld(own, false, "A", () => { delete own.held; });
  check("K3 an answer the instructor kept out, cleared and switched back, is kept out again even when no rule finds anything in it", !o1 && W.keptOut(own), own);
  check("K4 Grade's note on an answer held for a label does not say that you kept it out", W.heldNote({ local: { found: ["has a label for a name"] }, held: true, held_reason: "has a label for a name" }) === "A label for a name was found here; this answer was never sent."); }

const PIC = fs.readFileSync(path.join(ROOT, "tests", "check_for_names", "set2", "B06.png")).toString("base64"), CLASS = 'student_id,name,section\n990000001,"Testfam1, Testgiv1",A\n990000002,"Testfam2, Testgiv2",A\n';
const TEXT = { 1: "The gain is -200.", 2: "testgiv2 and I found it.", 3: "Partner:", 4: 'name = "gain"', 5: "The gain is -200.", 6: "990 000 001", 7: "Someone99 helped.", 8: "The gain is -200." }, HELD = ["2", "3", "6", "7"];
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [], other = [], mid = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }); await ctx.addInitScript(() => { FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.setDefaultTimeout(15000);
    // the counts a person sees at one moment: the bar, the page's two lines, and Where am I?
    const counts = () => p.evaluate(() => { const num = (t, re) => { const m = t.match(re); return m ? m.slice(1).map(Number) : null; }, T = id => document.getElementById(id).textContent, li = [...document.querySelectorAll("#glwPanel .glw-list li")].find(e => (e.querySelector("a") || {}).textContent === "Check for names");
      return { bar: Math.round(8 * parseFloat(document.getElementById("localFill").style.width || "0") / 100), prog: num(T("namesProgress"), /Checked (\d+) of (\d+)/), msg: num(T("localMsg"), /: (\d+) of (\d+)/), sum: num(T("sumLine"), /^(\d+) of (\d+)/), panel: li ? num(li.querySelector(".glw-d").textContent, /^(\d+) of (\d+)/) : null }; });
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: J(o) });
      if (u.startsWith("http://127.0.0.1:11434/api/tags")) return json({ models: [{ name: "qwen2.5vl:7b", digest: DIGEST }] });
      if (u.startsWith("http://127.0.0.1:11434/api/chat")) { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); mid.push(await counts()); return json({ done_reason: "stop", message: { content: J({ handwriting: "x", names: box === "7/1(a)" ? ["Someone99"] : [], numbers: [], emails: [] }) } }); }
      other.push(u); return r.abort(); });
    const until = async (fn, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, a)) return true; await p.waitForTimeout(80); } return false; };
    const put = (f, t) => p.evaluate(async ([dir, f, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true }); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
      const w = await (await d.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(t.png ? Uint8Array.from(atob(t.png), c => c.charCodeAt(0)) : t.text); await w.close(); }, [HW, f, typeof t === "string" ? { text: t } : t]);
    const read = f => p.evaluate(async ([dir, f]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q); return JSON.parse(await (await (await d.getFileHandle(s.at(-1))).getFile()).text()); } catch (e) { return null; } }, [HW, f]);
    const open = async page => { await p.goto(B + page + "?noauto=1&k=" + Math.random()); await p.waitForTimeout(500); await p.evaluate(async dir => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); await GLW.DB.set("exam-folder", h); await openFolder(h, "exam"); GLW.where({}); }, HW); await until(() => document.querySelector("#glwPanel .glw-list")); await p.waitForTimeout(400); };
    const lines = () => p.evaluate(() => [...document.querySelectorAll("#glwPanel .glw-list li:not(.glw-steph)")].filter(e => e.querySelector(":scope > div > a")).map(e => ({ t: e.querySelector("a").textContent, d: e.querySelector(".glw-d").textContent, tag: (e.querySelector(".glw-tag-data") || {}).textContent || "" })));

    await p.goto(B + "GradeLoop_names.html?noauto=1"); await p.waitForTimeout(600);
    const ck = await p.evaluate(() => { const c = GLC.blank(); c.persona.name = "A. Tester99"; Object.assign(c.exam, { source: "prepared_folder", kind: "homework", course: "ENG 99", title: "Walk", term: "Winter 2027", folder_name: "x" }); Object.assign(c.services, { ai_grading: true, grade: true, scan_in: true, return: true }); c.grading.grade_in = "gradeloop";
      const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" }; c.grading.ai = { service: "anthropic", region: "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } }; GLC.settle(c); GLC.aiSettle(c); c.privacy.level = "custom"; c.privacy.names_check = false; return JSON.stringify(c); });      // off, as a hand edit leaves it
    const ex = J({ code: "HW99", course: "ENG 99", kind: "homework", layout: "AAAA0000", pages: 1, identity: [], crops: "crops", boxes: [{ name: "1(a)", points: 10, page: 1, rect_mm: [15, 20, 200, 180], region_id: "q00", unit_id: "q00", people_only: false, answer_type: "typed" }] });
    await put("checkin.json", ck); await put("classlist/classlist.csv", CLASS); await put("exam/exam.json", ex); await put("grading/exam/exam.json", ex); await put("output/record.json", "{}"); await put("exam/publish.json", J([{ file: "x.json" }]));
    await put("identity/submissions.json", J({ files: Object.keys(TEXT).map(k => ({ outcome: "taken_in", number: k })) })); await put("grading/rubric/q00.json", J({ status: "approved", answer: "-200", items: [{ id: "i1", text: "right", pts: 10 }] }));
    for (const k of Object.keys(TEXT)) { await put(`grading/crops/${k}/q00.png`, { png: PIC }); await put(`submissions/typed/${k}.json`, J({ text: { q00: TEXT[k] } })); }

    // ---------------------------------------------------------------- AI assistance before anything is checked (N13, N14)
    await open("GradeLoop_reader.html"); const r0 = await p.evaluate(() => ({ next: document.querySelector("#qrows tr td:last-child").innerHTML, held: document.getElementById("held").textContent }));
    check("N13 the Next column says Check for names first, and links there", /<a href="GradeLoop_names\.html">Check for names first<\/a>/.test(r0.next) && !/Read it/.test(r0.next), r0.next);
    check("N14 the held answers' box says that 8 answers wait for the check, and never that none is held", r0.held === "Not checked yet: 8 answers wait for Check for names.", r0.held);

    // ---------------------------------------------------------------- Where am I?: one line per approval, one question, nothing wider than the panel (N1 to N4, N6, N16)
    const L0 = await lines(), one = L0.filter(x => /[Ss]olutions and rubrics|Rubrics and final/.test(x.t));
    check("N4 the approval of the solutions and rubrics is one line", one.length === 1 && one[0].d === "approved", one);
    check("N2 one question is written as one: \"0 of 1 question read\", and no line says 1 questions or all 1", L0.some(x => /^0 of 1 question read/.test(x.d)) && !L0.some(x => /\b1 (questions|answers|exams)\b|all 1\b/.test(x.d)), L0.map(x => x.d));
    const fit = async () => p.evaluate(() => { const P = document.getElementById("glwPanel"), r = P.getBoundingClientRect(); return { over: P.scrollWidth - P.clientWidth, out: [...P.querySelectorAll("*")].filter(e => !e.closest("svg") && e.getClientRects().length && (e.getBoundingClientRect().right > r.right + 1 || e.getBoundingClientRect().left < r.left - 1)).map(e => e.className || e.tagName),
      wrapped: [...P.querySelectorAll(".glw-tag")].filter(e => e.getClientRects().length > 1 || e.getBoundingClientRect().height > 26).map(e => e.textContent), tags: P.querySelectorAll(".glw-tag").length, w: r.width }; });
    const wide = []; for (const [w, force] of [[1440, "360px"], [1440, ""], [360, ""]]) { await p.setViewportSize({ width: w, height: 800 }); await p.evaluate(f => { document.getElementById("glwPanel").style.width = f; if (!document.getElementById("glwPanel").classList.contains("open")) document.getElementById("glwBtn").click(); }, force); await p.waitForTimeout(500); wide.push(await fit()); }
    await p.setViewportSize({ width: 1440, height: 900 }); await p.evaluate(() => { document.getElementById("glwPanel").style.width = ""; });
    check("N1, N3 at 360 px, at its own width and on a 360 px window: no badge wraps and nothing is wider than the panel, with a long folder name", wide[0].w === 360 && wide.every(x => x.over <= 0 && !x.out.length && !x.wrapped.length && x.tags > 5), wide);
    const lk = await p.evaluate(() => { const g = document.querySelector("#glwPanel .glw-links"), a = [...g.querySelectorAll("a")], top = document.querySelector("#glwPanel .glw-loop").getBoundingClientRect().top; return { t: a.map(e => e.textContent), above: a.every(e => e.getBoundingClientRect().bottom <= top + 1), box: a.every(e => e.getBoundingClientRect().height >= 32 && getComputedStyle(e).borderTopWidth === "1px") }; });
    check("N16 Your exams and assignments, and This assignment's board, are buttons at the top of the panel", J(lk.t) === J(["Your exams and assignments", "This assignment's board"]) && lk.above && lk.box, lk);

    // ---------------------------------------------------------------- Check for names: the first screen, the check, its end
    await open("GradeLoop_names.html"); await until(() => /look/.test(document.getElementById("blankHead").textContent) && !/Looking/.test(document.getElementById("blankHead").textContent));
    const g0 = await p.evaluate(() => { const e = document.getElementById("gateBox"); return { seen: e.getClientRects().length > 0, above: e.getBoundingClientRect().top < document.getElementById("vBlank").getBoundingClientRect().top, t: document.getElementById("gateText").innerText.replace(/\s+/g, " ").trim(), go: document.getElementById("glwGo").textContent }; });
    check("N12 the first screen says that the check cannot be switched off, and that the check-in's file had it off", g0.seen && g0.above && g0.t === "For a homework or lab this check cannot be switched off. Each typed answer is also compared with your class list, on this computer. The check-in's file had this switched off; GradeLoop kept it on.", g0);
    check("N8a while the blank boxes are the question, Where am I? names their button", g0.go === "Go ahead without looking", g0.go);
    await p.click("#blankGo"); await until(() => /^Checked \d/.test(document.getElementById("localMsg").textContent)); await p.waitForTimeout(700);
    check("N5 during the check the bar, the page's lines and Where am I? show one count, at every answer", mid.length === 8 && mid.every((m, k) => m.bar === k && [m.prog, m.msg, m.sum, m.panel].every(x => J(x) === J([k, 8]))), mid);
    const e1 = await p.evaluate(() => ({ est: document.getElementById("namesEstimate").textContent, prog: document.getElementById("namesProgress").textContent, line: document.getElementById("examLine").textContent, sum: document.getElementById("sumLine").textContent, ask: document.getElementById("blankAsk").getClientRects().length, go: document.getElementById("glwGo").textContent, next: (document.getElementById("stepNext") || {}).textContent }));
    check("N7 when it is done, the lines above read as finished, with one question written as one", e1.est === "8 answers checked." && e1.prog === "" && /8 assignments, 1 question, 8 answers\.$/.test(e1.line) && e1.sum === "8 of 8 answers checked, 4 held back (below).", e1);
    check("N8 Where am I?'s button names the next step, the page's own, and the blank boxes' buttons are gone", !e1.ask && !!e1.next && e1.go === e1.next && /^Continue: /.test(e1.go), e1);
    const L1 = await lines(), at = t => L1.find(x => x.t === t) || {};
    check("N9 Where am I? says 4 held back, and not that names were found", at("Check for names").d === "8 checked; 4 held back", L1);
    check("N6 the solutions and rubrics never carry may hold names; the answers' own steps do", (L1.find(x => /[Ss]olutions and rubrics/.test(x.t)) || {}).tag === "no names" && at("Grading").tag === "may hold names", L1);

    // ---------------------------------------------------------------- held answers: kept out from the start, and a switch (N10, E162)
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#held [data-gl-held]")].map(tr => { const o = tr.querySelector("[data-out]"), c = tr.querySelector("[data-clear]"), bg = e => getComputedStyle(e).backgroundColor; return { ex: o.dataset.out.split("|")[1], state: tr.dataset.glHeld, out: [o.textContent, o.className, bg(o)], clear: [c.textContent, c.className, bg(c)], says: c.nextElementSibling.textContent }; }));
    const css = await p.evaluate(() => { const v = k => { const d = document.createElement("i"); d.style.color = `var(${k})`; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }; return { ok: v("--ok"), part: v("--part") }; });
    const h0 = await rows(), over = await p.textContent("#held [data-gl-heldline]"), red = await p.$$eval("#held .need", x => x.length);
    check("N10 every held answer starts as Kept out, in green; the line above the list is the ruled one; nothing in the list is red or undecided", J(h0.map(x => x.ex)) === J(HELD) && h0.every(x => x.state === "out" && x.out[0] === "Kept out" && x.out[2] === css.ok && x.clear[0] === "Clear: a false alarm") && over === HELD_LINE && !red, [h0, over, css]);
    await p.click('[data-clear="0|3"]'); await until(() => document.querySelector('[data-gl-held="cleared"]')); await p.waitForTimeout(600); const h1 = await rows(), a1 = (await read("grading/ai/q00.json")).answers[3], w1 = (await lines()).find(x => x.t === "Check for names").d;
    check("N10a switched to Clear: orange, with the ruled words; who and when are kept; Where am I? counts it", h1[1].state === "cleared" && h1[1].clear[2] === css.part && h1[1].says === CLEARED && a1.cleared === true && a1.decisions.length === 1 && a1.decisions[0].by === "A. Tester99" && !isNaN(Date.parse(a1.decisions[0].at)) && w1 === "8 checked; 3 held back; 1 cleared by you", [h1[1], a1, w1]);
    await p.click('[data-out="0|3"]'); await until(() => !document.querySelector('[data-gl-held="cleared"]')); const h2 = await rows(), a2 = (await read("grading/ai/q00.json")).answers[3];
    check("N10b and back: green, kept out, and the file has both decisions", h2[1].state === "out" && h2[1].out[2] === css.ok && a2.held === true && !a2.cleared && J(a2.decisions.map(d => d.what)) === J(["cleared", "kept_out"]), [h2[1], a2]);
    await p.click('[data-clear="0|3"]'); await until(() => document.querySelector('[data-gl-held="cleared"]'));
    await open("GradeLoop_reader.html"); const h3 = await rows(), r1 = await p.evaluate(() => { const P = planWork("read", [0], false); return { work: P.work.map(w => w.ex), next: document.querySelector("#qrows tr td:last-child").textContent, held: document.querySelectorAll("#held [data-gl-waiting]").length }; });
    check("N10c AI assistance has the same list and the same switch, and would send the cleared answer and none that is kept out", J(h3.map(x => x.state)) === J(["out", "cleared", "out", "out"]) && J(r1.work) === J(["1", "3", "4", "5", "8"]) && r1.next === "Read it" && !r1.held, [h3.map(x => x.state), r1]);
    check("N99 no page error, and nothing was asked of any other address", !errs.length && !other.length, [errs, other]);
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 700)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
