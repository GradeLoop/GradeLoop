// E167 (27 December 2026): with AI off, the check-in asks and states nothing about AI, and there is no check for names (way B); with AI on
// nothing changes. Also the words of orders 1105 and 1112 (R2, R8). The real pages, invented work only.
// GL_ROOT=<another build's folder> runs the same checks on that build.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(process.env.GL_ROOT || path.join(__dirname, "..")), PORT = 8859, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + String(d).slice(0, 900) + ")")); };
// the rule and the agreement, without a page
{
  const C = require(path.join(ROOT, "gl_checkin.js")), W = require(path.join(ROOT, "gl_workspace.js"));
  const mk = f => { const c = C.blank(); Object.assign(c.exam, { kind: "lab", source: "prepared_folder", course: "ZZ 999", title: "Lab 1", term: "Winter 2027", folder_name: "zz99" }); c.persona.name = "A. Tester99"; f(c); return C.settle(c); };
  const text = c => { const L = C.agreementLines(c); return [...L.will, ...L.you].map(x => x.text); }, AI = /AI provider|Ollama|names in answers|what was sent|Bedrock|Anthropic|never send/i;
  const offs = { "the switch under Grade": c => { c.services.ai_grading = false; }, "the AI provider None": c => { c.grading.ai.service = "none"; }, "the scope None": c => { C.aiChange(c, "ai_scope", "none"); }, "grading on paper": c => { c.grading.grade_in = "paper"; } };
  for (const [t, f] of Object.entries(offs)) for (const kind of ["lab", "homework", "exam"]) { const c = mk(x => { x.exam.kind = kind; f(x); }), L = text(c), p = C.pathOf(c);
    check(`O1 ${kind}, AI off by ${t}: no line about AI in the agreement or its file; no Check for names and no AI assistance on the path`, C.aiOff && C.aiOff(c) && !L.some(x => AI.test(x)) && !AI.test(C.agreementHTML(c, { signed_by: "A. Tester99", signed_at: "2026-12-27T09:00:00-08:00" })) && !p.includes("names") && !p.includes("reader"), J([L.filter(x => AI.test(x)), p])); }
  const on = mk(() => {}), L = text(on);
  check("O2 AI on: every AI line is in the agreement, with the words of before, and Check for names is on the path", ["Look for names in answers on this computer.", "Install Ollama and qwen2.5vl:7b before Check for names.", "Never send cover pages, answers marked never send, or student names to an AI provider."].every(x => L.includes(x)) && L.some(x => /^Keep a record of use/.test(x)) && ["names", "reader"].every(x => C.pathOf(on).includes(x)), J([L, C.pathOf(on)]));
  check("O3 an exam made before the check-in (none on disk) does not count as AI off", W.aiOff && W.aiOff(null) === false);
  const R = require(path.join(ROOT, "gl_record_of_use.js")), rec = (f, logs = []) => { const c = mk(f), x = R.facts({ checkin: c, logs }); return [x.checkin, R.recordHTML(x)]; }, NOT = "Check for names: not made, because no AI provider is used.";
  const r1 = rec(c => { c.services.ai_grading = false; }), r2 = rec(() => {}), r3 = rec(c => { c.services.ai_grading = false; }, [{ name: "a.jsonl", text: J({ type: "run", step: "suggest", service: "bedrock", model: "us.x", started_at: "2026-12-26T10:00:00Z" }) }]);
  check("O5 the record of use: with AI off, Check for names is not counted among the protections on, and its line says why; with AI on, or after an AI run, as before", r1[1].includes(NOT) && !/Every protection is on/.test(r1[1]) && !r1[0].protections_off.length && !r2[1].includes(NOT) && /None\. Every protection is on\./.test(r2[1]) && !r3[1].includes(NOT), J([r1[0], r2[0], r3[0]]));
  { const ex = mk(x => { x.exam.kind = "exam"; }), sw = mk(x => { x.exam.kind = "exam"; x.privacy.level = "custom"; x.privacy.names_check = false; }), SW = "Answers were not checked for names: Look for names in answers was switched off for this exam.", YET = "Answers are not checked for names yet.", u = W.uncheckedLine || (() => null);
    check("O6 the line for answers not checked: switched off at the check-in or on Check for names, on an exam only; not checked yet, where the check is on; none when every answer was checked", u(sw, { kind: "exam" }, null, false) === SW && u(ex, { kind: "exam" }, { required: false }, false) === SW && u(null, {}, { required: false }, false) === SW && u(sw, { kind: "exam" }, null, true) === "" && u(ex, { kind: "exam" }, { required: true }, false) === YET && u(on, { kind: "lab" }, { required: false }, false) === YET && u(null, { kind: "homework" }, { required: false }, false) === YET && u(ex, { kind: "exam" }, null, true) === "" && u(on, { kind: "lab" }, null, true) === ""); }
  const old = mk(c => { c.services.ai_grading = false; c.persona.chat_assistants = ["Claude", "Gemini"]; }), me = mk(c => { c.services.ai_grading = false; c.persona.chat_assistants = ["me"]; });
  const back = C.load(J(me)); back.services.ai_grading = true; back.grading.ai = { service: "bedrock", region: "us-west-2", model: "us.x" }; back.grading.ai_use = null; C.settle(back);
  check("O4 two chat assistants from an earlier check-in are no answer to the one question; None: I prepared it myself is, and names no chat assistant once AI is on", C.preparedBy && C.preparedBy(old) === "" && C.reds(old, "persona", {}).length === 1 && C.preparedBy(me) === "me" && !C.reds(me, "persona", {}).length && J(C.load(J(me)).persona.chat_assistants) === J(["me"]) && !back.persona.chat_assistants.length, J([back.persona.chat_assistants]));
}
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } }); await ctx.addInitScript(() => { FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on("pageerror", e => errs.push(e.message)); await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(500);
    // an earlier exam, so that Copy the check-in details of is shown and the persona comes with two chat assistants
    await p.evaluate(async () => { const o = await (await navigator.storage.getDirectory()).getDirectoryHandle("exams", { create: true }); await GLW.DB.set("exams-parent", o);
      const c = GLC.blank(); Object.assign(c.exam, { kind: "exam", source: "author", course: "ZZ 999", title: "Old", term: "Fall 2026", folder_name: "zz99_old" }); Object.assign(c.persona, { name: "A. Tester99", institution: "Z", department: "Z", chat_assistants: ["Claude", "Gemini"] });
      const h = await o.getDirectoryHandle("zz99_old", { create: true }), w = await (await h.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(GLC.serialize(c)); await w.close(); });
    const AI = /AI provider|Ollama|\bAI-assisted|answers may the AI|looking for names|names in answers|Check for names|chat assistants you can use|API key|Bedrock/i;
    const run = async (name, ai) => {
      await p.goto(B + "GradeLoop_checkin.html?v=" + Math.random() + "#new"); await p.waitForTimeout(600);
      const words = v => p.evaluate(v => document.getElementById("v-" + v).innerText, v), next = v => p.click(`#v-${v} [data-next]`), out = {};
      await p.selectOption("#e_kind", "exam"); await p.waitForTimeout(150); out.fromExam = await p.textContent("#startFromRow .muted");
      await p.selectOption("#e_kind", "lab"); await p.waitForTimeout(150);
      if (!ai) { await p.evaluate(() => document.getElementById("s_ai_grading").click()); await p.waitForTimeout(150); }
      out.from = await p.evaluate(() => { const r = document.getElementById("startFromRow"); return [r.querySelector("label").textContent, r.querySelector("option").textContent, r.querySelector(".muted") ? r.querySelector(".muted").textContent : ""]; });
      out.path = await p.textContent("#svcPath"); await next("services"); await p.waitForTimeout(500);
      out.persona = await words("persona");
      const prep = await p.$("#p_prep"); out.prep = prep && await prep.isVisible() ? { value: await prep.inputValue(), options: await prep.$$eval("option", x => x.map(e => e.textContent)), held: await p.$eval("#v-persona [data-next]", e => e.getAttribute("aria-disabled") === "true" || e.disabled), why: await p.textContent('#v-persona [data-problems="persona"]') } : null;
      if (out.prep) await p.selectOption("#p_prep", "Gemini");
      if (ai) for (const c of ["Claude", "Gemini"]) await p.evaluate(c => { const e = document.querySelector(`[data-chat="${c}"]`); if (!e.checked) e.click(); }, c);
      await next("persona"); await p.waitForTimeout(200); out.privacy = await words("privacy");
      await p.click('[data-go="protections"]'); await p.waitForTimeout(100); out.protections = await words("protections"); await p.click("#v-protections [data-go]"); await next("privacy"); await p.waitForTimeout(200);
      await p.evaluate(async () => { ui.prepared = await (await navigator.storage.getDirectory()).getDirectoryHandle("prep99", { create: true }); fill(); });      // chosen first (item 8; check_folder_first.js)
      out.exam = await words("exam");
      await p.fill("#e_course", "ZZ 999"); await p.fill("#e_term", "Winter 2027"); await p.fill("#e_title", name); await p.selectOption("#e_solved", "me"); await p.selectOption("#e_drafted", "me"); await p.click("#bCreate"); await p.waitForTimeout(900);
      await next("exam"); await p.waitForTimeout(300); out.grading = await words("grading"); await next("grading"); await p.waitForTimeout(400);
      out.agreement = await p.evaluate(() => [...document.querySelectorAll("#agWill li, #agYou li, #agBadge, #beforeSign")].filter(e => e.offsetParent).map(e => e.innerText).join("\n"));
      out.buttons = await p.$$eval("#v-agreement li button", x => x.map(e => e.textContent.replace(" ›", "")));
      await p.evaluate(() => document.getElementById("agree").click()); await p.click("#bSign"); await p.waitForTimeout(1500);
      if (process.env.GL_SHOTS) await p.screenshot({ path: `${process.env.GL_SHOTS}/${ai ? "ai_on" : "ai_off"}_board.png`, fullPage: true });
      out.board = await p.evaluate(async () => { const s = await GLW.examStatus(dir); return { path: s.path, items: s.items.map(x => x.id), next: s.next && s.next.id, loop: document.getElementById("boardPath").textContent, panel: (document.getElementById("glwPanel") || {}).textContent || "" }; });
      out.disk = await p.evaluate(async () => { const c = JSON.parse(await (await (await dir.getFileHandle("checkin.json")).getFile()).text()); return { chats: c.persona.chat_assistants, keys: Object.keys(c).sort().join(), privacy: c.privacy }; });
      return out; };
    const off = await run("Lab Off", false), on = await run("Lab On", true);
    const S1 = "if you turn on AI assistance, answers with no names go to the AI provider you choose";      // the ruled words of Before you sign say it with AI on or off (30 December 2026)
    for (const v of ["persona", "privacy", "protections", "exam", "grading", "agreement"]) { off[v] = v === "agreement" ? off[v].replace(S1, "") : off[v]; check(`P1 a lab with AI off, ${v}: nothing about AI, Ollama or the check for names`, !AI.test(off[v]), (off[v].match(new RegExp(".*(" + AI.source + ").*", "i")) || [])[0]); }
    check("P1b Before you sign, with AI off, reads whole without them", /receives nothing; \. What GradeLoop does/.test(off.agreement) && /with the system and your browser kept up to date\./.test(off.agreement), off.agreement.slice(-700));
    check("P2 About you asks which chat assistant prepared the folder: six choices, none chosen for the person, Next says why it waits", off.prep && off.prep.value === "" && J(off.prep.options) === J(["Choose", "Claude", "ChatGPT", "Gemini", "Microsoft Copilot", "Other", "None: I prepared it myself"]) && off.prep.held && /Which chat assistant prepared the folder\?/.test(off.prep.why), J(off.prep));
    check("P3 the answer is kept in persona.chat_assistants, one name; the file has no new field", J(off.disk.chats) === J(["Gemini"]) && off.disk.keys === on.disk.keys && off.disk.privacy.level === "maximum", J(off.disk));
    check("P4 Student privacy shows what applies: the check of the questions, the one copy of the class list, the files kept", /Check the questions: always on/.test(off.privacy) && /One copy of the class list/.test(off.privacy) && /Keep the files students handed in/.test(off.privacy) && !/Level|Maximum|protections on/.test(off.privacy), off.privacy);
    check("P4b What the protections do, for a prepared folder: the questions are checked at Bring in, by rules, with nothing extra needed", [off, on].every(x => /At Bring in, every question is checked for a request for personal information, by fixed rules\.\s*Needs: nothing extra/.test(x.protections) && !/sign off on each flag/.test(x.protections)), off.protections);
    check("P5 Check for names is not on the path, in the loop, or in Where am I?", !/Check for names|AI assistance/.test(off.path) && !off.board.path.includes("names") && !off.board.items.includes("names") && !/Check for names|AI assistance|AI provider/.test(off.board.panel + off.board.loop) && /Check for names/.test(on.board.loop), J(off.board));
    check("P6 the same lab with AI on: the questions and lines of before, and Check for names on the path", !on.prep && /Chat assistants you can use/i.test(on.persona) && /Level/.test(on.privacy) && /Look for names in answers: always on/.test(on.privacy) && /Which answers may the AI see\?/.test(on.grading) && /AI provider/.test(on.grading) && /Install Ollama and qwen2\.5vl:7b before Check for names\./.test(on.agreement) && /Maximum student privacy/.test(on.agreement) && /if you turn on AI assistance, answers with no names go to the AI provider you choose/.test(on.agreement) && on.board.path.includes("names"), J([on.persona, on.privacy, on.agreement]));
    check("R2 Copy the check-in details of: None: a new check-in, and the line under it, for a homework or lab and for an exam", J(on.from) === J(["Copy the check-in details of", "None: a new check-in", "The questions come from your prepared folder; Bring in copies them."]) && on.fromExam === "Your questions, solutions and rubric come in later, at Bring in.", J([on.from, on.fromExam]));
    check("R8 the agreement's buttons name what they open", J([...new Set(on.buttons)].sort()) === J(["Grading", "Privacy", "What GradeLoop does", "Who returns grades", "Your assignment"]), J(on.buttons));
    // None can be taken back on the page where it was answered; on the next visit it is not asked
    const r = await p.evaluate(async () => { const w = t => new Promise(r => setTimeout(r, t)), $ = i => document.getElementById(i), seen = () => !!$("g_scope").offsetParent, pick = v => { $("g_scope").value = v; $("g_scope").dispatchEvent(new Event("change", { bubbles: true })); };
      go("grading"); await w(100); const o = [seen()]; pick("none"); await w(100); o.push(seen(), GLC.aiOff(C)); pick("all"); await w(100); o.push(seen(), GLC.aiOff(C)); pick("none"); await w(100); go("exam"); go("grading"); await w(100); o.push(seen()); return o; });
    check("P7 None, chosen on Grading, can be taken back there; on the next visit the question is not asked", J(r) === J([true, true, true, true, false, false]), J(r));
    // opened all the same, by its address: Check for names says it is not in the agreement, and nothing on it acts
    await p.goto(B + "GradeLoop_names.html?noauto=1"); await p.waitForTimeout(700); await p.evaluate(async () => { const o = await (await navigator.storage.getDirectory()).getDirectoryHandle("exams"); await GLW.DB.set("exam-folder", await o.getDirectoryHandle("ZZ999_LabOff_WQ2027")); }); await p.goto(B + "GradeLoop_names.html?noauto=1&v=2"); await p.waitForTimeout(1200);
    const off1 = await p.evaluate(() => [(document.getElementById("offLine") || {}).textContent, document.getElementById("gate").closest("[data-offinert]") !== null]);
    check("P9 Check for names, opened all the same, says it is not part of the agreement, and nothing on it acts", /^Check for names is not part of this assignment's agreement\./.test(off1[0] || "") && off1[1], J(off1));
    check("P8 no error on the page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e.message); }
  await b.close(); srv.close(); console.log(ok === n ? `PASS: ${n} checks` : `FAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
