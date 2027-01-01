// Check the step pages: every required action red until done, then green; grey with a reason before it is possible;
// every field prefilled from the check-in where the table says, and asked otherwise (work order of 16 December 2026,
// 22:00, phase 2b, and its addendum 1 of 21:55).
//
//   cd <the GradeLoop folder>
//   node tests/check_step_pages.js
//
// Needs Node 18 or later; nothing else. The table is gl_steps.js (GLS.INVENTORY); docs/STEP_PAGES_INVENTORY.md is made
// from it. The rules are tested from gl_steps.js and gl_workspace.js; the pages are checked from their source; this test
// runs no browser. Invented data only. It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const GLS = require(path.join(ROOT, "gl_steps.js"));
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail: String(detail).slice(0, 300) });
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const pending = [];

// ------------------------------------------------------------------ 1 the inventory
{
  const I = GLS.INVENTORY, md = read("docs/STEP_PAGES_INVENTORY.md");
  check("I1 docs/STEP_PAGES_INVENTORY.md is the table in gl_steps.js, as tools/make_step_inventory.js writes it", md === GLS.inventoryMarkdown() + "\n");
  const keys = I.map(r => r.page + " " + r.id), dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  check("I2 each page lists each element once", !dup.length, dup.join(", "));
  const bad = I.filter(r => !(r.from || r.asked) || (r.from && r.asked));
  check("I3 every element says where its value comes from (a checkin.json field) or why it is asked on the page, not both", !bad.length, bad.map(r => r.id).join(", "));
  const noDone = I.filter(r => r.red && !r.done), noWhy = I.filter(r => r.kind === "action" && r.ready.length && !String(r.why).trim());
  check("I4 every red element has its done state; every action that can be grey says what comes first", !noDone.length && !noWhy.length, [...noDone, ...noWhy].map(r => r.id).join(", "));
  check("I5 every step page is in the table", Object.keys(GLS.PAGES).every(p => I.some(r => r.page === p)) && Object.values(GLS.PAGES).every(f => fs.existsSync(path.join(ROOT, f))));
}

