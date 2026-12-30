// Check GradeLoop 1.4's authoring part from its modules and pages' source, with no browser (docs/RELEASE_NEXT_INTERFACE.md,
// revision 2, sections 2 and 4): P1 and P4 (the route decides where Continue goes; the intake page has Where am I?), P2
// (Level and the four protections, both ways), P3 (formulas typeset, display only), P5 (who solved and drafted, on the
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
  check("P1c0 version 1 certified, who grades not yet saved: still Bring in your exam (E106)", t.page === "GradeLoop_intake.html", JSON.stringify(t));
  { const rec = JSON.stringify({ version: 1, units: [{ n: 0, name: "Q1", points: 10 }, { n: 1, name: "Q2", points: 10 }] }), plan = g => JSON.stringify({ gradeloop_who_grades: 1, graders: g }); ex.dir("record").dir("v1").put("exam_record.json", rec);
    ex.dir("record").put("who_grades.json", plan({ q00: "" })); S = await W.examStatus(ex);
    check("P1c1 a plan that leaves a question out is not a plan", W.stepTarget(S, W.hereStep(S, S.path)).page === "GradeLoop_intake.html"); ex.dir("record").put("who_grades.json", plan({ q00: "", q01: "" })); }
  S = await W.examStatus(ex); t = W.stepTarget(S, W.hereStep(S, S.path)); n = await W.nextStep(ex);
  check("P1c version 1 certified and who grades saved: Continue goes straight to Proof on Print (E59)", t.page === "GradeLoop_print.html" && t.name === "Proof" && n.href === "GradeLoop_print.html" && n.name === "Proof", JSON.stringify(t));
  const au = examFolder("DEMO101_Author", filled()), SA = await W.examStatus(au), tA = W.stepTarget(SA, W.hereStep(SA, SA.path));
  check("P1d the Author route is unchanged: Hand out, on Print", SA.route === "author" && tA.page === "GradeLoop_print.html" && tA.name === "Hand out", JSON.stringify(tA));
  const zipScreen = read("GradeLoop_intake.html");
  check("P1e the zip screen has one way on, the page's own Continue, and no second link to Proof or Publish", !/toPrint/.test(zipScreen) && /id="zipNextHome"/.test(zipScreen) && /id="intakeNext"/.test(zipScreen) && /GLW\.continueBar\(el, root\)/.test(zipScreen));
  check("P1f the board's Continue and #stepNext carry data-gl-continue", /setAttribute\("data-gl-continue", B\.continueScreen\)/.test(read("GradeLoop_checkin.html")) && /sn\.setAttribute\("data-gl-continue"/.test(read("gl_workspace.js")));

  // ------------------------------------------------------------------ P4, E58: Where am I?
  check("P4 the intake page is one of GradeLoop's pages: Where am I? (here()), its step (author) and its data badge", W.PAGES.intake === "GradeLoop_intake.html" && W.PAGE_STEP["GradeLoop_intake.html"] === "author");
  const stages = html => [...html.matchAll(/<li class="glw-steph" data-gl-stage="([a-z]+)"(?: data-gl-here="true")?>([^<]+)<\/li>/g)].map(m => [m[1], m[2]]);
  const full = filled(c => { prepared(c); c.services.ai_grading = true; }), ex2 = examFolder("DEMO101_Full", full), S2 = await W.examStatus(ex2), st = stages(W.renderStatus(S2, null, true));
  check("E58a Where am I? lists the stages in the loop's order, Solutions and rubrics between Hand out and Submission",
    JSON.stringify(st.map(x => x[0])) === JSON.stringify(["checkin", "author", "solutions", "examday", "scan", "names", "reader", "grade", "return"]), JSON.stringify(st));
  check("E58b on the prepared route the author stage reads \"Hand out\", its step's name (E192); the solutions stage \"Solutions and rubrics\"; exactly one stage is here",
    st[1][1] === "Hand out" && st[2][1] === "Solutions and rubrics" && (W.renderStatus(S2, null, true).match(/data-gl-here="true"/g) || []).length === 1);

  // ------------------------------------------------------------------ P2, E53: Level and the protections
  const c2 = filled(); const P = C.PROTECTIONS.map(([k]) => k);
  const allOn = c => P.every(k => c.privacy[k] === true);
  let ok2 = c2.privacy.level === "maximum" && allOn(c2), d2 = [];
  for (const k of P) { const c = filled(); C.privacySwitch(c, k, false); if (!(c.privacy.level === "custom" && c.privacy[k] === false)) { ok2 = false; d2.push("off " + k); }
    C.privacySwitch(c, k, true); if (!(c.privacy.level === "maximum" && allOn(c))) { ok2 = false; d2.push("on " + k); } }
  check("P2a for each protection: switched off under Maximum gives Custom; switched back on gives Maximum", ok2, d2.join(", "));
  const c3 = filled(); c3.privacy.level = "custom"; C.privacySwitch(c3, P[0], false); C.privacySwitch(c3, P[0], true); C.settle(c3);
  check("P2b from Custom with three on, the fourth on gives Maximum, and settle keeps it", c3.privacy.level === "maximum");
  check("P2c the switches are drawn enabled under Maximum", !/disabled: max/.test(read("GradeLoop_checkin.html")) && /GLC\.privacySwitch\(C, p\.slice\(8\), v\)/.test(read("GradeLoop_checkin.html")));

  // ------------------------------------------------------------------ P3: formulas
  const h = GLI.mathHTML("Find $R_{\\text{eq}} = 2\\ \\Omega$ and $$x^2$$ & <b>");
  check("P3a GLI.mathHTML typesets $...$ and $$...$$ with KaTeX, escapes the rest, and leaves no raw $", (h.match(/class="katex"/g) || []).length === 2 && /&amp; &lt;b&gt;/.test(h) && !/\$/.test(h.replace(/<[^>]*>/g, "")));
  const ip = read("GradeLoop_intake.html");
  check("P3b the intake page links KaTeX's stylesheet and typesets the approval table, the units' labels and the gate's findings", /<link rel="stylesheet" href="lib\/katex\/katex\.min\.css">/.test(ip)
    && /<td>\$\{M\(fa\)\}\$\{other\}<\/td>/.test(ip) && /\$\{M\(i\.text\)\}/.test(ip) && /\$\{M\(gateText\(f\)\)\}<\/li>/.test(ip) && /\$\{M\(u\.label_generic\)\}/.test(ip));

  // ------------------------------------------------------------------ P5: who solved and drafted
  const gate = { kind: "A", units: [], stated_total: null, figures: [] };
  const draft = { labels: "generic", units: [], changes: [] };
  const v = await GLI.makeVersion({ draft, gate, ci: filled(prepared), files: {}, approval: { by: "A. Tester99", at: "2026-12-21T10:00:00Z", solved_by: "Claude", drafted_by: "Gemini" }, exam_id: "x99", made_by: { gradeloop: "test", fingerprint: "0".repeat(64) } });
  check("P5a the version records rubric_kind, and solved_by and drafted_by from the approval", v.record.rubric_kind === "A" && JSON.stringify(v.record.solved_by) === JSON.stringify({ name: "Claude", from: "approval" }) && JSON.stringify(v.record.drafted_by) === JSON.stringify({ name: "Gemini", from: "approval" }));
  check("P5b a folder with no check-in types Solved by and Drafted by on the approval screen, both required, with the reasons (from 1.5 the check-in asks, G16: tests/check_who_solved.js)", /id="solvedBy"/.test(ip) && /id="draftedBy"/.test(ip) && ip.includes("Say who solved the questions.") && ip.includes("Say who drafted the rubrics.") && /whoMissing\(\)\.length\) return;/.test(ip));

  // ------------------------------------------------------------------ P6: the agreement
  const cb = filled(c => { c.grading.ai = { service: "bedrock", region: "us-east-2", model: "us.anthropic.example-model" }; c.services.ai_grading = true; C.settle(c); });
  const L = C.agreementLines(cb).will.map(x => x.text), iSend = L.indexOf("Send answers, with no names, to Amazon Bedrock (us-east-2)."), iNever = L.indexOf("Never send cover pages, answers marked never send, or student names to an AI provider.");
  check("P6a GradeLoop will: the send line names the service and comes before \"Never send ...\"; the record line says what and where", iSend >= 0 && iNever > iSend
    && L.includes("Keep a record of use: record_of_use.html in the assessment folder, listing what was sent, to which AI provider, and when.") && !L.includes("Keep a record of use."), L.join(" | "));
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
    && /if \(INTAKE\) out\.version_fingerprint = KEPT && KEPT\.layout_inputs && KEPT\.layout_inputs\.version_fingerprint \|\| INTAKE\.fp;/.test(pp) && ["boxes_sha256", "roles_sha256", "references_sha256", "settings_sha256"].every(k => pp.includes("out." + k + " = "))
    && /layout: cfg\.layout, layout_code: cfg\.layout_code, layout_inputs: cfg\.layout_inputs/.test(pp) && !/sha\(new Uint8Array\(\[\.\.\.srcBytes, \.\.\.formulas/.test(pp));

  // ------------------------------------------------------------------ P7 (E61): model lists from the service
  const rp = read("GradeLoop_reader.html"), csp = (rp.match(/connect-src ([^;]+);/) || [])[1] || "";
  check("P7a the reader's security policy lists the three Bedrock list addresses, beside the runtime ones (outside item 7)",
    ["us-west-2", "us-east-1", "us-east-2"].every(r => csp.includes(`https://bedrock.${r}.amazonaws.com`) && csp.includes(`https://bedrock-runtime.${r}.amazonaws.com`)), csp);
  check("P7b the calls: the Anthropic API's /v1/models (pages by after_id) and Bedrock's system-defined inference profiles, keeping only us. profiles that are ACTIVE",
    rp.includes('"https://api.anthropic.com/v1/models?limit=1000"') && rp.includes("after_id=") && rp.includes("https://bedrock.${svc.region}.amazonaws.com/inference-profiles?typeEquals=SYSTEM_DEFINED&maxResults=1000")
    && rp.includes("ids.push(...bedrockProfiles(j));"));
  // F1 (reading 4): on the prepared route the check-in asks none of Rubric scoring, Solutions solved by, Rubric items
  // drafted by; on the Author route it still does; the page's rows follow these answers (data-show)
  {
    const mk = src => { const c = C.blank(); c.exam.source = src; c.grading.grade_in = "gradeloop"; c.services.grade = true; c.services.ai_solutions = true; c.services.ai_rubrics = true; return c; };
    const pr = mk("prepared_folder"), au = mk("author"), ck = read("GradeLoop_checkin.html");
    check("F1 the check-in does not ask Rubric scoring, Solutions solved by or Rubric items drafted by on the prepared route, and still asks them on the Author route",
      !C.show.scoring(pr) && !C.show.solutionsAsk(pr) && !C.show.rubricItemsAsk(pr) && C.show.scoring(au) && C.show.solutionsAsk(au) && C.show.rubricItemsAsk(au)
      && /<label for="g_score" data-show="scoring">[^<]*<\/label><select id="g_score" data-p="grading.scoring" data-show="scoring">/.test(ck)
      && /<label for="g_sol" data-show="solutionsAsk">/.test(ck) && /<select id="g_sol"[^>]*data-show="solutionsAsk"/.test(ck)
      && /<label for="g_rub" data-show="rubricItemsAsk">/.test(ck) && /<select id="g_rub"[^>]*data-show="rubricItemsAsk"/.test(ck));
    pr.grading.solutions_by = "Claude"; pr.grading.rubric_items_by = "Claude";
    check("F1 the two-chat clash is not raised on the prepared route, where the two are not asked",
      !C.problems(pr, "grading").some(x => x.path === "grading.rubric_items_by"));
  }
  // F5: the page's own parse of ListInferenceProfiles, run on the reply shape AWS documents (GET /inference-profiles)
  {
    const src = (rp.match(/function bedrockProfiles\(j\) \{[\s\S]*?\n\}/) || [""])[0], parse = src ? new Function(src + "; return bedrockProfiles;")() : null;
    const prof = (id, status = "ACTIVE", type = "SYSTEM_DEFINED") => ({ createdAt: "2026-11-01T00:00:00Z", description: "invented", inferenceProfileArn: `arn:aws:bedrock:us-west-2:999999999999:inference-profile/${id}`,
      inferenceProfileId: id, inferenceProfileName: "invented " + id, models: [{ modelArn: "arn:aws:bedrock:us-west-2::foundation-model/invented" }], status, type, updatedAt: "2026-11-02T00:00:00Z" });
    const reply = { inferenceProfileSummaries: [prof("us.anthropic.invented-one-v1"), prof("us.anthropic.invented-two-v1"), prof("eu.anthropic.invented-one-v1"),
      prof("us.anthropic.invented-old-v1", "LEGACY"), prof("us.anthropic.invented-app-v1", "ACTIVE", "APPLICATION"), { ...prof("us.anthropic.invented-arn-v1"), inferenceProfileId: undefined }], nextToken: "invented-token" };
    const got = parse ? parse(reply) : null;
    check("F5 the reader parses ListInferenceProfiles' documented reply to its entries: the us. ACTIVE system-defined profiles, each by its ID (from the ARN when the ID is missing); nothing for an empty reply",
      JSON.stringify(got) === JSON.stringify(["us.anthropic.invented-one-v1", "us.anthropic.invented-two-v1", "us.anthropic.invented-arn-v1"]) && parse && parse({}).length === 0 && parse(null).length === 0, JSON.stringify(got));
    check("F5 each menu entry carries its ID as value and text, and an empty ID is never an entry (reader and check-in)",
      rp.includes('list.filter(id => String(id || "").trim()).map(id => `<option value="${esc(id)}">${esc(id)}</option>`)') && read("GradeLoop_checkin.html").includes('ids.filter(id => String(id || "").trim()).map(id => `<option value="${esc(id)}">${esc(id)}</option>`)'));
  }
  check("P7c the list beside the typed box (#model stays an input), data-from service or fallback, and the line when the list cannot be had",
    /<input type="text" id="model" class="svcPick" style="width:100%" list="modelList"><datalist id="modelList" data-from="fallback"><\/datalist>/.test(rp)
    && rp.includes('"Could not get the AI provider\'s list; showing GradeLoop\'s own list."') && rp.includes('localStorage.setItem("gradeloop.models." + svc.prov'));
  check("P7d the check-in offers the last list fetched in this browser, or GradeLoop's own, beside each typed model box",
    /list="ciModels_\$\{esc\(x\.service\)\}"/.test(read("GradeLoop_checkin.html")) && /localStorage\.getItem\("gradeloop\.models\." \+ v\)/.test(read("GradeLoop_checkin.html")));
  // ------------------------------------------------------------------ P8: HELP, choosing an AI provider; G10's prices
  const help = read("HELP.md"), sec = help.slice(help.indexOf("## Choosing an AI provider"), help.indexOf("## AI assistance"));
  const dated = new Set(), links = [...sec.matchAll(/\[[^\]]+\]\((https:[^)]+)\)( \(checked \d{1,2} [A-Z][a-z]+ \d{4}\))?/g)];
  check("P8 HELP has \"Choosing an AI provider\" (help.html#choosing-an-ai-provider): what each provider is, who pays, what is sent with no names; setup and pricing only as links, each address dated; no price in $",
    sec.length > 200 && /Anthropic API/.test(sec) && /Amazon Bedrock/.test(sec) && /pays/.test(sec) && /no names/.test(sec) && links.length >= 4 && links.forEach(m => m[2] && dated.add(m[1])) === undefined && links.every(m => dated.has(m[1])) && !/\$\s?\d/.test(sec), sec.slice(0, 80));
  const GLP = require(path.join(ROOT, "gl_prices.js"));
  check("G10a gl_prices.js: every price has checked and source; it is one of GradeLoop's own files", Object.values(GLP.PRICES).every(v => Object.values(v).every(e => e.checked && /^https:/.test(e.source)))
    && JSON.parse(read("gl_files.json")).includes("gl_prices.js") && GLP.price("anthropic", "claude-opus-5-5") && !GLP.price("bedrock", "us.example"));
  { const wt = require(path.join(ROOT, "gl_workspace.js")).workText, want = { "GradeLoop checks it and keeps a copy in this exam's folder.": "GradeLoop checks it and keeps a copy in this assignment's folder.", "Reading the assessment folder\u2026": "Reading the assessment folder\u2026", "GradeLoop Typeset": "GradeLoop: Publish", "The exam": "The assignment", "Your exam": "Your assignment", "Assessments in GradeLoop": "Assessments in GradeLoop", "Homework 1 | GradeLoop Typeset": "Homework 1 | GradeLoop: Publish",
      "not changed: 3 no exam.": "not changed: 3 not handed in.", "Nothing is sent. Required unless you switch it off there.": "Nothing is sent. Always on for a homework or lab.", "(it holds this exam's questions)": "(it holds this assignment's questions)" };
    check("G14w an assignment's words for the lines of 26 December, 21:50; each old line is still what an exam's page says", Object.entries(want).every(([a, b]) => wt(a) === b) && /keeps a copy in this exam's folder/.test(read("GradeLoop_intake.html")) && /Required unless you switch it off there\./.test(read("GradeLoop_reader.html")) && /<title>GradeLoop Typeset<\/title>/.test(read("GradeLoop_print.html")) && /it holds this exam's questions/.test(read("GradeLoop_print.html")), Object.keys(want).map(wt)); }
  { // each sentence is read from the source, so that a change there is seen here; an exam shows it as it stands
    const src = ["GradeLoop_intake.html", "gl_intake.js", "gl_record_of_use.js"].map(read).join("\n"), wt = require(path.join(ROOT, "gl_workspace.js")).workText, Z = [
      ["Continue: Your exam's zip", "Continue: Your assignment's zip"], ["Continue: your exam's zip", "Continue: your assignment's zip"], ["Your exam's zip", "Your assignment's zip"],
      ["Keep this zip in place of your prepared folder: it holds your exam as it now stands, with the print record, so you can pick it up again without going through the steps again. ", "Keep this zip in place of your prepared folder: it holds your assignment as it now stands, with the record of what you published, once you have published it, so you can pick it up again without going through the steps again. "],
      ["Press Save your exam's zip.", "Press Save your assignment's zip."], ["Save your exam's zip", "Save your assignment's zip"],
      ["It holds your files, GradeLoop's records about this exam and booklet codes; never anything about a student.", "It holds your files and GradeLoop's records about this assignment; never anything about a student."],
      [" is in your downloads, but GradeLoop could not record it in the assessment folder (", " is in your downloads, but GradeLoop could not record it in the assessment folder ("], ["). Press Save your exam's zip again.", "). Press Save your assignment's zip again."],
      ["This zip is for another exam.", "This zip is for another assignment."], ["This is not the last version GradeLoop gave you for this exam: it is version ", "This is not the last version GradeLoop gave you for this assignment: it is version "], ["This is the exam GradeLoop gave you, unchanged.", "This is the assignment GradeLoop gave you, unchanged."],
      ["This assessment folder already holds an assessment. Check in another assessment, then choose this zip there to take it in as a new prepared folder.", "This assessment folder already holds an assessment. Check in another assessment, then choose this zip there to take it in as a new prepared folder."],
      ["The zip holds your exam, solutions and rubric as they now stand", "The zip holds your assignment, solutions and rubric as they now stand"], ["GradeLoop's records about this exam: the check,", "GradeLoop's records about this assignment: the check,"], ["the approval and the print record.", "the approval and, once you have published it, the record of what you published."], ["GradeLoop checks the zip's own exam, solutions and rubric again, as it checked your folder.", "GradeLoop checks the zip's own assignment, solutions and rubric again, as it checked your folder."],
      ["it is written from a fixed list, never by copying the assessment folder.", "it is written from a fixed list, never by copying the assessment folder."], ["against the last version it gave you for this exam.", "against the last version it gave you for this assignment."],
      ["Also attach this exam's zip, ", "Also attach this assignment's zip, "], ["A newer one: Bring in your exam, Save your exam's zip.", "A newer one: Bring in your assignment, Save your assignment's zip."],
      ["Also attach this exam's zip: on Bring in your exam, press Save your exam's zip, then attach the file (usually in Downloads). It holds no student data.", "Also attach this assignment's zip: on Bring in your assignment, press Save your assignment's zip, then attach the file (usually in Downloads). It holds no student data."]], bad = Z.filter(([a, b]) => !src.includes(a) || wt(a) !== b);
    check("G14z the zip GradeLoop gives back: on a homework or a lab, the coordinator's words in all twelve rows, and under What happens and why; on an exam, the sentences as they were", !bad.length, bad.map(([a]) => [src.includes(a), wt(a)])); }
  { const C = require(path.join(ROOT, "gl_checkin.js")), all = Object.entries(C.MODELS).filter(([s]) => GLP.PRICES[s]), b = GLP.price("bedrock", C.MODELS.bedrock);
    check("G10b every model the check-in offers has a price, so AI assistance can name a cost; Bedrock's is the one for a US geographic profile", all.length === 2 && all.every(([s, m]) => GLP.price(s, m)) && b.input_per_mtok === 5.5 && b.output_per_mtok === 27.5 && b.source === GLP.PRICE_PAGE.bedrock, C.MODELS); }

  // ------------------------------------------------------------------ G6, G9 (from the pages' source; walked by the Certifier)
  const ret = read("GradeLoop_return.html"), gr = read("GradeLoop_grade.html");
  check("G6 Return stops with answers not graded: return-stop, #returnStop's words, Go back and grade as the main button, Make them anyway recorded in return\\return_record.json, the heading partly graded",
    /<section id="retStop" class="hide" data-gl-screen="return-stop">/.test(ret) && ret.includes("not graded yet: ${waiting}. The usual path is to grade them first.") && /<button type="button" id="goGrade" data-gl-primary>Go back and grade<\/button>/.test(ret)
    && /id="makeAnyway">Make them anyway<\/button>/.test(ret) && /PARTLY = \{ partly: true, ungraded, by, at: new Date\(\)\.toISOString\(\) \}/.test(ret) && ret.includes('"return_record.json"') && ret.includes("returns made (partly graded)"));
  check("G9 every approval in Grade is appended to the rubric's history, never overwritten",
    /rec\.history = \[\.\.\.\(Array\.isArray\(e\.old && e\.old\.history\) \? e\.old\.history : \[\]\), \{ status: "approved", by, at: now \}\]/.test(gr));

  const bad = results.filter(r => !r.ok);
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`);
  console.log(bad.length ? `FAIL (${bad.length} of ${results.length} checks failed)` : `PASS (${results.length} checks)`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e.stack || e)); process.exit(1); });
