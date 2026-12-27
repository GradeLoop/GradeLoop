// G28 (27 December 2026): André Knoesen's walk of the check-in and Bring in, findings N17 to N19, N21 to N23 and N25 to N28. Invented work only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), GLI = require("../gl_intake.js"), { signOff } = require("./question_reply.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8841, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
const H = ["(a) (5 points)", "(b) (10 points) [typed, at least 50 words]", "(c) (10 points) [typed and image, up to 2]", "(d) (5 points) [image]"], bare = H.map(h => h.replace(/ \[.*/, ""));
const FILES = {
  "hw1_questions.md": `# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n## Problem 1: A stage\n\nA stage is biased at $I_C = 1$ mA.\n\n${H.map((h, i) => `### ${h}\n\nThe words of part ${i + 1}.\n\n`).join("")}END OF FILE\n`,
  "hw1_solutions.md": `## Problem 1\n\n${bare.map(h => `### ${h}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("")}END OF FILE\n`,
  "hw1_rubric.md": `Kind: A\n\n## Problem 1\n\n${bare.map(h => `### ${h}\n\nFinal answer: yes\n\n- (${h.match(/\((\d+) p/)[1]} pt) the right answer\n\n`).join("")}END OF FILE\n` };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    const make = kind => p.evaluate(async ([FILES, kind]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle("hw99_" + kind, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = kind; c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true;
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hw99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, kind]);
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const bring = async kind => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind); await p.evaluate(k => window.__pick.push("hw99_" + k, "hw99_prepared"), kind);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await gateDone(); };
    const codes = () => p.evaluate(() => [...document.querySelectorAll("#gateList li[data-kind=stop]")].map(li => li.dataset.code).join());
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => { const v = f => { const e = t.querySelector(`[data-f="${f}"]`); return e ? (e.type === "checkbox" ? e.checked : e.value) : null; }; return [t.dataset.name, v("arrives"), v("min_words"), v("max_images"), v("ai"), !!t.querySelector("[data-defaulted-type]"), v("space_cm"), v("form")]; }));

    const SHOT = process.env.GL_SHOTS, shot = async n => { if (SHOT) await p.screenshot({ path: `${SHOT}/${n}.png`, fullPage: true }); };
    const seen = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); }, s);
    // what the page shows: the text a person can see, the panel left out
    const words = () => p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), o = []; while (w.nextNode()) { const e = w.currentNode.parentElement; if (e.closest("#glwPanel, #glwBtn, script, style") || !e.checkVisibility()) continue; const t = w.currentNode.data.trim(); if (t) o.push(t); } return o; });
    const EXAM = /\b[Ee]xams?\b|[Bb]ooklet|\b[Pp]rint|\b[Ss]can|\bTypeset\b/, OK = /^(An exam|Keep full scans safe for grade challenges)$/,     // the second: the name of a protection, its words for an assignment asked of the coordinator (27 December 2026)
      examWords = async () => (await words()).filter(t => EXAM.test(t.replace(/exams and assignments/g, "")) && !OK.test(t));
    const reds = () => p.evaluate(() => [...document.querySelectorAll("button.need:not(.notnow)")].filter(b => b.getClientRects().length && !b.closest("#glwPanel")).map(b => b.textContent.trim()));
    const next = v => p.evaluate(v => { const b = document.querySelector(`#v-${v} [data-next]`), w = b.nextElementSibling, x = document.querySelector(`#v-${v} .whybox`); return { grey: b.getAttribute("aria-disabled") === "true", why: w && w.getClientRects().length ? w.textContent : "", box: x ? x.textContent : "" }; }, v);

    // ---- the check-in
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(600);
    await p.evaluate(() => { exams = [{ name: "hw99_before", title: "Homework 0", term: "Winter 2027", h: null }]; startNew(); }); await p.waitForTimeout(150); await shot("a_services_first");
    const s0 = { kind: await seen("#e_kind"), ticks: await seen("#ticks"), from: await seen("#startFrom"), head: await p.textContent("#svcHead"), n: await next("services"), exam: await examWords() };
    check("N18 a new check-in asks what it is first: no service, no earlier answers and no exam word before that; Next is grey and says why, beside it and in the box", s0.kind && !s0.ticks && !s0.from && s0.head === "What is it?" && s0.n.grey && s0.n.why === "Still to do: What is it?" && s0.n.box === s0.n.why && !s0.exam.length, J(s0));
    for (const kind of ["homework", "lab"]) {
      await p.evaluate(() => startNew()); await p.selectOption("#e_kind", kind); await p.waitForTimeout(150); if (kind === "homework") await shot("b_services_homework");
      const s1 = { ticks: await p.$$eval("#ticks [data-tick]", x => x.map(e => e.dataset.tick)), from: await p.evaluate(() => [document.getElementById("startFrom").value, document.querySelector("#startFrom option:checked").textContent]), head: await p.textContent("#svcHead"), n: await next("services"), path: await p.$$eval("#svcPath span", x => x.map(e => e.textContent)), print: await p.evaluate(() => C.services.print), exam: await examWords(), reds: await reds() };
      check(`N18 ${kind}: the services that fit it, in its own words; nothing of paper, printing or scanning`, J(s1.ticks) === J(["ai_help", "scan_in", "grade", "return"]) && s1.head === "How can GradeLoop help with your assignment?" && !s1.print && !s1.exam.length && s1.path.includes("Publish") && s1.path.includes("Take in student files"), J(s1));
      check(`N17 ${kind}: Start from the answers of starts empty, Start fresh; and the one red button is Next`, J(s1.from) === J(["", "Start fresh"]) && !s1.n.grey && !s1.n.why && !s1.n.box && J(s1.reds) === J(["Next"]), J(s1));
      await p.evaluate(() => go("persona")); await p.fill("#p_name", "A. Tester99"); await p.evaluate(() => { const e = document.getElementById("ch0"); if (!e.checked) e.click(); }); await p.waitForTimeout(100); if (kind === "homework") await shot("c_about_you");
      const a1 = await next("persona"), x1 = await examWords(), at = await p.evaluate(() => !!document.querySelector("#chatSwitches > .whybox")); await p.evaluate(() => document.getElementById("ch2").click()); await p.waitForTimeout(100); const a2 = await next("persona"), r2 = await reds();
      check(`N19 ${kind}: one chat assistant ticked: Next is grey with the ruled line beside it, and the same line in the box; with a second one it is red and the lines are gone`, a1.grey && a1.why === "Tick a second chat assistant to go on: one solves, one checks." && a1.box === a1.why && at && !a2.grey && !a2.why && !a2.box && J(r2) === J(["Next"]), J([a1, at, a2, r2]));
      await p.evaluate(() => go("privacy")); await p.waitForTimeout(80); const xp = await examWords();
      await p.evaluate(() => go("exam")); await p.waitForTimeout(100); const parts = async () => { const o = []; for (const i of ["bFile", "e_figs", "page2", "e_n"]) if (await seen("#" + i)) o.push(i); return o; }, e0 = { parts: await parts(), n: await next("exam"), exam: await examWords() };
      await p.selectOption("#e_source", "prepared_folder"); await p.waitForTimeout(100); if (kind === "homework") await shot("d_your_assignment"); const e1 = { parts: await parts(), exam: await examWords(), n: await next("exam") };
      check(`N21 ${kind}: Your assignment shows no exam file, figures, booklet page or printing, before and after the way in is chosen; Next says what is still to do`, !e0.parts.length && !e1.parts.length && /^Still to do: How does your /.test(e0.n.why) && e1.n.why === "Say who solved the solutions and who drafted the rubric. Both are needed.", J([e0, e1]));
      await p.evaluate(() => go("grading")); await p.waitForTimeout(80); const xg = await examWords(), left = [...x1, ...xp, ...e0.exam, ...e1.exam, ...xg]; check(`N18 ${kind}: no exam word is left on About you, Student privacy, Your assignment and Grading`, !left.length, J([...new Set(left)]));
    }
    await p.evaluate(() => startNew()); await p.selectOption("#e_kind", "exam"); await p.waitForTimeout(100); const ex = { ticks: await p.$$eval("#ticks [data-tick]", x => x.map(e => e.dataset.tick)), head: await p.textContent("#svcHead") }; await p.evaluate(() => go("exam")); const y0 = await seen("#bFile"); await p.selectOption("#e_source", "author"); await p.waitForTimeout(80);
    check("N18 an exam has all its services, and its own parts once it is chosen", J(ex) === J({ ticks: ["format", "print", "ai_help", "scan_in", "grade", "return"], head: "How can GradeLoop help with your exam?" }) && !y0 && await seen("#bFile") && await seen("#page2") && await seen("#e_n"), J([ex, y0]));
    const sf = await p.evaluate(() => { const prev = GLC.blank(); prev.exam.kind = "exam"; prev.exam.source = "author"; const t = GLC.serialize(GLC.settle(prev)), hw = GLC.startFrom(t, null, { folder: "x", sha256: "0", kind: "homework" }), same = GLC.startFrom(t, null, { folder: "x", sha256: "0", kind: "exam" }); return [hw.exam.kind, hw.exam.source, GLW.isOnline(hw), same.exam.kind, same.exam.source]; });
    check("N17 a homework started from an exam's answers stays a homework, and is asked how it comes in", J(sf) === J(["homework", "", true, "exam", "author"]), J(sf));

    // ---- Bring in
    const sign = kind => p.evaluate(async kind => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99_" + kind), c = GLC.load(await (await (await h.getFileHandle("checkin.json")).getFile()).text()), sig = { signed_by: "A. Tester99", signed_at: "2026-12-22T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      for (const [n, t] of [["agreement.html", html], ["checkin.json", JSON.stringify(c, null, 2)]]) { const w = await (await h.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } }, kind);
    for (const kind of ["homework", "exam"]) {
      const hw = kind === "homework";
      await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind); await sign(kind); await p.evaluate(k => window.__pick.push("hw99_" + k, "hw99_prepared"), kind); await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.waitForTimeout(400); await shot("e_bring_" + kind);
      const f0 = { reds: await reds(), zip: await p.evaluate(() => document.querySelector("#sFolder [data-zip-pick]").className), text: await p.textContent("#sFolder .lead"), exam: await examWords(), pill: await p.evaluate(() => { const c = getComputedStyle(document.querySelector("#taskStrip .now")); return [c.backgroundColor, c.borderTopWidth, c.paddingLeft]; }), loop: await p.evaluate(() => { const g = document.querySelector("#glStepBar .mine .t"); return g && g.textContent; }), title: await p.title(), h1: await p.textContent("h1.word") };
      check(`N22 ${kind}: Choose your prepared folder is the one red button, the zip a quiet link`, J(f0.reds) === J(["Choose your prepared folder"]) && f0.zip === "linkish" && f0.text.includes(hw ? "holds your assignment, solutions" : "holds your exam, solutions") && (!hw || !f0.exam.length), J(f0));
      check(`N28 ${kind}: the stages do not look like buttons: no fill, no border, no padding`, J(f0.pill) === J(["rgba(0, 0, 0, 0)", "0px", "0px"]), J(f0.pill));
      if (!hw) continue;
      const clash = () => p.evaluate(() => { const T = [...document.querySelectorAll("#glStepBar svg text, #boardPath svg text")].filter(t => t.checkVisibility()), R = T.map(t => [t.textContent, t.getBoundingClientRect()]), hit = [], svg = T[0].ownerSVGElement;
        for (const [i, [a, x]] of R.entries()) for (const [b, y] of R.slice(i + 1)) if (x.right > y.left + 1 && x.left < y.right - 1 && x.bottom > y.top + 5 && x.top < y.bottom - 5) hit.push(a + " / " + b);
        for (const q of svg.querySelectorAll("path.seg")) { const m = q.getScreenCTM(), n = q.getTotalLength(), r = 7 * m.a; for (let k = 0; k <= 300; k++) { const c = q.getPointAtLength(n * k / 300), x = c.x * m.a + m.e, y = c.y * m.d + m.f; for (const [w, b] of R) if (w.length > 1 && x + r > b.left && x - r < b.right && y + r > b.top + 2 && y - r < b.bottom - 2 && !hit.includes(w)) hit.push(w); } } return hit; });
      const c0 = await clash(); check("N23 the longer name is clear of the loop's track and of the other names", !c0.length, J(c0));
      check("N23 on Bring in the loop, the title and the heading give one name", f0.loop === "Bring in your assignment" && /bring in your assignment/i.test(f0.title) && /Bring in your assignment/.test(f0.h1), J([f0.loop, f0.title, f0.h1]));
      await p.click("#folderPick"); await gateDone(); await p.waitForTimeout(200); await shot("f_gate_passes");
      const vis = async () => { const o = []; for (const i of ["gateContinue", "gateAgain", "gateOther", "gateCopy", "rolesBody"]) if (await seen("#" + i)) o.push(i); return o; }, g1 = { codes: await codes(), v: await vis(), reds: await reds(), line: await p.textContent("#rolesLine"), other: await p.evaluate(() => document.getElementById("gateOther").className), exam: await examWords() };
      check("N25, N26 the folder passes: only Continue, red, with Choose a different folder as a small link; the table is folded, its reading in one line", g1.codes === "" && J(g1.v) === J(["gateContinue", "gateOther"]) && J(g1.reds) === J(["Continue"]) && g1.line.split("; ").sort().join("; ") === "hw1_questions.md: The assignment; hw1_rubric.md: The rubric; hw1_solutions.md: The solutions" && g1.other === "linkish" && !g1.exam.length, J(g1));
      await p.goto(B + "GradeLoop_intake.html?noauto=1&again=1"); await p.waitForTimeout(600); await p.evaluate(() => window.__pick.push("hw99_homework")); await p.click("[data-choose]"); await gateDone(); await p.waitForTimeout(200);
      check("N27 opened again, the folder can still be changed", J(await vis()) === J(["gateContinue", "gateOther"]), J(await vis()));
      await p.evaluate(async F => { const o = await navigator.storage.getDirectory(), d = await o.getDirectoryHandle("hw99_other", { create: true }); for (const [k, v] of Object.entries(F)) { if (/rubric/.test(k)) continue; const w = await (await d.getFileHandle(k, { create: true })).createWritable(); await w.write(v); await w.close(); } window.__pick.push("hw99_other"); }, FILES);
      await p.click("#gateOther"); await until(() => document.querySelectorAll("#gateList li[data-kind=stop]").length > 0); await gateDone(); await p.waitForTimeout(200); await shot("g_gate_stops"); const g2 = { v: await vis(), reds: await reds(), exam: await examWords() };
      check("N25 when something stops the folder: Check the folder again is the red one, with the list to copy, the link, and the table open", J(g2.v) === J(["gateAgain", "gateOther", "gateCopy", "rolesBody"]) && J(g2.reds) === J(["Check the folder again"]) && !g2.exam.length, J(g2));
      await p.evaluate(() => window.__pick.push("hw99_prepared")); await p.click("#gateOther"); await until(() => !document.querySelector("#gateContinue").classList.contains("hide")); await gateDone(); await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)')); await p.waitForTimeout(200); await shot("h_units");
      const u = { other: await seen("#gateOther"), say: await p.textContent("#otherFolder"), exam: await examWords() }; check("N27 after Continue no other folder can be chosen, and the page says what one means", !u.other && u.say === "A different folder means a new assignment." && !u.exam.length, J(u));
      // N23 on the board: before it is brought in and approved, and after
      await p.goto(B + "GradeLoop_checkin.html?noauto=1&b=1"); await p.waitForTimeout(500);
      const b1 = await p.evaluate(async () => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99_homework"), S = await GLW.examStatus(h), b = GLC.board(await GLW.checkin(h), { ...S, items: S.items.filter(i => i.id !== "checkin") }); return [b.hereName, b.continueName]; });
      await p.evaluate(async () => openExam({ h: await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99_homework"), name: "hw99_homework" })); await p.waitForTimeout(500); await shot("i_board"); const c1 = await clash(), bw = await examWords(), here = await p.textContent("#boardHere"); await p.evaluate(() => go("agreement")); await p.waitForTimeout(300); await shot("j_agreement"); const aw = await examWords();
      check("N18, N23 the board and the agreement of a homework have no exam word; the board says Bring in your assignment", !bw.length && !aw.length && here === "You are here: Bring in your assignment" && !c1.length, J([here, bw, aw, c1]));
      const b2 = await p.evaluate(() => { const it = d => ({ work: true, route: "prepared_folder", path: ["checkin", "author"], items: [{ id: "intake", done: d }, { id: "print", done: false }] }), n = d => [GLW.stepOf(it(d), "author").name, GLW.workText(GLW.stepTarget(it(d), "author").name), (GLW.loopSVG({ mode: "board", S: it(d) }).match(/id="lp-author"[^>]*data-t="([^"]*)"/) || [])[1]]; return [n(false), n(true)]; });
      check("N23 the board, its Continue and the loop give the step one name: Bring in your assignment, then Publish; never Typeset", b1[0] === "Bring in your assignment" && J(b2) === J([["Bring in your assignment", "Bring in your assignment", "Bring in your assignment"], ["Publish", "Publish", "Publish"]]), J([b1, b2]));
    }
    // N19: a button that starts disabled in the page's own text says nothing
    const pages = fs.readdirSync(ROOT).filter(f => /^GradeLoop_.*\.html$/.test(f)), silent = pages.flatMap(f => [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/<button[^>]*\sdisabled[^>]*>([^<]*)/g)].map(m => f + ": " + m[1]));
    check("N19 no page has a button that starts disabled without a reason", !silent.length, silent.join("; "));
    check("no page errors", !errs.length, errs.join(" | "));
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