// ------------------------------------------------------------------ 2 the red/green helper: gl_style.css and GLW.need
const ALL_PAGES = ["GradeLoop_checkin.html", ...Object.values(GLS.PAGES)];
const ownStyles = html => [...html.matchAll(/<script\b[\s\S]*?<\/script>|<style>([\s\S]*?)<\/style>/g)].filter(m => m[0].startsWith("<style")).map(m => m[1].replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
{
  const css = read("gl_style.css");
  check("H1 gl_style.css holds red, green and grey: .need, .isdone, button.need, button.isdone, a grey button ([aria-disabled]) and its one line (.whyline)",
    ['.need {', '.isdone {', 'button.need {', 'button.isdone {', 'button[aria-disabled="true"] {', '.whyline {', '.fromci {'].every(x => css.includes(x)));
  const own = ALL_PAGES.filter(f => /\.(need|isdone)\b/.test(ownStyles(read(f))));
  check("H2 no page defines its own .need or .isdone (the check-in's moved to gl_style.css)", !own.length, own.join(", "));
  // GLW.need, on stand-in elements (the browser's classList, closest, dataset and attributes)
  const GLW = require(path.join(ROOT, "gl_workspace.js"));
  const el = (tag, type) => { const c = new Set(), a = {}; const e = { tagName: tag, type, dataset: {}, disabled: false, nextElementSibling: null,
    classList: { toggle: (k, on) => on ? c.add(k) : c.delete(k), contains: k => c.has(k) }, has: k => c.has(k),
    setAttribute: (k, v) => { a[k] = v; }, getAttribute: k => a[k] ?? null, removeAttribute: k => { delete a[k]; }, closest: () => null }; return e; };
  const b = el("BUTTON"); b.disabled = true; GLW.need(b, "grey", "First type your name above.");
  const grey = b.getAttribute("aria-disabled") === "true" && b.dataset.why === "First type your name above." && !b.disabled && !b.has("need") && !b.has("isdone");
  GLW.need(b, "need"); const red = b.has("need") && !b.has("isdone") && b.getAttribute("aria-disabled") === null && !b.dataset.why && !b.disabled;
  GLW.need(b, "isdone"); const green = b.has("isdone") && !b.has("need");
  const r = el("BUTTON"); r.disabled = true; GLW.need(r, "isdone"); const keeps = r.disabled && r.has("isdone");
  const lab = el("LABEL"), tick = el("INPUT", "checkbox"); tick.closest = () => lab; GLW.need(tick, "need"); const onLabel = lab.has("need") && !tick.has("need");
  check("H3 GLW.need: grey keeps the button pressable and holds its reason; red and green set .need and .isdone; a green button may stay disabled (Registered); a tick is colored on its label",
    grey && red && green && keeps && onLabel, JSON.stringify({ grey, red, green, keeps, onLabel }));
  const ws = read("gl_workspace.js");
  check("H4 a grey button, pressed, says why in one line, brings the first red field into view (E94) and does nothing else (one listener, before the page's own)",
    /document\.addEventListener\("click", e => \{\s*const b = e\.target && e\.target\.closest \? e\.target\.closest\('\[aria-disabled="true"\]'\) : null; if \(!b\) return;\s*e\.preventDefault\(\); e\.stopImmediatePropagation\(\); asked = b; whyShow\(b\);\s*(?:\/\/[^\n]*\n\s*)+const red = pageRed\([^\n]*\n[^\n]*missingSay\(first\);[^\n]*\n\s*\}, true\);/.test(ws));
  check("H5 the check-in colors its fields and buttons with GLW.need", /GLW\.need\(el, k === "red" \? "need" : k === "green" \? "isdone" : ""\)/.test(read("GradeLoop_checkin.html")));
}

// ------------------------------------------------------------------ 3 every required action red until done, then green
// Elements the check-in's answers bring (item 4) are checked there.
const LATER = new Set();
{
  const src = {}; for (const [pg, f] of Object.entries(GLS.PAGES)) src[pg] = read(f);
  const tf = read("gl_transform.js");
  const order = ["gl_workspace.js", "gl_record_of_use.js", "gl_checkin.js", "gl_steps.js"];
  const loads = Object.entries(GLS.PAGES).filter(([, f]) => { const h = read(f), at = order.map(x => h.indexOf(`<script src="${x}"></script>`)); return !(at.every(x => x > 0) && at.every((x, i) => !i || x > at[i - 1])); });
  check("R1 every step page loads gl_workspace.js, gl_record_of_use.js, gl_checkin.js and gl_steps.js, in that order", !loads.length, loads.map(([p]) => p).join(", "));
  const unpainted = Object.keys(GLS.PAGES).filter(pg => !new RegExp(`GLS\\.(paint|paintRow)\\("${pg}"`).test(src[pg]));
  check("R2 every step page colors its required actions through GLS.paint (and GLW.need)", !unpainted.length, unpainted.join(", "));
  // the walk: each red element of each page, before, possible, done
  const bad = [];
  // G2: a row with a part is plain until started, orange while started, green when finished; never red
  for (const r of GLS.INVENTORY.filter(x => x.part)) { const s = f => GLS.state(r.page, r.id, f).state; if (s({}) !== "" || s({ [r.part]: true }) !== "part" || s({ [r.part]: true, [r.done]: true }) !== "isdone") bad.push(`${r.page} ${r.id}`); }
  for (const r of GLS.INVENTORY.filter(x => x.red && !x.part)) {
    const none = GLS.state(r.page, r.id, {}), ready = Object.fromEntries([...r.ready, ...(r.plainUnless ? [r.plainUnless] : [])].map(f => [f, true])), possible = GLS.state(r.page, r.id, ready), done = GLS.state(r.page, r.id, { ...ready, [r.done]: true });
    const okBefore = r.kind === "action" && r.ready.length ? none.state === "grey" && none.why === ((r.whys && r.whys[r.ready[0]]) || r.why) : none.state === "need";
    if (!okBefore || possible.state !== "need" || done.state !== "isdone") bad.push(`${r.page} ${r.id}`);
    for (const f of r.ready) { const part = GLS.state(r.page, r.id, { ...ready, [f]: false }); if (part.state !== "grey") bad.push(`${r.page} ${r.id} without ${f}`); }
  }
  check("R3 the walk: every required action is grey with its reason until possible, red when possible, green when done; every red field red until done, then green", !bad.length, bad.join(", "));
  // every element is on its page, and the page states each fact its color depends on
  const missing = [], facts = [];
  for (const r of GLS.INVENTORY.filter(x => !LATER.has(x.page + " " + x.id))) {
    const inTf = ["lmsGo", "transformer"].includes(r.id), h = inTf ? tf : src[r.page];
    const there = r.row || inTf ? h.includes(`data-req="${r.id}"`) : r.id === "stepNext" ? /GLW\.continue(Bar|After)\(/.test(h) : new RegExp(`id="${r.id}"|name="${r.id}"`).test(h);
    if (!there) missing.push(`${r.page} ${r.id}`);
    if (r.kind === "action" && r.id !== "lmsGo" && r.id !== "stepNext") for (const f of [...r.ready, r.done]) if (!new RegExp(`\\b${f}\\b`).test(h)) facts.push(`${r.page} ${r.id}: ${f}`);
  }
  check("R4 every element in the table is on its page", !missing.length, missing.join(", "));
  check("R5 every page states the facts its actions are colored from", !facts.length, facts.join("; "));
  // no button does nothing silently: no step page disables a button; a grey button says why (GLW.need)
  const allowed = ['document.querySelectorAll("button").forEach(b => { b.disabled = true; })', '$("gate").disabled = true', '$("gate").disabled = false', "c.disabled = true", "c.disabled = false", 'else $(".glt-go").disabled = st === "grey"'];
  const silent = [];
  for (const [pg, f] of [...Object.entries(GLS.PAGES), ["tf", "gl_transform.js"]]) {
    let h = read(f); for (const a of allowed) h = h.split(a).join("");
    for (const m of h.matchAll(/[\w$")\]]+\.disabled = [^;]*/g)) silent.push(`${f}: ${m[0].slice(0, 60)}`);
    for (const m of h.matchAll(/<button[^>]*\sdisabled[\s>=][^>]*>?/g)) silent.push(`${f}: ${m[0].slice(0, 60)}`);
  }
  check("R6 no step page disables a button (a button that cannot be pressed yet is grey and says why when pressed); the only exceptions: every button when GradeLoop cannot load its files, the name check's switch while it runs, and a grader's view switches the instructor turned off",
    !silent.length, silent.join("; "));
  // F3 of 18:26: Check for names ends with GLW.continueAfter (the step after it on the path), the others with GLW.continueBar
  check("R7 every finished step ends with Continue: <next step> and Your board (GLW.continueBar, or GLW.continueAfter on Check for names), not Back to Home",
    ["print", "scan", "match", "names", "reader", "grade", "ret"].every(pg => (pg === "names" ? /GLW\.continueAfter\(/ : /GLW\.continueBar\(/).test(src[pg])) && Object.values(src).every(h => !/Back to Home/.test(h)),
    Object.entries(src).filter(([pg, h]) => !(pg === "names" ? /GLW\.continueAfter\(/ : /GLW\.continueBar\(/).test(h) || /Back to Home/.test(h)).map(([pg]) => pg).join(", "));
}

// ------------------------------------------------------------------ 4 the fields filled from the check-in
{
  const C = require(path.join(ROOT, "gl_checkin.js"));
  const c0 = C.blank();
  Object.assign(c0.persona, { name: "A. Instructor", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas" });
  Object.assign(c0.exam, { file: "author/ENG6_Final.pdf", figures: true, course: "ENG 6", term: "Winter 2027", title: "Final Examination", folder_name: "ENG6_Final_WQ2027" });
  Object.assign(c0.exam.printing, { students: 60, extra_copies: 2 });
  c0.exam.page2 = { signed_statement: true, scratch_page: false };
  c0.privacy.level = "custom"; c0.privacy.names_check = false; c0.privacy.check_questions = false;
  Object.assign(c0.grading, { grade_in: "gradeloop", ai: { service: "bedrock", region: "us-east-2", model: "us.anthropic.claude-opus-4-8" }, graders: { count: 3, instructor_grades: true },
    graders_see: "reading", scoring: "subtract", solutions_by: "Claude", rubric_items_by: "Gemini" });
  const c = C.load(C.serialize(C.fillDefaults(C.settle(c0))));
  const P = pg => GLS.prefill(pg, c), pr = P("print"), sc = P("scan"), nm = P("names"), rd = P("reader"), gr = P("grade"), rt = P("ret");
  const want = {
    print: { s0Add: "ENG6_Final.pdf", exam_figures: true, a_by: "A. Instructor", q_by: "A. Instructor", f_by: "A. Instructor", f_title: "Final Examination", f_course: "ENG 6",
      f_term: "WQ 2027", f_code: "ENG6FN", f_n: 62, f_statement: true, f_scratch: false, check_questions: false },
    scan: { grade_in: "gradeloop", booklets: 62 }, names: { gate: false },
    reader: { prov: "bedrock", region: "us-east-2", model: "us.anthropic.claude-opus-4-8", ai_grading: true },
    grade: { grader: "A. Instructor", rBy: "A. Instructor", aiOn: true, sWho: "Claude", exWho1: "Claude", dWho: "Gemini", exWho2: "Gemini", rMode: "subtract" },
    ret: { transformer: "canvas.py", keep_scans: true } };
  const got = { print: pr, scan: sc, names: nm, reader: rd, grade: gr, ret: rt }, diffs = [];
  for (const [pg, w] of Object.entries(want)) for (const [k, v] of Object.entries(w)) if (JSON.stringify(got[pg][k]) !== JSON.stringify(v)) diffs.push(`${pg} ${k}: ${JSON.stringify(got[pg][k])}, not ${JSON.stringify(v)}`);
  check("P1 each field of the work order's table holds the check-in's value (Print, Scan in, Check for names, AI assistance, Grade, Return)", !diffs.length, diffs.join("; "));
  const holes = GLS.INVENTORY.filter(r => r.from && r.kind === "field" && !["gate"].includes(r.id) && got[r.page][r.id] === undefined && !(r.page === "ret" && r.id === "transformer"));
  check("P2 every field the table says is filled from the check-in has a value for a filled check-in", !holes.length, holes.map(r => r.page + " " + r.id).join(", "));
  const empty = Object.keys(GLS.PAGES).filter(pg => JSON.stringify(GLS.prefill(pg, null)) !== "{}");
  check("P3 without checkin.json, nothing is filled: every page works as in 1.1", !empty.length, empty.join(", "));
  // the one reader, read only
  const pages = Object.fromEntries(Object.entries(GLS.PAGES).map(([pg, f]) => [pg, read(f)]));
  const direct = Object.entries(pages).filter(([, h]) => /["'`]checkin\.json["'`]/.test(h)).map(([pg]) => pg);
  check("P4 every step page reads the check-in through GLW.checkin, the one reader, and none names checkin.json itself", !direct.length && Object.entries(pages).every(([pg, h]) => pg === "match" || /GLW\.checkin\(/.test(h)), direct.join(", "));
  // addendum 13, L4: GradeLoop's own .js files too; gl_workspace.js holds the one reader, and gl_checkin.js is the check-in itself
  const directJs = fs.readdirSync(ROOT).filter(f => /^gl_.*\.js$/.test(f) && !["gl_workspace.js", "gl_checkin.js"].includes(f))
    .filter(f => read(f).split("\n").some(l => /["'`]checkin\.json["'`]/.test(l.replace(/\/\/.*$/, ""))));
  check("P4b no gl_*.js file but the one reader (gl_workspace.js) and the check-in (gl_checkin.js) names checkin.json in its code", !directJs.length, directJs.join(", "));
  const ws = read("gl_workspace.js"), reader = (ws.match(/async function checkin\(dir[^)]*\) \{[\s\S]*?\n  \}/) || [""])[0];
  check("P5 nothing is written back into checkin.json: GLW.checkin only reads, and no step page writes a file of that name",
    reader.length > 50 && !/createWritable|create: true|removeEntry/.test(reader) && Object.values(pages).every(h => !/checkin\.json["'`]\s*,\s*\{\s*create/.test(h)));
  const fills = ws.slice(ws.indexOf("function fill(vals, ids, opts = {})"), ws.indexOf("function notOnRoute("));
  const presses = [];
  for (const [pg, h] of Object.entries(pages)) for (const r of GLS.INVENTORY.filter(x => x.page === pg && x.kind === "action")) if (new RegExp(`\\$\\("${r.id}"\\)\\.click\\(`).test(h)) presses.push(`${pg} ${r.id}`);
  check("P6 a field filled from the check-in is never pressed for the person: GLW.fill fills and marks, and no page presses a required action itself",
    fills.length > 0 && !/\.click\(|dispatchEvent/.test(fills) && !presses.length, presses.join(", "));
  const mark = Object.entries({ ...pages, ret: read("gl_transform.js") }).filter(([pg]) => pg !== "match").filter(([, h]) => !/GLW\.(fill|fromCheckin)\(|class="fromci"/.test(h)).map(([pg]) => pg);
  check("P7 each page marks what it filled \"From your check-in.\" (GLW.fill, GLW.fromCheckin)", !mark.length && /fromci/.test(ws) && GLS.FROM === "From your check-in.", mark.join(", "));
  // Print (addendum A1, A5)
  const p = pages.print;
  check("P8 Print: Confirm opens with the check-in's title, course, term, exam code and booklets; never a title from a file name (A1)",
    /GLW\.fill\(CKV, \["f_title", "f_course", "f_term", "f_code", "f_n"\]\)/.test(p) && /\$\("f_title"\)\.value \|\|= authorDetails\.title \|\| "";/.test(p) && !/base\.replace\(\/\[_-\]\+\/g, " "\)/.test(p));
  check("P9 the exam code is derived from course and title as Print 1.1 derives it, and a placeholder holds Confirm red; the print file is named for the code (A5)",
    GLS.examCode("ENG 6", "Final Examination") === "ENG6FN" && GLS.examCode("EEC 170", "Midterm 2") === "EEC170MT2" && GLS.examCode("Engineering 6", "Engineering 6 Final Examination") === "6FN"
    && ["", "EXAM", "AAAA"].every(GLS.placeholderCode) && !GLS.placeholderCode("ENG6FN") && /f_code: v => \/\^\[A-Z0-9\]\{2,10\}\$\/i\.test\(v\.trim\(\)\) && !GLS\.placeholderCode\(v\)/.test(p)
    && p.includes("const printName = `print_${cfg.code}_LEGAL.pdf`"));
  check("P10 Print: the exam file the check-in put in author is shown as ready, with Replace; \"Does your exam have figures?\" is asked once at the check-in, and Author asks \"My exam has no figures after all\" when the answer is yes and none is boxed (addendum 17, P2), and skips the step when it is no",
    /ckFile \? `<b>Your exam:<\/b> \$\{esc\(ckFile\)\}\. <span class="ok">Ready\.<\/span> <a href="#" id="s0Add">Replace<\/a>/.test(p) && /CKV\.exam_figures === false && !\(await boxedFigures\(adir\)\)/.test(p)
    && p.includes('${chk ? "" : `<button id="s0None" class="quiet" style="padding:3px 10px">${ckFigures() ? "My exam has no figures after all" : "My exam has no figures"}</button>`}') && C.blank().exam.figures === null && /id="e_figs"/.test(read("GradeLoop_checkin.html")));
  check("P11 Print: with the question check off at the check-in, Print says so, skips it, and the approval records it",
    /if \(!PF\.checkOn\) \{ await drawProof\(\);/.test(p) && /PF\.checkOn \? \{\} : \{ question_check: "turned off at the check-in" \}/.test(p) && /async function questionGate\(\) \{\n  if \(PF\.bringIn \|\| !PF\.checkOn\) return \{ ok: true, problems: \[\] \};/.test(p));
  // the drafting list (ruling 16:49), the key (never saved), the name check's switch, Return's advice
  const g = pages.grade;
  check("P12 the drafting chat assistant is offered only from those the solver did not take, on the check-in and on Grade",
    !GLS.draftChoices("Claude").includes("Claude") && GLS.draftChoices("Claude").length === GLS.CHAT_NAMES.length - 1
    && GLS.prefill("grade", C.load(JSON.stringify({ ...JSON.parse(JSON.stringify(c)), grading: { ...c.grading, rubric_items_by: "Claude" } }))).dWho === undefined
    && /function draftList\(id, solver\)/.test(g) && /list="chatNamesD"/.test(g) && /list="chatNames2D"/.test(g));
  const r = pages.reader;
  check("P13 AI assistance fills Service, Region and Model from the check-in and never saves the key",
    !("key" in rd) && /function remember\(\) \{ try \{ localStorage\.setItem\("gl-reader", JSON\.stringify\(\{ prov: \$\("prov"\)\.value, model: \$\("model"\)\.value\.trim\(\), region: \$\("region"\)\.value \}\)\);/.test(r)
    && !/setItem\([^)]*\$\("key"\)/.test(r) && /GLW\.fill\(v, \["region", "model"\], \{ force: true \}\)/.test(r));
  check("P14 Check for names: the switch starts on the check-in's answer; Off is saved only when you press Confirm",
    /const ckOff = !GATEJ && ck\.gate === false;/.test(pages.names) && /\$\("gateConfirm"\)\.onclick = \(\) => \{ \$\("gate"\)\.checked = false; \$\("gate"\)\.onchange\(\); \};/.test(pages.names));
  check("P15 Return: the transformer starts on the check-in's learning system; with Keep scans on, the delete advice shows once the returns are marked sent",
    /prefer: CKR\.transformer/.test(pages.ret) && /o\.prefer && L\.some\(t => t\.file === o\.prefer\)/.test(read("gl_transform.js")) && /if \(ok\) GLW\.continueBar\(\$\("retNext"\), root\)\.then\(\(\) => \{ if \(CKR\.keep_scans\)/.test(pages.ret)
    && pages.ret.includes("Delete the full scans when grade challenges are over."));
  check("P16 a page whose step the check-in did not choose says so at the top, and still works (design phase 2, rule 6)",
    ["scan", "names", "reader", "grade", "ret"].every(pg => /GLW\.notOnRoute\(\$\("routeLine"\)/.test(pages[pg])));
}

// ------------------------------------------------------------------ 5 the rest of the work order, and addendum 1
{
  const C = require(path.join(ROOT, "gl_checkin.js")), GLW = require(path.join(ROOT, "gl_workspace.js"));
  const pages = Object.fromEntries(Object.entries(GLS.PAGES).map(([pg, f]) => [pg, read(f)])), p = pages.print, g = pages.grade;
  const visible = h => h.replace(/<script\b[\s\S]*?<\/script>/g, m => m.replace(/\/\/[^\n]*/g, "")).replace(/<!--[\s\S]*?-->/g, "");
  const keyWord = Object.entries(pages).filter(([, h]) => /key copy|\bkey_\$\{|Open the key/i.test(visible(h))).map(([pg]) => pg);
  check("W1 the box map: \"Open the box map (not for students)\", with its line; no page calls it a key (A3)",
    p.includes('<button id="openKey" class="quiet">Open the box map (not for students)</button>') && p.includes("The box map: every answer box labeled, for you and the graders. Solutions come later, at Grade.")
    && p.includes("`boxmap_${cfg.code}_NOT_FOR_STUDENTS.pdf`") && !keyWord.length, keyWord.join(", "));
  // a pasted reply kept as soon as it is read, shown again on return (A2): on stand-in folder handles
  class File_ { constructor(t) { this.t = t; } async text() { return this.t; } }
  class Dir { constructor() { this.items = new Map(); } async getDirectoryHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw new Error("NotFound"); this.items.set(n, new Dir()); } return this.items.get(n); }
    async getFileHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw new Error("NotFound"); this.items.set(n, { t: "" }); } const f = this.items.get(n);
      return { getFile: async () => new File_(f.t), createWritable: async () => ({ write: async d => { f.t = String(d); }, close: async () => {} }) }; } }
  (async () => {})();
  const ex = new Dir();
  const kept = GLW.keepPasted(ex, "question_check_reply", "BEGIN QUESTION CHECK\n1 none\nEND").then(() => GLW.pastedOf(ex, "question_check_reply"));
  pending.push(kept.then(t => check("W2 a pasted reply is kept in the assessment folder as soon as it is read, and shown again on return, with its result, on every paste box: Print's question check, Grade's solve and draft replies (A2)",
    t === "BEGIN QUESTION CHECK\n1 none\nEND" && ex.items.has("pasted")
    && /PF\.qReplyRead = true; GLW\.keepPasted\(root, "question_check_reply", \$\("qReply"\)\.value\);/.test(p) && /const kept = await GLW\.pastedOf\(root, "question_check_reply"\); if \(kept\) \$\("qReply"\)\.value = kept; \}\s*if \(\$\("qReply"\)\.value\.trim\(\)\) \$\("qRead"\)\.onclick\(\);/.test(p)
    && ["solve_", "draft_", "solve_all", "draft_all"].every(k => g.includes(`GLW.keepPasted(root, ${k.endsWith("all") ? `round === 1 ? "solve_all" : "draft_all"` : `"${k}" + qid(e.i)`}`) || g.includes(`"${k}"`))
    && /GLW\.pastedOf\(root, key \+ qid\(i\)\)/.test(g) && /GLW\.pastedOf\(root, "solve_all"\)/.test(g))));
  // Continue: the next step on the path (A4): after Print, Submission
  const S = { items: [{ id: "author", done: true }, { id: "print", done: true }, { id: "inputs", done: false }, { id: "scan", done: false }] };
  const at = GLW.hereStep(S, ["checkin", "author", "examday", "scan"]);
  check("W3 a finished Print ends with Continue: Submission, and Your board beside it (A4); Continue opens the next step's page on this exam",
    at === "examday" && GLW.STEP[at].name === "Submission" && GLW.continueStep(at) === "scan" && /await GLW\.continueBar\(\$\("printNext"\), root\)/.test(p)
    && /Continue: \$\{esc\(n\.name\)\}/.test(read("gl_workspace.js")) && /class="boardlink">Your board<\/a>/.test(read("gl_workspace.js")));
  const hdr = Object.entries(pages).filter(([pg, h]) => !h.includes(`<span class="net" id="glNet" role="status" aria-live="polite">Working on this computer: nothing sent</span><a href="help.html`)
    || !h.includes('<nav class="glsteps" aria-label="GradeLoop steps"><a href="GradeLoop_checkin.html#board" title="This exam\'s board">Your board</a>')).map(([pg]) => pg);
  check("W4 every step page's header says that nothing is sent (E186), and its top bar opens Your board, not Home", !hdr.length, hdr.join(", "));
  const one = C.blank(); one.persona.name = "A. Instructor"; one.persona.chat_assistants = ["Claude"];
  const two = JSON.parse(JSON.stringify(one)); two.persona.chat_assistants = ["Claude", "Gemini"];
  const off = JSON.parse(JSON.stringify(one)); off.services.ai_rubrics = false;
  check("W5 About you holds Next when AI help with solutions and rubrics is ticked with one chat assistant, with its one red line (ruling of 16:52)",
    C.problems(one, "persona").some(x => x.text === "Tick a second chat assistant to go on: one solves, one checks.")
    && !C.nextAvailable(one, "persona", {}) && !C.problems(two, "persona").length && !C.problems(off, "persona").length);
  const claims = [...Object.values(pages), read("GradeLoop_checkin.html"), read("help.html"), read("HELP.md")].filter(h => /(GradeLoop|it) (ensures|guarantees|makes sure)[^.]*two (different )?chat assistants/i.test(h));
  check("W6 no page says GradeLoop ensures two chat assistants; Grade says \"You choose two different chat assistants, and you confirm that each reply came from the one named.\" (16:53)",
    !claims.length && (g.match(/You choose two different chat assistants, and you confirm that each reply came from the one named\./g) || []).length >= 2);
  // changed on purpose (B7, coordinator 22:30): the release is 1.3; 1.2's heading stays, below it
  check("W7 GradeLoop 1.6.2: gl_version.js, and a CHANGELOG heading 1.6.2 above 1.6.1's, 1.6.1 above 1.6.0's, 1.6.0 above 1.5.2's (not released), 1.5.2 above 1.5.1's, 1.5.1 above 1.5's, 1.5 above 1.4.2's, 1.4.2 above 1.4.1's, 1.4.1 above 1.4's, 1.4 above 1.3's, and 1.3 above 1.2's, which gathers the check-in release",
    require(path.join(ROOT, "gl_version.js")).version === "1.6.2" && /^## 1\.6\.2, /m.test(read("CHANGELOG.md")) && read("CHANGELOG.md").indexOf("## 1.6.2, ") < read("CHANGELOG.md").indexOf("## 1.6.1, ") && /^## 1\.6\.1, /m.test(read("CHANGELOG.md")) && read("CHANGELOG.md").indexOf("## 1.6.1, ") < read("CHANGELOG.md").indexOf("## 1.6.0, ") && /^## 1\.6\.0, /m.test(read("CHANGELOG.md")) && read("CHANGELOG.md").indexOf("## 1.6.0, ") < read("CHANGELOG.md").indexOf("## 1.5.2, not released") && read("CHANGELOG.md").indexOf("## 1.5.2, ") < read("CHANGELOG.md").indexOf("## 1.5.1, ") && read("CHANGELOG.md").indexOf("## 1.5.1, ") < read("CHANGELOG.md").indexOf("## 1.5, ") && /^## 1\.5, /m.test(read("CHANGELOG.md")) && read("CHANGELOG.md").indexOf("## 1.5, ") < read("CHANGELOG.md").indexOf("## 1.4.2, ") && /^## 1\.4\.2, /m.test(read("CHANGELOG.md")) && read("CHANGELOG.md").indexOf("## 1.4.2, ") < read("CHANGELOG.md").indexOf("## 1.4.1, ") && read("CHANGELOG.md").indexOf("## 1.4.1, ") < read("CHANGELOG.md").indexOf("## 1.4, ") && read("CHANGELOG.md").indexOf("## 1.4, ") < read("CHANGELOG.md").indexOf("## 1.3, ") && read("CHANGELOG.md").indexOf("## 1.3, ") < read("CHANGELOG.md").indexOf("## 1.2, ")
    && read("CHANGELOG.md").indexOf("## 1.2, ") < read("CHANGELOG.md").indexOf("## 1.1, "));
  const SECTIONS = { print: ["v1", "vA", "v2", "v3", "vQ", "v4", "v5"], scan: ["v1", "v2", "v3", "v4"], names: ["v2"], reader: ["v2", "v3", "v4"], grade: ["v6", "v2", "v3", "v5"] };
  const noLead = [];
  for (const [pg, secs] of Object.entries(SECTIONS)) for (const sec of secs) { const m = pages[pg].match(new RegExp(`<section id="${sec}"[^>]*>\\n(?:\\s*<p class="gatelab">[^\\n]*\\n|\\s*<details id="howTo"[^\\n]*\\n)?(?:\\s*<h2[^>]*>.*?</h2>\\n)?\\s*<p class="lead">([^\\n]+)</p>`)); if (pg === "grade" && sec === "v3") { if (!/<\/details>\n  <p id="keyLine"><\/p>/.test(pages[pg])) noLead.push("grade v3"); continue; }      // How to grade says it, and the keys follow (W8 of 30 December 2026)
    if (!m || !/<b>|\./.test(m[1])) noLead.push(pg + " " + sec); }
  for (const pg of ["match", "ret"]) if (!/<\/nav>\n<p class="lead">/.test(pages[pg])) noLead.push(pg);
  check("W8 each step on a step page opens with one plain line: what it is for and what to do, the key instruction in bold (rule 4)", !noLead.length, noLead.join(", "));
  // 1.5.2, item 4a: three gates are named, each at the top of its screen; no page names gate 2, 5 or 6. Item 3: Look them over is the red one.
  { const all = fs.readdirSync(ROOT).filter(f => /^(GradeLoop_\w+|index)\.html$|^gl_\w+\.js$/.test(f)).flatMap(f => [...read(f).matchAll(/Gate \d[^<`"\n]*/g)].map(m => `${f}: ${m[0]}`)).sort();
    check("W8b the gates' names are on their screens, word for word, and no other gate is named", JSON.stringify(all) === JSON.stringify(["GradeLoop_intake.html: Gate 1: before printing, no question asks for personally identifiable information", "GradeLoop_names.html: Gate 3: before anyone grades, no answer shows a student's name, ID or email", "GradeLoop_print.html: Gate 1: before printing, no question asks for personally identifiable information", "GradeLoop_reader.html: Gate 4: the last check before anything goes to the AI provider"])
      && /data-gl-screen="intake-gate"[^>]*>\n\s*<p class="gatelab">/.test(read("GradeLoop_intake.html")) && /<section id="vQ"[^>]*>\n\s*<p class="gatelab">/.test(read("GradeLoop_print.html")) && /<\/nav>\n<p class="gatelab">/.test(read("GradeLoop_names.html")) && /<section id="v3"[^>]*>\n\s*<p class="gatelab">/.test(read("GradeLoop_reader.html")), all.join(" | "));
    check("W8c on the submission PII check, Look them over is the red button, always, and Go ahead without looking a plain one", /GLW\.need\(\$\("blankLook"\), "need"\); GLW\.need\(\$\("blankGo"\), ""\);/.test(read("GradeLoop_names.html")) && /<button type="button" class="quiet" id="blankGo">Go ahead without looking<\/button>/.test(read("GradeLoop_names.html"))); }
  const ck = read("GradeLoop_checkin.html");
  check("W9 the check-in accepts photos of a handwritten draft (JPEG, PNG, HEIC) and combines them into one PDF for Author; HEIC the browser cannot read is refused with what to do, the easiest fix first: email the photos to yourself (ruling of 21:03; addendum 4, B7)",
    [".jpg", ".jpeg", ".png", ".heic"].every(x => Object.values(C.EXAM_FILE_TYPES).flat().includes(x)) && C.isPhoto("IMG_0001.HEIC") && !C.isPhoto("exam.pdf")
    && /return new File\(\[await GLC\.photosPdf\(PDFLib, jpegs\)\], GLC\.PHOTOS_PDF/.test(ck) && /imageOrientation: "from-image"/.test(ck) && ck.includes("Chrome and Edge cannot open iPhone HEIC photos. The easiest fix: email the photos to yourself from the iPhone and use the attachments; the iPhone sends them as JPEG. Or save them as JPEG, or set the iPhone camera to Most Compatible.")
    && /<script src="lib\/pdf-lib\/pdf-lib\.min\.js"><\/script>/.test(ck));
  check("W10 Author, written for a first-time user: \"Add your exam as a PDF.\", why, and one button, Add the PDF, red until the PDF is there",
    p.includes("<b>Add your exam as a PDF.</b> Your exam has figures. GradeLoop cuts them out of a PDF of your exam, and there isn't one here yet. <button id=\"aAddPdf\"") && /GLW\.need\(\$\("aAddPdf"\), "need"\);/.test(p));
}

// ------------------------------------------------------------------ 6 painting, on a stand-in page: every red action of every page colored
{
  globalThis.GLW = require(path.join(ROOT, "gl_workspace.js"));
  const mk = (id, tag) => { const c = new Set(), a = {}; return { id, tagName: tag, type: "", dataset: {}, disabled: true, nextElementSibling: null, cls: c, attr: a,
    classList: { toggle: (k, on) => on ? c.add(k) : c.delete(k), contains: k => c.has(k) }, setAttribute: (k, v) => { a[k] = v; }, getAttribute: k => a[k] ?? null, removeAttribute: k => { delete a[k]; }, closest: () => null }; };
  const wrong = [];
  for (const pg of Object.keys(GLS.PAGES)) {
    const rows = GLS.INVENTORY.filter(r => r.page === pg && r.red && !r.row && r.kind === "action"), els = Object.fromEntries(rows.map(r => [r.id, mk(r.id, "BUTTON")]));
    const doc = { querySelector: sel => els[sel.slice(1)] || null };
    const none = GLS.paint(pg, {}, doc), all = Object.fromEntries(rows.flatMap(r => [...r.ready, r.done].map(f => [f, true]))), done = GLS.paint(pg, all, doc);
    for (const r of rows) {
      const e = els[r.id], grey = r.ready.length > 0;
      if (none[r.id] !== (r.part ? "" : grey ? "grey" : "need")) wrong.push(`${pg} ${r.id} before: ${none[r.id]}`);
      if (done[r.id] !== "isdone" || !e.cls.has("isdone") || e.cls.has("need") || e.attr["aria-disabled"]) wrong.push(`${pg} ${r.id} done: ${done[r.id]}`);
    }
  }
  check("R8 GLS.paint colors every required action of every page on screen: grey or red before, green once done (GLW.need sets the classes)", !wrong.length, wrong.join(", "));
}

// ------------------------------------------------------------------ addendum 2 (A6 to A19) and addendum 3 (B1)
const ck2 = read("GradeLoop_checkin.html");
check("A6 the check-in: a typed value is taken as it is typed; its change (on the mouse going down on the next button) redraws nothing, so one press of Register the exam registers; a redraw rewrites a button's words only when they differ",
  /const TYPED = new Set\(\["text", "number", "search", "email", "url", "textarea"\]\);\s*document\.addEventListener\("change", e => \{ if \(TYPED\.has\(e\.target\.type\)\) return;/.test(ck2)
  && /setText\(\$\(id\), dir \? "Registered" : "Register the exam"\)/.test(ck2) && !/\$\(id\)\.textContent = dir \? "Registered"/.test(ck2));

{
  const C = require(path.join(ROOT, "gl_checkin.js")), r = read("GradeLoop_reader.html");
  const c = C.blank(); c.persona.name = "A. Instructor"; c.grading.ai = { service: "bedrock", region: "us-west-2", model: "us.anthropic.claude-opus-4-8" };
  const v = GLS.prefill("reader", C.load(C.serialize(C.fillDefaults(C.settle(c)))));
  check("A7 AI assistance shows the signed service, region and model, read only, with a link to update the agreement; it never offers another service",
    v.prov === "bedrock" && v.region === "us-west-2" && v.model === "us.anthropic.claude-opus-4-8"
    && /else if \(v\.prov\) \{ GLW\.fill\(v, \["prov"\]\); provChanged\(false\); GLW\.fill\(v, \["region", "model"\], \{ force: true \}\); provChanged\(false\);/.test(r)
    && /for \(const el of document\.querySelectorAll\("\.svcPick"\)\) el\.classList\.add\("hide"\);/.test(r)
    && ["prov", "region", "model"].every(id => new RegExp(`id="${id}" class="[^"]*svcPick`).test(r))
    && /<a href="GradeLoop_checkin\.html#change">Update the agreement<\/a>/.test(r) && /if \(want === "change"\) go\("change"\);/.test(read("GradeLoop_checkin.html")));
}

{
  const g = read("GradeLoop_grade.html"), ws = read("gl_workspace.js");
  check("A8 after a check-in, Grade opens the exam by itself, with your name from the check-in; the folder bar reads it before it opens (beforeAuto); a grader package as before",
    /if \(\(await remembered\.queryPermission\(\{ mode \}\)\) === "granted"\) await opts\.beforeAuto\(remembered\); \} catch \(e\) \{ \/\* read nothing \*\/ \}\s*if \(remembered && opts\.auto !== false/.test(ws)
    && /beforeAuto: async h => \{ const v = GLS\.prefill\("grade", await GLW\.checkin\(h\)\); if \(!v\.grader\) return;\s*if \(GLW\.fill\(v, \["grader"\]\)\.length\) \$\("grader"\)\.dispatchEvent\(new Event\("input"\)\);/.test(g)
    && /canAuto: \(\) => !!\$\("grader"\)\.value\.trim\(\)/.test(g));
}

check("A9 after a check-in, the bar above the steps names the exam by its title and term from checkin.json, with no Project, Keep or Change; exams with no check-in keep 1.1's bar",
  /const ck = k === "exam" \? await checkin\(h\) : null;\s*if \(ck\) \{[^\n]*\n\s*if \(projEditing\) return; el\.classList\.remove\("hide"\); el\.innerHTML = `<b>\$\{esc\(n\)\}<\/b>`;[^\n]*return; \}\s*let P; try \{ P = await project\(h\);/.test(read("gl_workspace.js")));

{
  const s = read("GradeLoop_scan_in.html"), GLW2 = require(path.join(ROOT, "gl_workspace.js"));
  check("A10 Sort and match asks nothing the check-in answered: no \"Choose the assessment folder\" once open; the before-you-start box only for what is missing; the class-list transformer starts on the learning system; where the exam is graded taken from the check-in (Change still there)",
    /root = h; \$\("v1Head"\)\.classList\.add\("hide"\);/.test(s) && /GLW\.done\(\$\("youdoInputs"\), both\); \$\("youdoInputs"\)\.classList\.toggle\("hide", both\);/.test(s)
    && /kind: "classlist", key: exam \? exam\.code : "", prefer: SCK\.transformer,/.test(s) && /if \(CKS\.grade_in && \$\("routeGL"\)\) \{ route\(CKS\.grade_in === "gradescope"\);/.test(s));
  const names = GLS.AFTER_SCAN.map(([id, n]) => GLW2.STEP[id].name === n), order = GLS.AFTER_SCAN.map(([id]) => GLW2.STEPS.findIndex(x => x.id === id));
  check("A11 Sort and match's next steps follow the exam's own path, in order, by the steps' own names, with no numbers; Your board, not Back to Home",
    names.every(Boolean) && order.every((x, i) => !i || x > order[i - 1]) && JSON.stringify(GLS.nextSteps(["checkin", "author", "scan", "grade", "return"]).map(x => x[0])) === '["Grade","Return"]'
    && GLS.nextSteps(null).length === 4 && /GLS\.nextSteps\(SCK\.path\)/.test(s) && !/<li><b>[3-6] /.test(s) && !/Back to Home/.test(s));
}

{
  const n = read("GradeLoop_names.html"), s = read("GradeLoop_scan_in.html"), r = read("GradeLoop_reader.html"), g = read("GradeLoop_grade.html");
  check("A12 Check for names: once every answer is checked (or the check is off), Continue to the next step on the exam's path; the switch starts on the check-in's answer",
    /if \(root && !localRun && done\) \{[^\n]*\n\s*GLW\.continueAfter\(\$\("namesNext"\), examFolder, "names"\)/.test(n) && /const ckOff = !GATEJ && ck\.gate === false;/.test(n));
  const rows = ["scan lmsGo", "scan voidAll", "scan start", "scan okCall", "scan confirmCalls", "scan mkGrading", "match okKept", "names goLocal", "reader goRead", "reader goSuggest", "reader qTick", "grade writeRubric", "grade toGrade", "grade handBack", "ret make"];
  const missing = rows.filter(k => !GLS.INVENTORY.some(x => x.page + " " + x.id === k && x.red));
  check("A13 every required action the walk met is in the inventory, colored from its facts (a rubric's button is red only for the first one still to approve, G2 and G8): Make the class list, Start, Void all ticked, Confirm this student, Confirm these calls and write, Make the grading folder; Confirm; Check every answer; Read, Suggest and their question ticks; Write the rubric, Go to grading, Done: hand this question back; Make the returns",
    !missing.length && /<button id="voidAll" class="need">/.test(s) && /data-q="\$\{b\.i\}" data-req="qTick"/.test(r) && /askedTick \? "need" : ""\)/.test(r)
    && /<button class="small \$\{x\.b\.i === firstRub \? "need" : ""\}" data-rub="\$\{x\.b\.i\}" data-req="writeRubric">/.test(g) && /<button class="small need" data-rub="\$\{b\.i\}" data-req="writeRubric">/.test(g), missing.join(", "));
  check("A14 the grey buttons the walk found say why when pressed: Confirm this student, Confirm (kept exams), Use these solutions until a reply is pasted, Go to grading until every rubric is approved",
    /data-req="okCall" aria-disabled="true" data-why=/.test(s) && /GLS\.paintRow\("match", "okKept"/.test(read("GradeLoop_match.html"))
    && /const reply = \{ sUse: "sReply", dUse: "dReply", exUse1: "exReply1", exUse2: "exReply2", exUseK: "exReplyK" \};/.test(g) && /solutionsOk: G\.ok, rubricsReady: !noRub\.length/.test(g)
    && GLS.state("grade", "toGrade", {}).state === "grey");
}

{
  const css = read("gl_style.css"), steps = Object.values(GLS.PAGES).map(read);
  check("A16 one width for every page, set in gl_style.css's body (1100px; addendum 5, C4); no page sets its own",
    /\nbody \{[^}]*max-width:1100px; margin:0 auto;/.test(css) && !/--page-width|body\.steppage/.test(css) && fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).every(f => !/--page-width|steppage/.test(read(f))));
  check("A17 every step page's title starts with GradeLoop, Name kept exams too, in the one header",
    steps.every(h => /<header class="top"><h1 class="word">GradeLoop /.test(h)));
}

{
  const r = read("GradeLoop_return.html"), none = GLS.state("ret", "make", { returnsReady: true, somethingGraded: false });
  check("A18 Return with nothing graded: Make the returns is grey and says \"Nothing is graded yet: grade the answers in Grade first.\"; nothing is written to return (ruling R1)",
    none.state === "grey" && none.why === "Nothing is graded yet: grade the answers in Grade first." && GLS.state("ret", "make", { returnsReady: true, somethingGraded: true, allGraded: true }).state === "need"
    && /paintRet\(\{ returnsReady: ready, somethingGraded: gradedAnswers > 0, allGraded: gradedAnswers > 0 && ungraded === 0 \}\)/.test(r) && /async function makeReturns\(\) \{\n  if \(!\(gradedAnswers > 0\)\) throw new Error/.test(r));
}

{
  const C = require(path.join(ROOT, "gl_checkin.js")), W = require(path.join(ROOT, "gl_workspace.js")), ws = read("gl_workspace.js"), css = read("gl_style.css");
  const fo = C.blank(); fo.services.format_only = true; const path0 = C.pathOf(fo);
  const S = { path: path0, items: [{ id: "checkin", done: true }, { id: "author", done: false }], name: "x" }, bar = W.loopSVG({ mode: "step", S, page: "grade" });
  const ptsOf = svg => [...svg.matchAll(/<g class="st ([^"]*)" id="lp-(\w+)"[^>]*>/g)].map(m => ({ cls: m[1].split(" "), id: m[2], tag: m[0] }));
  const tabs = Object.entries(GLS.PAGES).filter(([, f]) => { const m = read(f).match(/<nav class="glsteps"[^>]*>([\s\S]*?)<\/nav>/); return !m || m[1] !== '<a href="GradeLoop_checkin.html#board" title="This exam\'s board">Your board</a>'; }).map(([pg]) => pg);
  check("A19a no step page has the numbered tabs; at the top, the one loop, smaller (addendum 5, C3): the eight steps by name, in order, no numbers, this exam's lit, the page open marked \"You are here\", Your board beside",
    !tabs.length && ptsOf(bar).length === 8 && W.STEPS.every(s => bar.includes(`>${s.name}<`)) && !/class="n"[^>]*>\d/.test(bar)
    && /<g class="st off mine" id="lp-grade"[^>]*>/.test(bar) && />You are here<\/text>/.test(bar) && /if \(here\(\)\) stepBar\(null\);/.test(ws) && /stepBar\(S\);/.test(ws)
    && /drawLoop\(bar, \{ mode: "step", S, page: PAGE_STEP\[page\] \}\);/.test(ws) && /\.loop-step \{ max-width:/.test(css), tabs.join(", "));
  check("A19b a format-only exam's Grade page: Grade is grey and no link, the page says \"Grade is not part of this exam's agreement.\" with Update the agreement, and nothing else on it acts",
    JSON.stringify(path0) === '["checkin","author"]' && !/data-lp="GradeLoop_grade\.html"/.test(bar) && /<g class="st next" id="lp-author"[^>]*><g class="lk" data-lp="GradeLoop_print\.html">/.test(bar)
    && W.offLine("grade") === `Grade is not part of this exam's agreement. <a href="GradeLoop_checkin.html#change">Update the agreement</a>`
    && /for \(const el of document\.body\.children\) if \(!\["HEADER", "NAV", "FOOTER", "SCRIPT", "ASIDE"\]\.includes\(el\.tagName\) && el\.id !== "offLine" && el\.id !== "glStepBar" && !el\.inert\) \{ el\.inert = true;/.test(ws)
    && /body\.offpath > \[data-offinert\] \{ display:none !important; \}/.test(css) && /offPath\(PAGE_STEP\[page\], !!\(S && S\.path && !S\.path\.includes\(PAGE_STEP\[page\]\)\), !!\(S && S\.work\)\);/.test(ws));
  const all = W.loopSVG({ mode: "step", S: { items: [], name: "x" }, page: "author" });
  check("A19c an exam with no check-in has no path: every step lit, each with a page a link, as 1.1",
    !/class="st off/.test(all) && W.STEPS.filter(s => s.page).every(s => all.includes(`data-lp="${s.page}"`)));
  const titles = Object.entries(GLS.PAGES).filter(([pg]) => pg !== "match").filter(([pg, f]) => !read(f).includes(`<header class="top"><h1 class="word">GradeLoop ${{ print: "Typeset", scan: "Sort and match" }[pg] || W.STEP[W.PAGE_STEP[f]].name}</h1>`)).map(([pg]) => pg);
  const numbered = Object.entries(GLS.PAGES).filter(([, f]) => /\b(2b|[1-6]) (Typeset|Sort and match|Check for names|AI assistance|Grade|Return|Name kept exams)\b/.test(read(f).split("\n").filter(l => !l.trim().startsWith("//")).join("\n"))).map(([pg]) => pg);
  check("A19d the page titles: Typeset and Sort and match keep their own (E192), every other page has its step's name; no step numbers on any step page",
    !titles.length && !numbered.length && !/<span class="glw-step">/.test(ws), [...titles, ...numbered].join(", "));
}

// B1 (ruling of André Knoesen, 17 December 2026, 05:39): no signed statement when the check-in says no; 1.1's otherwise
{
  const p = read("GradeLoop_print.html"), i = p.indexOf("const GL = (() => {"), j = p.indexOf("})();", i) + 5;
  const GLp = new Function(p.slice(i, j) + "\nreturn GL;")(), PDFLib = require(path.join(ROOT, "lib", "pdf-lib", "pdf-lib.min.js"));
  const drawn = async cfg => { const doc = await PDFLib.PDFDocument.create(), font = await doc.embedFont(PDFLib.StandardFonts.Helvetica), bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    const texts = [], page = new Proxy({}, { get: (t, k) => k === "drawText" ? s => texts.push(s) : () => {} }); GLp.pointsPage(page, PDFLib, font, bold, cfg); return texts.join(" | "); };
  const table = [{ name: "Q1", points: 10 }];
  pending.push(Promise.all([drawn({ table, statement: "", noStatement: true }), drawn({ table, statement: GLp.STATEMENT, noStatement: false })]).then(([none, std]) => {
    const fo = GLS.prefill("print", { ...require(path.join(ROOT, "gl_checkin.js")).blank(), exam: { ...require(path.join(ROOT, "gl_checkin.js")).blank().exam, page2: { signed_statement: false, scratch_page: true } } });
    check("B1 the check-in says no signed statement: page 2 has no statement and no signature line, and the field says \"From your check-in.\"; an exam with no check-in keeps 1.1's statement",
      !/Honor code|Signature/.test(none) && /Honor code/.test(std) && /Signature/.test(std) && /Points/.test(none) && fo.f_statement === false
      && /const noStatement = \(\) => !!\(CK && CKV\.f_statement === false && !\$\("f_statement"\)\.value\.trim\(\)\);/.test(p)
      && /statement: \$\("f_statement"\)\.value\.trim\(\) \|\| \(noStatement\(\) \? "" : GL\.STATEMENT\), noStatement: noStatement\(\),/.test(p)
      && /GLW\.fromCheckin\(\$\("f_statement"\), "From your check-in: no signed statement\./.test(p), none.slice(0, 120));
  }));
}

// addendum 5, C3: one loop, drawn by one function for the door, the board and every step page; addendum 5, C2: an exam
// made before the check-in opens on its board; addendum 6, D1: About is removed
{
  const W = require(path.join(ROOT, "gl_workspace.js")), C = require(path.join(ROOT, "gl_checkin.js")), ck = read("GradeLoop_checkin.html");
  const pts = svg => [...svg.matchAll(/<g class="st ([^"]*)" id="lp-(\w+)" data-step="\w+" data-t="([^"]+)"/g)].map(m => ({ cls: m[1].split(" "), id: m[2], name: m[3] }));
  const fo = C.blank(); fo.services.format_only = true; const p = C.pathOf(fo), S = { path: p, items: [{ id: "checkin", done: true }, { id: "author", done: false }], name: "DEMO101_Final", title: "Final, Winter 2027" };
  const door = W.loopSVG({ mode: "door" }), board = W.loopSVG({ mode: "board", S }), step = W.loopSVG({ mode: "step", S, page: "grade" }), old = W.loopSVG({ mode: "board", S: { items: [], name: "DEMO101_Quiz" } });
  const names = [door, board, step, old].map(svg => JSON.stringify(pts(svg).map(x => [x.id, x.name])));
  const files = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).filter(f => read(f).includes('viewBox="-150 -44 1110 464"'));
  check("C3a one loop: its drawing is in gl_workspace.js only (GLW.loopSVG), and the door, the board, a step page and an exam made before the check-in show the same points, by the same names, in the step table's order",
    JSON.stringify(files) === '["gl_workspace.js"]' && names.every(n => n === names[0]) && names[0] === JSON.stringify(W.STEPS.map(x => [x.id, x.name])), files.join(", ") + " " + names.join(" | "));
  check("C3b what differs, and only that: the door has Start here (gold), no link and no key; the board has this exam's progress and the key, and says You are here once, under the loop, not inside it (addendum 17, L2); a step page is smaller and marks the page open; an exam with no check-in has every step lit",
    /<g class="st lit start" id="lp-checkin"/.test(door) && !/data-lp|<a /.test(door) && !/class="key"/.test(door) && door.includes("<b>Every exam or assignment starts at Check-in</b>")
    && /class="key"/.test(board) && !board.includes("You are here") && /\$\("boardHere"\)\.textContent = B\.here === "done" \? "Every step is done\." : `You are here: \$\{B\.hereName\}`/.test(ck) && pts(board)[0].cls[0] === "done" && pts(board)[1].cls[0] === "next" && /data-lp="GradeLoop_print\.html"/.test(board)
    && /class="loopsvg loop-step"/.test(step) && !/class="d"/.test(step) && /<g class="st off mine" id="lp-grade"/.test(step) && !/foreignObject|class="mark"/.test(step)
    && !pts(old).some(x => x.cls.includes("off")) && /\.loop-step \{ max-width:760px; margin:4px auto 10px; \}/.test(read("gl_style.css")));
  const LB = (ck.match(/function drawLegacyBoard\(\) \{[\s\S]*?\n\}/) || [""])[0];
  check("C2a an exam made before the check-in (no checkin.json) opens on its board, from Assessments in GradeLoop and from a step page's Your board: the loop with every step lit, You are here and Continue from its folder; no agreement",
    /return openLegacy\(before\[\+b\]\);/.test(ck) && /data-made="before-checkin"/.test(ck) && /if \(\(await GLW\.kind\(ex\)\)\.kind === "exam"\) \{ await openLegacy\(\{ name: ex\.name, h: ex \}\); return; \}/.test(ck)
    && /GLW\.drawLoop\(\$\("boardPath"\), \{ mode: "board", S: \{ items: S\.items \|\| \[\], name: dir\.name \} \}\);/.test(LB) && /`Continue: \$\{GLW\.STEP\[go\]\.name\}`/.test(LB)
    && /for \(const id of \["contract", "bToChange"\]\) \$\(id\)\.classList\.toggle\("hide", mode === "legacy"\);/.test(ck) && /await rememberExamFolder\(dir\); location\.href = boardB\.page;/.test(ck));
  check("C2b what About did that the board did not: What is in it? (the assessment folder's contents) is on the board, once; every step page's Your board and Continue lead to the board, for every exam",
    (ck.match(/<details id="folderInfo"><summary>What is in it\?<\/summary>/g) || []).length === 1 && /location\.href = n && n\.id !== "done" \? n\.href : BOARD;/.test(read("gl_workspace.js"))
    && /if \(at === "done"\) return \{ id: "done", name: "", href: BOARD,/.test(read("gl_workspace.js")) && !/The whole list, on the About page/.test(read("gl_workspace.js")));
  const linked = fs.readdirSync(ROOT).filter(f => /\.(html|js|css)$/.test(f) && f !== "about.html").filter(f => /about\.html/.test(read(f).replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "")));
  const about = read("about.html");
  check("D1a About is removed: no page links to about.html; about.html holds only the forward to the door (no text, no link, no button, no script)",
    !linked.length && /<meta http-equiv="refresh" content="0; url=index\.html">/.test(about) && /<body><\/body><\/html>\s*$/.test(about) && !/<a[\s>]|<button|<script/.test(about), linked.join(", "));
}

// addendum 5, C4: one header and one width, in gl_style.css, on the door, the check-in, Help and every step page
{
  const W = require(path.join(ROOT, "gl_workspace.js")), css = read("gl_style.css"), ws = read("gl_workspace.js");
  const HDR = /<header class="top"><(h1|p) class="word">GradeLoop[^<]*<\/\1><span class="links"><span class="net" id="glNet" role="status" aria-live="polite">Working on this computer: nothing sent<\/span>(<a href="help\.html[^"]*" target="_blank" rel="noopener">Help<\/a>)?<\/span><\/header>/;      // the label of E186
  const pages = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) && f !== "about.html");
  const bad = pages.filter(f => { const h = read(f), m = h.match(HDR); return !m || (h.match(/<header[\s>]/g) || []).length !== 1 || (f !== "help.html" && !m[2]); });
  const own = pages.filter(f => /(^|[\s,}])(header|\.top|\.word)[\s.{,:]/.test((read(f).match(/<style>([\s\S]*?)<\/style>/) || ["", ""])[1]));
  check("C4a one header on every page: GradeLoop and the page, the label \"Working on this computer: nothing sent\", Help in a new tab; its style in gl_style.css only",
    !bad.length && !own.length && /header\.top \{ display:flex;[^}]*position:sticky; top:0;/.test(css) && /header\.top \.word \{ font-size:22px; font-weight:800;/.test(css), [...bad, ...own].join(", "));
  check("C4b Where am I? is docked at the right of the page, not in the header (E145); one width for every page (gl_style.css's body, 1100px)",
    /document\.body\.append\(pan, btn\);/.test(ws) && !/links\.appendChild\(btn\)/.test(ws) && /\nbody \{[^}]*max-width:1100px;/.test(css) && pages.every(f => !/--page-width|steppage/.test(read(f))));
}

// addendum 6, D2: the header never interrupts: Help opens in a new tab; a writing page asks before leaving while it writes
{
  const ws = read("gl_workspace.js"), pages = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f));
  const helpSameTab = pages.filter(f => [...read(f).matchAll(/<a href="help\.html[^"]*"([^>]*)>/g)].some(m => f !== "help.html" && !/target="_blank"/.test(m[1])));
  check("D2a every Help link outside Help opens in a new tab (the header's, Where am I?'s and those inside the pages)",
    !helpSameTab.length && /<a href="help\.html" target="_blank" rel="noopener">Help<\/a><\/p>`/.test(ws), helpSameTab.join(", "));
  const marked = { "GradeLoop_scan_in.html": [/GLW\.whileWriting\(run, root\)/, /\$\("mkGrading"\)\.onclick = \(\) => GLW\.whileWriting\(makeGrading, root\)/, /\$\("mkGS"\)\.onclick = \(\) => GLW\.whileWriting\(makeGradescope, root\)/],
    "GradeLoop_print.html": [/\n  show\(5\);\n  GLW\.busy\(true\); try \{/, /\} finally \{ GLW\.busy\(false\);/], "GradeLoop_return.html": [/await GLW\.whileWriting\(makeReturns, root\)/] };
  const unmarked = Object.entries(marked).filter(([f, rs]) => !rs.every(r => r.test(read(f)))).map(([f]) => f);
  check("D2b every writing page asks before leaving while it writes: Sort and match's sort and its two makes, Print's print file and Return's returns are marked, and every file being written counts, in gl_workspace.js (one beforeunload)",
    !unmarked.length && /window\.addEventListener\("beforeunload", e => \{ if \(writing > 0\) \{ e\.preventDefault\(\); e\.returnValue = ""; \} \}\);/.test(ws)
    && /FH\.createWritable = async function \(\.\.\.a\) \{\n\s*busy\(true\);/.test(ws) && /w\.close = async \(\.\.\.x\) => \{ try \{ const r = await close\(\.\.\.x\); saveWorked\(name\); return r; \} catch \(e\) \{ saveBroke\(name, e\); throw e; \} finally \{ end\(\); \} \};/.test(ws)
    && /beforeunload/.test(read("GradeLoop_grade.html")) && /beforeunload/.test(read("GradeLoop_names.html")) && /beforeunload/.test(read("GradeLoop_reader.html")), unmarked.join(", "));
  const W = require(path.join(ROOT, "gl_workspace.js"));
  let mid = null; const run = W.whileWriting(async () => { mid = W.isWriting(); });
  pending.push(run.then(() => check("D2c GLW.whileWriting marks the page as writing for the run only, pass or fail", mid === true && !W.isWriting())));
}

// addendum 6, D3: each tab carries its own exam (the browser test is tests/check_tabs.js, D3a to D3d)
{
  const W = require(path.join(ROOT, "gl_workspace.js")), ws = read("gl_workspace.js");
  const ownStore = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f) && f !== "gl_workspace.js").filter(f => /indexedDB\.open\(/.test(read(f)));
  check("D3e one handle store, GLW.DB: the assessment folder, Print's folder and the grader package kept per tab (key@tab) and as the remembered folder, read by a tab only when it has none of its own; no page opens the store itself (Print's own copy is gone)",
    !ownStore.length && /const TAB_KEYS = new Set\(\["exam-folder", "print-root", "grade-package"\]\);/.test(ws)
    && /const mine = await raw\.get\(own\(k\)\); if \(mine !== undefined\) return mine;/.test(ws) && /if \(TAB_KEYS\.has\(k\) && tabId\) await raw\.set\(own\(k\), v\);\n\s*await raw\.set\(k, v\);/.test(ws)
    && !/GLDB/.test(read("GradeLoop_print.html")), ownStore.join(", "));
  check("D3f the line in a tab that stays on its exam, as written",
    W.otherTabLine("Midterm, Winter 2027", "Final, Winter 2027") === "Another tab opened Midterm, Winter 2027. This tab stays on Final, Winter 2027."
    && /new BroadcastChannel\("gradeloop"\)/.test(ws) && /if \(same\) return;/.test(ws));
}

// addendum 6, D4: one writer per exam (the browser test is tests/check_tabs.js, D4a and D4b)
{
  const W = require(path.join(ROOT, "gl_workspace.js")), ws = read("gl_workspace.js");
  const uses = { "GradeLoop_scan_in.html": [/GLW\.whileWriting\(run, root\)\.then\(r => \{ if \(r === GLW\.REFUSED\)/, /GLW\.whileWriting\(makeGrading, root\)/, /GLW\.whileWriting\(makeGradescope, root\)/],
    "GradeLoop_print.html": [/const release = await GLW\.lockExam\(root\); if \(!release\) return;/, /\} finally \{ GLW\.busy\(false\); release\(\); \}/],
    "GradeLoop_return.html": [/\(await GLW\.whileWriting\(makeReturns, root\)\) !== GLW\.REFUSED/],
    "GradeLoop_match.html": [/return \(await GLW\.whileWriting\(\(\) => writeMatchNow\(j, sid, name, how, outcome\), root\)\) !== GLW\.REFUSED;/],
    "GradeLoop_names.html": [/const release = await GLW\.lockExam\(examFolder \|\| root\); if \(!release\)/],
    "GradeLoop_reader.html": [/const release = await GLW\.lockExam\(examFolder \|\| root\); if \(!release\) return;/],
    "GradeLoop_checkin.html": [/if \(\(await GLW\.whileWriting\(\(\) => GLW\.writeFile\(at, "checkin\.json", text\), at\)\) === GLW\.REFUSED\) return false;/, /const me = turn, at = dir, c = C, release = await GLW\.lockExam\(at\); if \(!release\) return;/] };
  const missing = Object.entries(uses).filter(([f, rs]) => !rs.every(r => r.test(read(f)))).map(([f]) => f);
  check("D4c one writer per exam: each writing page takes the exam's Web Lock for its writes (Sort and match, Print, Return, Name kept exams, Check for names, AI assistance, the check-in); a tab refused says so and does not start; Grade keeps its own guard",
    !missing.length && /navigator\.locks\.request\(lockName\(dir\), \{ ifAvailable: true \}/.test(ws) && W.LOCKED === "This exam is being worked on in another tab. Finish there, or close that tab."
    && W.lockName({ name: "DEMO101_exam" }) === "gradeloop-exam:DEMO101_exam" && /beforeunload/.test(read("GradeLoop_grade.html")), missing.join(", "));
}

// addendum 7 (the coordinator's walk of 18e9942): E3, E4, E7 to E10
{
  const W = require(path.join(ROOT, "gl_workspace.js")), ws = read("gl_workspace.js"), r = read("GradeLoop_return.html");
  const none = GLS.state("ret", "make", { returnsReady: true, somethingGraded: false }), some = GLS.state("ret", "make", { returnsReady: true, somethingGraded: true, allGraded: false }),
    all = GLS.state("ret", "make", { returnsReady: true, somethingGraded: true, allGraded: true });
  check("E3 Return, three cases: nothing graded, grey (A18); some graded, plain (not red) with the line saying how many answers are not graded; every answer graded, red",
    none.state === "grey" && some.state === "" && all.state === "need" && GLS.ungradedLine(3) === '3 answers are not graded yet: they show as "not graded" on each return.'
    && GLS.ungradedLine(1) === '1 answer is not graded yet: it shows as "not graded" on each return.'
    && /<p id="makeWarn" class="hide"><\/p>\n<button id="make" class="hide">Make the returns<\/button>/.test(r)
    && /\$\("makeWarn"\)\.textContent = someMissing && !stop \? GLS\.ungradedLine\(ungraded\) : "";/.test(r), JSON.stringify([none, some, all]));
  const g = read("GradeLoop_grade.html");
  check("E4 an exam with a check-in: every step page shows its folder's name with no Change (GLW.bar and Grade's own line, with or without a check-in: W9); a grader package can open another",
    !/data-change/.test(ws)
    && !/>Change<\/button>`\}<\/div>/.test(g) && /\$\{mode === "instructor" \? "" : ` <button class="quiet small" id="openChange">Open another package<\/button>`\}/.test(g)
    && Object.values(GLS.PAGES).every(f => !/data-change>Change/.test(read(f))));
  const rd = read("GradeLoop_reader.html");
  check("E7a AI assistance, with a signed service: the line asks only for the key, naming the service (and region)",
    GLS.keyLine({ prov: "bedrock", region: "us-west-2" }) === "Paste your API key for Amazon Bedrock, us-west-2." && /\$\("youdoKey"\)\.textContent = GLS\.keyLine\(v\) \+ /.test(rd));
  check("E7b a \"From your check-in.\" note goes with its field: a hidden field's note is hidden (gl_style.css; the browser test is check_layout.js)",
    /\.hide \+ \.fromci, \[hidden\] \+ \.fromci \{ display:none; \}/.test(read("gl_style.css")));
  const names = W.STEPS.map(s => s.name).concat(["Name kept exams", "Match page", "check for names", "grading page"]).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const stepNum = new RegExp(`(${names})\\s*\\((?:step )?[1-6]b?\\)|\\bin [1-6]b?<\\/a>|\\(step [1-6]b?\\b|\\bsteps? [1-6]b?\\b`, "i");
  // the page as it reads: tags taken out, so a number that is a link's text counts too (addendum 8, F1)
  const shown = f => { const t = textOf(read(f)); return t + "\n" + t.replace(/<[^>]+>/g, ""); };
  const textOf = h => h.split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n").replace(/<!--[\s\S]*?-->/g, "").replace(/\/\/ [^\n]*/g, "");
  const numbered = [...fs.readdirSync(ROOT).filter(f => /^GradeLoop_.*\.html$|^index\.html$/.test(f)), "gl_workspace.js", "gl_question_check.js", "gl_steps.js", "gl_checkin.js"]
    .filter(f => stepNum.test(shown(f))).map(f => f + ": " + shown(f).match(stepNum)[0]);
  check("E8 no page refers to a step by its number: no \"(3)\" or \"in 3\" beside a step's name or link, no \"step 5\"", !numbered.length, numbered.join(" | "));
  // addendum 13, L3: README.md and HELP.md (the Help page is built from it) name no step by its number either, and write no
  // number before a step's name ("3 Check for names"); gl_steps.js keeps the numbered titles as data, so pages are not read for this form
  const before = new RegExp(`(?<![\\w.#-])[1-6]b? (?:${names}|Rubrics and grading)\\b`, "i");
  const docNum = ["README.md", "HELP.md"].flatMap(f => read(f).split("\n").map((l, i) => { const m = (f !== "HELP.md" && l.match(stepNum)) || l.match(before); return m ? `${f}:${i + 1}: ${m[0]}` : null; }).filter(Boolean));
  check("E8 (addendum 13, L3) README.md names no step by its number, and neither it nor HELP.md writes a number before a step's name; Help counts its own steps since 1.5.2 (Help of 29 December 2026)", !docNum.length, docNum.join(" | "));
  // addendum 14, M2: the README's picture of the steps, read as its text and its label; a lone step number (as once drawn
  // in each step's circle) counts too
  const svg = read("docs/gradeloop_stages.svg"), svgTexts = [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(m => m[1].trim()).concat((svg.match(/aria-label="([^"]*)"/) || [, ""])[1]);
  const svgNum = svgTexts.filter(t => /^[1-6]b?$/.test(t) || stepNum.test(t) || before.test(t));
  check("E8 (addendum 14, M2) the picture of the steps (docs/gradeloop_stages.svg) names no step by its number", svgTexts.length > 10 && !svgNum.length, svgNum.join(" | "));
  const sc = read("GradeLoop_scan_in.html");
  check("E9 Sort and match, with the check-in's answer of where the exam is graded: nothing on the page asks to choose it; the done screen says \"Make this exam's files.\"",
    /\$\("routeIntro"\)\.classList\.toggle\("hide", !!SCK\.grade_in\);/.test(sc) && /if \(CKS\.grade_in\) \$\("doneLead"\)\.textContent = "Make this exam's files\.";/.test(sc)
    && /<p id="routeIntro"[^>]*>At the end you choose where this exam is graded/.test(sc));
  check("E10 Author's button says what it reads: Read the author folder again, after you change a file in it yourself",
    /<button id="aReload" class="quiet">Read the author folder again<\/button> <span class="muted"[^>]*>after you change a file in it yourself<\/span>/.test(read("GradeLoop_print.html")) && !/>Read again</.test(read("GradeLoop_print.html")));
}

// addendum 8: the last step numbers (F1 is in E8 above, which now reads the page as it reads, link texts included)
{
  const help = read("HELP.md"), slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const heads = new Set([...help.matchAll(/^#{1,3} (.*)$/gm)].map(m => slug(m[1])));
  const links = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).flatMap(f => [...read(f).matchAll(/help\.html#([a-z0-9-]+)/g)].map(m => [f, m[1]]));
  const lost = links.filter(([, a]) => !heads.has(a)).map(([f, a]) => `${f} #${a}`);
  check("F2 HELP.md's headings carry no step numbers, and every help.html#... link in every page finds its heading",
    !/^## [0-9]/m.test(help) && links.length >= 8 && !lost.length, lost.join(", "));
  const sc = read("GradeLoop_scan_in.html");
  check("F3 Sort and match's done screen lists the next steps unnumbered, in the path's order",
    /<ul style="margin:8px 0 0 18px">\$\{GLS\.nextSteps\(SCK\.path\)\.map/.test(sc) && !/<ol[^>]*>\$\{GLS\.nextSteps/.test(sc));
}

// addendum 9: "Before you sign" (ruling of André Knoesen, 17 December 2026, 08:06 to 08:09)
{
  const ck = read("GradeLoop_checkin.html");
  const WORDS = "GradeLoop is free software that runs on your computer. It is not a company or an online service, so it has no vendor security report (such as SOC 2). GradeLoop itself receives nothing; if you turn on AI assistance, answers with no names go to the AI provider you choose. What GradeLoop does is set out in its public code and in VERIFYING.md: a list of every claim GradeLoop makes about what it sends and stores, each with a check anyone can run. Because the assessment folder holds student records, run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system and your browser kept up to date.";   // S1 (André Knoesen, 30 December 2026, 06:47 to 06:53): the same words on the agreement page, in HELP.md and in VERIFYING.md
  const sec = (ck.match(/<section id="v-agreement"[\s\S]*?<\/section>/) || [""])[0], box = (sec.match(/<div class="box beforesign" id="beforeSign">([\s\S]*?)<\/div>/) || [, ""])[1];
  const text = (box.match(/<p>([\s\S]*?)<\/p>/) || [, ""])[1].replace(/<[^>]+>/g, "");
  check("G1 the agreement page: a box \"Before you sign.\" with the ruled words exactly, directly above the signature; VERIFYING.md a link in a new tab; Help's section linked",
    /<h2>Before you sign\.<\/h2>/.test(box) && text === WORDS && /<a href="help\.html\?doc=VERIFYING\.md" target="_blank" rel="noopener">VERIFYING\.md<\/a>/.test(box)
    && /<a href="help\.html#security-reports-and-institutional-approval" target="_blank" rel="noopener">/.test(box)
    && sec.indexOf('id="beforeSign"') > sec.indexOf('id="agYou"') && sec.indexOf('id="beforeSign"') < sec.indexOf('<span>Signed by</span>')
    && (sec.slice(sec.indexOf('id="beforeSign"'), sec.indexOf('<span>Signed by</span>')).match(/<div/g) || []).length === 1 && /"VERIFYING\.md": "Verifying GradeLoop"/.test(read("help.html")), text);
  const help = read("HELP.md");
  check("G2 HELP.md (its section \"Security reports and institutional approval\") and VERIFYING.md's answer carry the agreement page's words, and none of the three the sentence struck on 30 December 2026",
    help.split("\n## Security reports and institutional approval")[1].split("\n## ")[0].includes(WORDS.replace("VERIFYING.md", "[VERIFYING.md](VERIFYING.md)")) && read("VERIFYING.md").includes("Is it approved?** " + WORDS.replace("VERIFYING.md", "this document"))
    && ![ck, help, read("VERIFYING.md")].some(x => /is (your|the) institution's decision, not GradeLoop's/.test(x)));
  // H5 (addendum 11, ruling of André Knoesen, 17 December 2026): patching stays with the computer's owner, in all three places (G1 holds the agreement page)
  // the page says assessment folder since 1.6 (E191); README and HELP.md follow in their own text commit, so either name is read here
  const oneName = t => t.replace(/\b(exam|assignment|assessment) folder\b/g, "assessment folder"), PATCH = "Because the assessment folder holds student records, it is advisable to run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system, Ollama and your browser kept up to date.";
  check("11-H5 README (under Student privacy) carries the patching line",
    read("README.md").split("## Student privacy")[1].split("\n## ")[0].split("\n").some(l => oneName(l).includes(PATCH)));
  // G3: no page or document says GradeLoop is approved, certified or reviewed by any institution or office
  const files = [];
  const walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const r = d ? d + "/" + e.name : e.name;
    if (e.isDirectory()) { if (!/^(\.|lib$|demo$|tests$|node_modules$|examples$|videos$)/.test(e.name)) walk(r); } else if (/\.(html|md|js|txt|json)$/.test(e.name)) files.push(r); } };
  walk("");
  // said of GradeLoop: GradeLoop, then within the same clause "is approved", "has been certified", "reviewed by" and so on
  const claim = /GradeLoop\b[^.;:\n]{0,60}?\b(?:(?:is|are|was|were|has been|have been|been)\s+(?:formally\s+|officially\s+)?(?:approved|certified|reviewed)\b|(?:approved|certified|reviewed)\s+by\b)/i;
  // H6 (addendum 11, 17 December 2026): nor that GradeLoop meets, complies with, conforms to or is compliant with a standard or policy
  const meets = /GradeLoop\b[^.;:\n]{0,60}?\b(?:compl(?:y|ies|ied)\s+with|conform(?:s|ed)?\s+to|compliant\s+with|(?:meets?|met)\b[^.;:\n]{0,60}?\b(?:standards?|polic(?:y|ies)|regulations?|rules?|requirements?)\b)/i;
  const said = files.flatMap(f => read(f).replace(/<[^>]+>/g, " ").split(/(?<=[.!?])\s+|\n/).filter(s => claim.test(s) || meets.test(s)).map(s => `${f}: ${s.trim().slice(0, 90)}`));
  check("G3 no page or document of GradeLoop says it is approved, certified or reviewed by any institution or office, or that it meets, complies with or conforms to a standard or policy", files.length > 30 && !said.length, said.join(" | "));
}

// H1 (E186, 29 December 2026): the header's line gave its place to the label; the sentence itself stays in Help and on AI assistance
{
  const LINE = "Runs on this computer. Only AI assistance sends answers out, with no names.", has = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) && read(f).includes(LINE)).sort();
  check("H1 \"Runs on this computer. Only AI assistance sends answers out, with no names.\" is on Help, below the header, and on no other page: on AI assistance the badge and the band say it (W12)", JSON.stringify(has) === '["help.html"]' && has.every(f => !/<header[\s\S]*Runs on this computer[\s\S]*<\/header>/.test(read(f))), has.join(", "));
}

// G7 (S6 order, 18 December 2026): no shipped document names a step by a number, or the old Home page (1.2's steps have
// names: the door, Assessments in GradeLoop, the board). CHANGELOG.md is history and keeps 1.1's words.
{
  const mds = [], walk = d => { for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const r = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(\.|lib$|tests$|node_modules$)/.test(e.name)) walk(r); } else if (/\.md$/i.test(e.name) && r !== "CHANGELOG.md") mds.push(r); } };
  walk("");
  const numbered = t => [...t.matchAll(/\*\*[0-9][a-z]? (?:Author|Sort|Name kept|Check for names|AI assistance|Grade|Return)\b|\bStep [0-9][a-z]?,|\b[0-9][a-z]? (?:Check for names|Sort and match|Name kept exams|AI assistance|Typeset)\b|\b[Hh]ome page\b/g)].map(m => m[0]);
  const found = mds.flatMap(f => numbered(read(f)).filter(x => f !== "HELP.md" || !/^Step /.test(x)).map(x => `${f}: ${x}`));
  check("G7 no shipped document (.md) names a step by a number (\"**2 Sort\", \"3 Check for names\", \"Step 3,\"; Help's own Steps apart) or the old Home page",
    mds.length > 15 && !found.length, found.slice(0, 8).join(" | "));
  check("G7 the check itself finds each of those forms",
    ["**2 Sort and match**", "3 Check for names", "Step 3, Check for names", "the Home page"].every(x => numbered(x).length === 1));
}

// addendum 10: VERIFYING.md brought up to 1.2
{
  const v = read("VERIFYING.md"), c4 = (v.match(/^\| 4 \|.*$/m) || [""])[0];
  // V1 (H1 of 18 December 2026): VERIFYING.md names the candidate commit, and the browser test's result line is for that
  // same commit. No date or wording that changes with each candidate is pinned here.
  const candidate = t => {
    const named = (t.match(/\*\*The final GradeLoop \d+(?:\.\d+)* candidate is commit `([0-9a-f]{7,40})`\*\*/) || [])[1];
    const result = (t.match(/^Result for that candidate, [^(\n]*\(commit `([0-9a-f]{7,40})`/m) || [])[1];
    return !named ? { ok: false, why: "no candidate commit named" } : !result ? { ok: false, why: "no result line for the candidate" }
      : result !== named ? { ok: false, why: `the result line is for ${result}, the candidate is ${named}` } : { ok: true, why: named };
  };
  const vc = candidate(v);
  check("V1 VERIFYING.md names the candidate commit, and the browser test's result line is for that commit", vc.ok, vc.why);
  check("V1 the check itself refuses a result line for another commit, and a VERIFYING.md with no candidate named",
    !candidate("**The final GradeLoop 1.4 candidate is commit `1111111`**\nResult for that candidate, 1 January 2027 (commit `2222222`, in a browser)").ok
    && !candidate("Result for that candidate, 1 January 2027 (commit `2222222`, in a browser)").ok);
  check("V2 to V4 VERIFYING.md: claim 4 names the folder that holds your exams and the handles kept for each tab, checked by the script and the browser test; the reviewers' question on SOC 2, HECVAT and approval; check L, the two-tab test",
    !/no session storage, cookies/i.test(v) && !/GradeLoop 1\.0\.0, 12 December/.test(v)
    && /the folder that holds your exams/.test(c4) && /also kept once for each tab/.test(c4) && /every IndexedDB key the code reads or writes/.test(c4)
    && /\*\*Does GradeLoop have a SOC 2 report or a HECVAT\? Is it approved\?\*\*/.test(v) && /\*\*L\. Run the two-tab test[^*]*\*\* From a copy of the GradeLoop folder, with `lib` present: `node tests\/check_tabs\.js`/.test(v)
    && /checks H to L are automated/.test(v) && !/The six steps|\(line \d+\)|\.html:\d+/.test(v) && /IDB_KEYS = \{/.test(read("tools/check_privacy.py")) && /const EXPECTED_IDB = /.test(read("tests/check_no_data_kept.js")));
}

// addendum 13: L1 and L2, every red field repaints as it changes, and none is left plain (browser test: check_fields_paint.js)
{
  const redPages = [...new Set(GLS.INVENTORY.filter(r => r.kind === "field" && r.red && !r.row).map(r => r.page))];
  const unwatched = redPages.filter(pg => !new RegExp(`GLS\\.watch\\("${pg}", `).test(read(GLS.PAGES[pg])));
  check("L1 every step page with a red field calls GLS.watch, so each field the inventory lists repaints as it changes", redPages.length >= 4 && !unwatched.length, unwatched.join(", ") || redPages.join(", "));
  // GLS.paint on a stand-in page: a red field the page states no fact for is read from the field itself
  const painted = {}, el = (id, v) => ({ id, type: id === "sentTick" ? "checkbox" : "textarea", value: v, checked: !!v, closest: () => null });
  const els = { sReply: el("sReply", ""), sentTick: el("sentTick", true) };
  const saved = globalThis.GLW; globalThis.GLW = { need: (e, st) => { painted[e.id] = st; } };
  try { GLS.paint("grade", {}, { querySelector: q => els[q.slice(1)] || null }); GLS.paint("ret", {}, { querySelector: q => els[q.slice(1)] || null }); } finally { globalThis.GLW = saved; }
  check("L2 GLS.paint reads an unstated red field from the field itself: an empty reply box red, a ticked box green", painted.sReply === "need" && painted.sentTick === "isdone", JSON.stringify(painted));
}

// addendum 13: L5, the SOC 2 / HECVAT answer links Help's section; and every link into HELP.md lands on a heading it has
{
  const v = read("VERIFYING.md"), soc = (v.match(/^\*\*Does GradeLoop have a SOC 2 report or a HECVAT\?.*$/m) || [""])[0];
  check("L5 VERIFYING.md's SOC 2 / HECVAT answer links Help's section \"Security reports and institutional approval\"",
    /\]\(HELP\.md#security-reports-and-institutional-approval\)/.test(soc), soc.slice(-160));
  const slug = h => h.trim().toLowerCase().replace(/[^\w\- ]/g, "").replace(/ /g, "-");
  const heads = new Set(read("HELP.md").split("\n").filter(l => /^#/.test(l)).map(l => slug(l.replace(/^#+/, ""))));
  const files = fs.readdirSync(ROOT).filter(f => /\.(md|html)$|^gl_.*\.js$/.test(f)).concat(fs.readdirSync(path.join(ROOT, "docs")).filter(f => /\.md$/.test(f)).map(f => "docs/" + f));
  const broken = files.flatMap(f => [...read(f).matchAll(/(?:HELP\.md|help\.html)#([\w-]+)/g)].filter(m => !heads.has(m[1])).map(m => `${f}: #${m[1]}`));
  check("L3b every link into HELP.md (from a document, a page or gl_*.js) lands on a heading HELP.md has", files.length > 20 && !broken.length, broken.join(", "));
}

// ---------------------------------------------------------------- the tasks (addendum 17, O1; rulings register E4, E5, E10, E11)
{
  // 1.2's tasks, E4 as amended by E10: the Author route's, unchanged
  const ORDER_12 = ["Formatting your exam", "Marking the figures", "Checking every question", "Checking questions for personal information", "Proof", "Print file",
    "Solutions and rubrics", "Submission", "Take in", "Check for names", "AI assistance", "Grading", "Return"];
  // the intake's four tasks first (E5: one place for task names; docs/INTAKE_INTERFACE.md section 1; coordinator, 20 December 2026, 18:08)
  const INTAKE = ["Bringing in your exam", "Checking the answer units", "Approving the solutions and rubrics", "Who grades", "Your exam's zip"], ORDER = [...INTAKE, ...ORDER_12];
  check("O1a gl_steps.js holds the tasks once, in the ruled order: the intake's five (Who grades, E106; the zip, 27 December 2026), then 1.2's (E4 as amended by E10); and Publish, after Print file, for homework and labs only (E133)", JSON.stringify(GLS.TASKS.filter(t => !t.work).map(t => t.name)) === JSON.stringify(ORDER) && GLS.TASKS.filter(t => t.work).map(t => t.name).join() === "Publish" && GLS.TASKS[GLS.TASKS.findIndex(t => t.work) - 1].name === "Print file", GLS.TASKS.map(t => t.name).join(", "));
  const strip0 = h => h.replace(/<[^>]+>/g, "");
  check("O1a2 an exam from Author shows exactly 1.2's 13 tasks, in 1.2's order (a check-in from before this release reads as Author, E15); a prepared-folder exam, the intake's five, then Proof and Print file, its questions checked at Bring in (E166), with no Solutions and rubrics (approved in the intake) and none of Author's",
    JSON.stringify(GLS.routeTasks(GLS.routeOf(null)).map(t => t.name)) === JSON.stringify(ORDER_12) && JSON.stringify(GLS.routeTasks(GLS.routeOf({ exam: { source: "author" } })).map(t => t.name)) === JSON.stringify(ORDER_12)
    && JSON.stringify(GLS.routeTasks(GLS.routeOf({ exam: { source: "prepared_folder" } })).map(t => t.name)) === JSON.stringify([...INTAKE, ...ORDER_12.slice(4).filter(n => n !== "Solutions and rubrics")])
    && strip0(GLS.taskView("print", "v1").strip) === strip0(GLS.taskView("print", "v1", { skip: GLS.ROUTE_SKIP.author }).strip) && !/data-task="(bring|units|approve)"/.test(GLS.taskView("print", "v5").strip),
    GLS.routeTasks("author").map(t => t.name).join(", "));
  const OWN = ["Formatting your exam", "Marking the figures", "Checking every question", "Checking questions for personal information", "Solutions and rubrics", ...INTAKE.slice(0, 3)];   // the names no page may type (the others, "Who grades" among them, are ordinary words a page uses)
  const pages = fs.readdirSync(ROOT).filter(f => /^GradeLoop_.*\.html$/.test(f) || f === "gl_workspace.js");
  const typed = pages.flatMap(f => OWN.filter(n => read(f).includes(n)).map(n => `${f}: "${n}"`));
  check("O1b no page states a task's name of its own: the names come from gl_steps.js only", !typed.length, typed.join("; "));
  const pp = read("GradeLoop_print.html"), gp = read("GradeLoop_grade.html");
  const holds = h => /<div class="tasks" id="taskStrip" role="group" aria-label="Your tasks"><\/div><p class="tasknow" id="taskNow"><\/p>/.test(h) && !/<div class="steps">/.test(h) && /GLS\.tasks\("/.test(h);
  check("O1c Typeset, and Grade: the strip and the line are empty places that GLS.tasks fills; no page draws its own", holds(pp) && holds(gp));
  // every screen has a task line: each section of Print is a task's screen or opens the page (NO_TASK); Author's three screens name theirs
  const known = page => new Set([...GLS.TASKS.filter(t => t.page === page).flatMap(t => t.screens), ...(GLS.NO_TASK[page] || [])]);
  const pSecs = [...pp.matchAll(/<section id="(v\w+)"/g)].map(m => m[1]), kp = known("print");
  const pMissing = pSecs.filter(id => id === "vA" ? !["author-format", "author-figures", "author-content"].every(sc => pp.includes(`screen("${sc}"`) && kp.has(sc)) : !kp.has(id));
  check("O1d Typeset: every screen has its task line (Author's step 0 and corrections, the figure screen and the content check; Print's sections)",
    !pMissing.length && /function show\(n\) \{[^\n]*screen\("v" \+ n\); \}/.test(pp), pMissing.join(", "));
  const so = (gp.match(/const SCREEN_OF = (\{[^}]*\})/) || [])[1], SO = so ? Function("return " + so)() : {}, kg = known("grade");
  const gSecs = [...gp.matchAll(/<section id="v(\d)"/g)].map(m => +m[1]);
  const gMissing = gSecs.filter(n => n === 6 ? !/shown === 6 \? \(rubOk \? "grading" : "solutions"\)/.test(gp) : !kg.has(SO[n]));
  check("O1e Grade: every screen has its task line (the rubric screens: the solutions task while a rubric is unapproved; grading)", !gMissing.length && gSecs.length === 6, gMissing.join(", "));
  const strip = h => h.replace(/<[^>]+>/g, "");
  const f = GLS.taskView("print", "author-format", { chat: "Claude" }), c = GLS.taskView("print", "author-format", { chat: "Claude", correction: 1 }), v5 = GLS.taskView("print", "v5");
  const own = GLS.taskView("print", "v2", { skip: ["format", "figures", "content"] }), off = GLS.taskView("print", "v3", { skip: ["personal"] });
  check("O1f the line names the task now and its chat assistant; a correction round says which task it belongs to (\"Now: Formatting your exam, with Claude: one correction to send back\")",
    strip(f.line) === "Now: Formatting your exam, with Claude" && strip(c.line) === "Now: Formatting your exam, with Claude: one correction to send back" && strip(GLS.taskView("print", "v1").line) === "Next: Formatting your exam",
    `${strip(f.line)} | ${strip(c.line)}`);
  check("O1g the strip says done, now and next: Print file's strip marks Proof done and names Solutions and rubrics next; an exam from its own pages has no Author tasks; the question check off leaves it out",
    /class="done" data-task="proof"/.test(v5.strip) && /class="now" data-task="printfile"/.test(v5.strip) && /class="next after" data-task="solutions">Solutions and rubrics <em>next<\/em>/.test(v5.strip)
    && !/data-task="format"/.test(own.strip) && /class="now" data-task="proof"/.test(own.strip) && !/data-task="personal"/.test(off.strip));
  // F3 (18 December): every screen's line has one form: "Now: <task>", then ", with <chat assistant>", then ": <this round>";
  // a screen with no task: "Next: <task>"
  const NAMES = GLS.TASKS.map(t => t.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  const NOW = new RegExp(`^Now: (${NAMES})(, with [A-Z][^,:]*)?(: [a-z0-9][^:]*)?$`), NEXT = new RegExp(`^Next: (${NAMES})$`);
  const OPTS = [{}, { chat: "Claude" }, { correction: 1 }, { chat: "Gemini", correction: 2 }, { skip: ["format", "figures", "content"] }, { open: ["solutions"] }];
  const bad = [];
  for (const pg of Object.keys(GLS.PAGES)) for (const sc of [...GLS.TASKS.filter(t => t.page === pg && !t.work).flatMap(t => t.screens), ...(GLS.NO_TASK[pg] || [])])
    for (const o of OPTS) { const v = GLS.taskView(pg, sc, o), l = strip(v.line); if (!(v.task ? NOW : NEXT).test(l)) bad.push(`${pg}/${sc} ${JSON.stringify(o)}: "${l}"`); }
  check("F3 every screen's task line has the one form (\"Now: <task>[, with <chat assistant>][: <this round>]\", or \"Next: <task>\" before any task)", !bad.length, bad.slice(0, 4).join("; "));
  // F2 (18 December): no "(s)" in what GradeLoop shows or writes: a count says "1 thing" or "3 things" (GLW.count)
  const RX = /(?<=[\s>"'`(])([A-Za-z][A-Za-z-]*)\(s\)(?=[\s,:!?<"'`]|$)(?! \{)(?! =>)/g;
  const shipped = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) || /^gl_.*\.js$/.test(f) || ["HELP.md", "GRADESCOPE.md", "VERIFYING.md", "README.md"].includes(f));   // the help page shows the .md files
  const ess = shipped.flatMap(f => read(f).split("\n").flatMap((l, i) => [...l.matchAll(RX)].map(m => `${f}:${i + 1} "${m[0]}"`)));
  check("F2 no \"(s)\" in the shipped pages: every count reads \"1 thing\" or \"N things\"", !ess.length && /const count = \(n, one, many = one \+ "s"\) => `\$\{n\} \$\{\+n === 1 \? one : many\}`;/.test(read("gl_workspace.js")), ess.slice(0, 6).join("; "));
}

Promise.all(pending).then(report, e => { check("async checks", false, e && e.stack); report(); });
function report() {
let failed = 0;
for (const r of results) { if (!r.ok) failed++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`); }
console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
}
