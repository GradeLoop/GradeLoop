// Check GradeLoop 1.4's authoring part from its modules and pages' source, with no browser (docs/RELEASE_NEXT_INTERFACE.md,
// revision 2, sections 2 and 4): P1 and P4 (the route decides where Continue goes; the intake page has Where am I?), P2
// (Level and the five protections, both ways), P3 (formulas typeset, display only), P5 (who solved and drafted, on the
// approval), P6 (the agreement's words), P9 (the approver's name from the check-in), P10 (the layout code's inputs) and
// E58 (the solutions stage in Where am I?).
//
//   cd <the GradeLoop folder>
//   node tests/check_release_14.js
//
// Needs Node 18 or later. Invented exams only; folder handles are an in-memory stand-in. It ends with PASS or FAIL,
// one line per check. Planted faults it must catch: Continue opening Print on a prepared folder before version 1 is
// certified (P1a); the panel without its solutions stage (E58a); Level left at Maximum after a switch is turned off (P2a).
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const W = require(path.join(ROOT, "gl_workspace.js")), C = require(path.join(ROOT, "gl_checkin.js")), GLI = require(path.join(ROOT, "gl_intake.js"));
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const results = [], check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const sha = t => crypto.createHash("sha256").update(t, "utf8").digest("hex");

class Dir {
  constructor(name) { this.name = name; this.kind = "directory"; this.items = new Map(); }
  dir(n) { if (!this.items.has(n)) this.items.set(n, new Dir(n)); return this.items.get(n); }
  put(n, text, at = 1) { this.items.set(n, { kind: "file", name: n, text, at }); return this; }
  async *entries() { for (const [k, v] of this.items) yield [k, v.kind === "directory" ? v : { kind: "file", name: k }]; }
  async *keys() { yield* this.items.keys(); }
  async getDirectoryHandle(n, o = {}) { const x = this.items.get(n); if (x && x.kind === "directory") return x; if (o.create) return this.dir(n); throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); }
  async getFileHandle(n) { const x = this.items.get(n); if (!x || x.kind !== "file") throw Object.assign(new Error("NotFound"), { name: "NotFoundError" });
    return { kind: "file", name: n, getFile: async () => ({ name: n, lastModified: x.at, text: async () => x.text, arrayBuffer: async () => new TextEncoder().encode(x.text).buffer }) }; }
}
function filled(f) {
  const c = C.blank();
  Object.assign(c.persona, { name: "A. Tester99", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas" });
  Object.assign(c.exam, { course: "DEMO 101", term: "Winter 2027", title: "Final Exam", folder_name: "DEMO101_FinalExam_WQ2027" });
  Object.assign(c.exam.printing, { students: 40, extra_copies: 2 });
  if (f) f(c);
  return C.fillDefaults(C.settle(c));
}
function examFolder(name, c) {
  const d = new Dir(name); d.dir("author"); d.dir("scans"); d.dir("classlist");
  const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = C.agreementHTML(c, sig); c.agreement = { ...sig, sha256: sha(html) }; d.put("agreement.html", html);
  d.put("checkin.json", JSON.stringify(c), 5);
  return d;
}
const prepared = c => { c.exam.source = "prepared_folder"; };

(async () => {
  // ------------------------------------------------------------------ P1, E59: the route decides where Continue goes
  const ex = examFolder("DEMO101_Prepared", filled(prepared));
  let S = await W.examStatus(ex), at = W.hereStep(S, S.path), t = W.stepTarget(S, at), n = await W.nextStep(ex), B = C.board(JSON.parse(await (await (await ex.getFileHandle("checkin.json")).getFile()).text()), S);
  check("P1a a prepared folder with no version: the board, Where am I?'s link and #stepNext all go to Bring in your exam, an intake- screen",
    S.route === "prepared_folder" && at === "author" && t.page === "GradeLoop_intake.html" && /^intake-/.test(t.screen) && n.href === "GradeLoop_intake.html"
    && B.page === "GradeLoop_intake.html" && B.continueName === "Bring in your exam" && /^intake-/.test(B.continueScreen) && /href="GradeLoop_intake\.html"/.test(W.hereLine(S)), JSON.stringify({ at, t, B: [B.page, B.continueName] }));
  ex.dir("record").dir("v1").put("exam_record.json", JSON.stringify({ version: 1 }));
  ex.dir("record").put("certifications.json", JSON.stringify({ runs: [{ version: 1, ok: false }] }));
  S = await W.examStatus(ex); t = W.stepTarget(S, W.hereStep(S, S.path));
  check("P1b version 1 whose last check failed: still Bring in your exam (nothing goes to Proof)", t.page === "GradeLoop_intake.html", JSON.stringify(t));
  ex.dir("record").put("certifications.json", JSON.stringify({ runs: [{ version: 1, ok: false }, { version: 1, ok: true }] }));
  S = await W.examStatus(ex); t = W.stepTarget(S, W.hereStep(S, S.path)); n = await W.nextStep(ex);
  check("P1c version 1 certified: Continue goes straight to Proof on Print (E59)", t.page === "GradeLoop_print.html" && t.name === "Proof" && n.href === "GradeLoop_print.html" && n.name === "Proof", JSON.stringify(t));
  const au = examFolder("DEMO101_Author", filled()), SA = await W.examStatus(au), tA = W.stepTarget(SA, W.hereStep(SA, SA.path));
  check("P1d the Author route is unchanged: Author and Print, on Print", SA.route === "author" && tA.page === "GradeLoop_print.html" && tA.name === "Author and Print", JSON.stringify(tA));
  const zipScreen = read("GradeLoop_intake.html");
  check("P1e the zip screen has the way on: Go on to Proof (#toPrint), and the intake page has its own Continue", /<a id="toPrint" href="GradeLoop_print\.html">Go on to Proof<\/a>/.test(zipScreen) && /id="intakeNext"/.test(zipScreen) && /GLW\.continueBar\(el, root\)/.test(zipScreen));
  check("P1f the board's Continue and #stepNext carry data-gl-continue", /setAttribute\("data-gl-continue", B\.continueScreen\)/.test(read("GradeLoop_checkin.html")) && /sn\.setAttribute\("data-gl-continue"/.test(read("gl_workspace.js")));

  // ------------------------------------------------------------------ P4, E58: Where am I?
  check("P4 the intake page is one of GradeLoop's pages: Where am I? (here()), its step (author) and its data badge", W.PAGES.intake === "GradeLoop_intake.html" && W.PAGE_STEP["GradeLoop_intake.html"] === "author");
  const stages = html => [...html.matchAll(/<li class="glw-steph" data-gl-stage="([a-z]+)"(?: data-gl-here="true")?>([^<]+)<\/li>/g)].map(m => [m[1], m[2]]);
  const full = filled(c => { prepared(c); c.services.ai_grading = true; }), ex2 = examFolder("DEMO101_Full", full), S2 = await W.examStatus(ex2), st = stages(W.renderStatus(S2, null, true));
  check("E58a Where am I? lists the stages in the loop's order, Solutions and rubrics between Author and Print and Exam day",
    JSON.stringify(st.map(x => x[0])) === JSON.stringify(["checkin", "author", "solutions", "examday", "scan", "names", "reader", "grade", "return"]), JSON.stringify(st));
  check("E58b on the prepared route the author stage reads \"Bring in your exam and Print\"; the solutions stage \"Solutions and rubrics\"; exactly one stage is here",
    st[1][1] === "Bring in your exam and Print" && st[2][1] === "Solutions and rubrics" && (W.renderStatus(S2, null, true).match(/data-gl-here="true"/g) || []).length === 1);

  // ------------------------------------------------------------------ P2, E53: Level and the protections
  const c2 = filled(); const P = C.PROTECTIONS.map(([k]) => k);
  const allOn = c => P.every(k => c.privacy[k] === true);
  let ok2 = c2.privacy.level === "maximum" && allOn(c2), d2 = [];
  for (const k of P) { const c = filled(); C.privacySwitch(c, k, false); if (!(c.privacy.level === "custom" && c.privacy[k] === false)) { ok2 = false; d2.push("off " + k); }
    C.privacySwitch(c, k, true); if (!(c.privacy.level === "maximum" && allOn(c))) { ok2 = false; d2.push("on " + k); } }
  check("P2a for each protection: switched off under Maximum gives Custom; switched back on gives Maximum", ok2, d2.join(", "));
  const c3 = filled(); c3.privacy.level = "custom"; C.privacySwitch(c3, P[0], false); C.privacySwitch(c3, P[0], true); C.settle(c3);
  check("P2b from Custom with four on, the fifth on gives Maximum, and settle keeps it", c3.privacy.level === "maximum");
  check("P2c the switches are drawn enabled under Maximum", !/disabled: max/.test(read("GradeLoop_checkin.html")) && /GLC\.privacySwitch\(C, p\.slice\(8\), v\)/.test(read("GradeLoop_checkin.html")));

  // ------------------------------------------------------------------ P3: formulas
  const h = GLI.mathHTML("Find $R_{\\text{eq}} = 2\\ \\Omega$ and $$x^2$$ & <b>");
  check("P3a GLI.mathHTML typesets $...$ and $$...$$ with KaTeX, escapes the rest, and leaves no raw $", (h.match(/class="katex"/g) || []).length === 2 && /&amp; &lt;b&gt;/.test(h) && !/\$/.test(h.replace(/<[^>]*>/g, "")));
  const ip = read("GradeLoop_intake.html");
  check("P3b the intake page links KaTeX's stylesheet and typesets the approval table, the units' labels and the gate's findings", /<link rel="stylesheet" href="lib\/katex\/katex\.min\.css">/.test(ip)
    && /<td>\$\{M\(fa\)\}\$\{other\}<\/td>/.test(ip) && /\$\{M\(i\.text\)\}/.test(ip) && /\$\{M\(f\.text\)\}<\/li>/.test(ip) && /\$\{M\(u\.label_generic\)\}/.test(ip));

  // ------------------------------------------------------------------ P5: who solved and drafted
  const gate = { kind: "A", units: [], stated_total: null, figures: [] };
  const draft = { labels: "generic", units: [], changes: [] };
  const v = await GLI.makeVersion({ draft, gate, ci: filled(prepared), files: {}, approval: { by: "A. Tester99", at: "2026-12-21T10:00:00Z", solved_by: "Claude", drafted_by: "Gemini" }, exam_id: "x99", made_by: { gradeloop: "test", fingerprint: "0".repeat(64) } });
  check("P5a the version records rubric_kind, and solved_by and drafted_by from the approval", v.record.rubric_kind === "A" && JSON.stringify(v.record.solved_by) === JSON.stringify({ name: "Claude", from: "approval" }) && JSON.stringify(v.record.drafted_by) === JSON.stringify({ name: "Gemini", from: "approval" }));
  check("P5b the approval screen asks Solved by and Drafted by, both required, with the reasons", /id="solvedBy"/.test(ip) && /id="draftedBy"/.test(ip) && ip.includes("Say who solved the questions.") && ip.includes("Say who drafted the rubrics.") && /whoMissing\(\)\.length\) return;/.test(ip));

  // ------------------------------------------------------------------ P6: the agreement
  const cb = filled(c => { c.grading.ai = { service: "bedrock", region: "us-east-2", model: "us.anthropic.example-model" }; c.services.ai_grading = true; C.settle(c); });
  const L = C.agreementLines(cb).will.map(x => x.text), iSend = L.indexOf("Send answers, with no names, to Amazon Bedrock (us-east-2)."), iNever = L.indexOf("Never send cover pages, answers marked never send, or student names to an AI service.");
  check("P6a GradeLoop will: the send line names the service and comes before \"Never send ...\"; the record line says what and where", iSend >= 0 && iNever > iSend
    && L.includes("Keep a record of use: record_of_use.html in the exam folder, listing what was sent, to which service, and when.") && !L.includes("Keep a record of use."), L.join(" | "));
  const ck = read("GradeLoop_checkin.html");
  check("P6b the reminder at the top and an id for every line", ck.includes('<p id="agreementReminder" class="lead"><b>Check every line and change what is wrong.</b></p>') && /<li id="agreeLine-\$\{\+\+nLine\}"/.test(ck));
  const served = fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).filter(f => /service contract/i.test(read(f)));
  check("P6c one name, agreement: no served page or script says \"service contract\"; the four phrases are in place", !served.length && ck.includes(">Update the agreement</button>") && ck.includes("<summary>Your agreement</summary>")
    && ck.includes(">Open the signed agreement</button>") && W.offLine("grade").startsWith("Grade is not part of this exam's agreement."), served.join(", "));

  // ------------------------------------------------------------------ P9: the name, once
  check("P9 the approver's name comes from the check-in, read-only, on the intake, Print and Grade", /\$\("intakeBy"\)\.readOnly = true; \$\("intakeBy"\)\.setAttribute\("data-from", "checkin"\)/.test(ip)
    && /GLW\.nameFromCheckin\(\$\("f_by"\)/.test(read("GradeLoop_print.html")) && /GLW\.nameFromCheckin\(\$\("rBy"\)/.test(read("GradeLoop_grade.html"))
    && /el\.readOnly = true; el\.setAttribute\("data-from", "checkin"\)/.test(read("gl_workspace.js")));

  // ------------------------------------------------------------------ P10: the layout code
  const pp = read("GradeLoop_print.html");
  check("P10 the layout code is the SHA-256 of its recorded inputs, never of a saved file's bytes; the page codes carry its first 8 letters", /const layout = await shaText\(JSON\.stringify\(layout_inputs\)\), layout_code = layout\.slice\(0, 8\)\.toUpperCase\(\)/.test(pp)
    && /if \(INTAKE\) out\.version_fingerprint = INTAKE\.fp;/.test(pp) && ["boxes_sha256", "roles_sha256", "references_sha256", "settings_sha256"].every(k => pp.includes("out." + k + " = "))
    && /layout: cfg\.layout, layout_code: cfg\.layout_code, layout_inputs: cfg\.layout_inputs/.test(pp) && !/sha\(new Uint8Array\(\[\.\.\.srcBytes, \.\.\.formulas/.test(pp));

  const bad = results.filter(r => !r.ok);
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`);
  console.log(bad.length ? `FAIL (${bad.length} of ${results.length} checks failed)` : `PASS (${results.length} checks)`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e.stack || e)); process.exit(1); });
