// GradeLoop: the step pages' required actions and fields, in one table (work order of 16 December 2026, 22:00, phase 2b).
//
// For every step page: each required action (a button, field or tick the person must act on before the step can go on),
// and each field. For each: whether it is red until done, then green (and, for a button, grey with one line saying what
// comes first); where its value comes from for an exam made through the check-in (a checkin.json field), or why it is
// asked on the page. docs\STEP_PAGES_INVENTORY.md is made from this table (node tools/make_step_inventory.js); the
// test tests\check_step_pages.js walks it.
//
// Red, green, grey (the work order's terms): red ("need") = required and possible now; green ("isdone") = done;
// grey = not possible yet. A page states its facts (named true or false) and GLS.paint colours every action from them.
// Prefill, never decide (design phase 2, rule 3): GLS.prefill gives each field the check-in's value; the person still
// presses every button and signs every sign-off. Nothing here writes to checkin.json.
// Runs in a browser (window.GLS) and in Node (module.exports), unchanged.
"use strict";
(function (root) {
  const GLR = root.GLR || (typeof require === "function" ? require("./gl_record_of_use.js") : null);
  const GLC = root.GLC || (typeof require === "function" ? require("./gl_checkin.js") : null);

  const PAGES = { print: "GradeLoop_print.html", scan: "GradeLoop_scan_in.html", match: "GradeLoop_match.html", names: "GradeLoop_names.html",
    reader: "GradeLoop_reader.html", grade: "GradeLoop_grade.html", ret: "GradeLoop_return.html" };
  const PAGE_TITLE = { print: "Typeset", scan: "Sort and match", match: "Name kept exams", names: "Check for names",
    reader: "AI assistance", grade: "Grade", ret: "Return" };   // the steps have names, not numbers (1.2)

  // One row per required action or field.
  //   page, step: where it is; id: the element's id (a row's element carries data-req="<id>" instead, marked row:true);
  //   kind: "action" (a button or tick the person presses) or "field" (a value the person types or chooses);
  //   label: its words on the page;
  //   red: true when it is red until done, then green; for an action, ready (facts that make it possible; grey before,
  //        with the line why) and done (the fact that makes it green);
  //   from: the checkin.json field it is prefilled from, or asked: why it is asked here.
  const A = (page, step, id, label, ready, why, done, extra = {}) => ({ page, step, id, kind: "action", label, red: true, ready, why, done, ...extra });
  const F = (page, step, id, label, red, src, extra = {}) => ({ page, step, id, kind: "field", label, red: !!red, done: red ? "f_" + id : null, ready: [], why: "", ...src, ...extra });
  const from = p => ({ from: p }), asked = r => ({ asked: r });

  // the gate after scan-in (addendum 18, S4; rulings register E3): every later step's line while the stage is not approved
  // S6: the solutions and rubrics are needed before any AI assistance or grading, never before reading (OCR) or Check for names
  const SOLUTIONS_WHY = "The AI's suggested scores and grading need the approved solutions and rubrics: approve them first, in Grade.";
  const INVENTORY = [
    // ---------------------------------------------------------------- 1 Typeset
    A("print", "Formatting your exam", "s0Add", "Add your exam files", [], "", "examFile", from("exam.file")),
    A("print", "Formatting your exam", "s0Box", "Box the figures", ["examPdf"], "First add your exam as a PDF: GradeLoop cuts the figures out of it.", "figuresDone", from("exam.figures")),
    A("print", "Formatting your exam", "s0None", "My exam has no figures", [], "", "figuresDone", from("exam.figures")),
    A("print", "Formatting your exam", "s0Copy", "Copy the prompt", ["figuresDone"], "First box the figures, or press My exam has no figures.", "promptCopied", asked("the prompt carries this exam's figures, known only after the figures step")),
    F("print", "Formatting your exam", "aPasteText", "Your chat assistant's whole reply", true, asked("the chat assistant's reply exists only after the chat (design phase 2: what is still asked)")),
    A("print", "Formatting your exam", "aPasteSave", "Save it in the author folder and read it", ["pasted"], "First paste your chat assistant's whole reply in the box above.", "saved", asked("the reply is pasted here")),
    F("print", "Marking the figures", "fsAll", "I went through every page of my exam, and every figure in it has a rectangle", true, asked("only you can see every figure in your exam")),
    A("print", "Marking the figures", "fsUse", "Use these figures", ["figsNoBlue", "figsAny", "figsMarked", "figsTicked"], "First mark every figure listed in red, and tick the box above.", "figsUsed",
      { whys: { figsNoBlue: "The blue rectangle has no question yet: type its question and press Add a figure, or remove it.", figsAny: "Your check-in says this exam has figures; none is boxed yet." }, ...asked("you box the figures here") }),
    F("print", "Checking every question", "a_by", "Content checked by (your name)", true, from("persona.name")),
    A("print", "Checking every question", "aGo", "Approve the content and continue", ["contentBy"], "First type your name above.", "contentApproved", asked("a sign-off: pressed by the person (design phase 2, rule 3)")),
    A("print", "Proof: the page check", "toConfirm", "Continue", [], "", "confirmOpen", asked("moves on once the exam pages pass the check")),
    F("print", "Proof: Confirm", "f_title", "Exam title, as printed", true, from("exam.title")),
    F("print", "Proof: Confirm", "f_course", "Course", true, from("exam.course")),
    F("print", "Proof: Confirm", "f_term", "Term", true, from("exam.term")),
    F("print", "Proof: Confirm", "f_code", "Exam code", true, from("exam.course and exam.title (derived, as Print 1.1 derives it)")),
    F("print", "Proof: Confirm", "f_n", "Booklets to print", true, from("exam.printing.booklets")),
    F("print", "Proof: Confirm", "f_instr", "Instructions on page 2", false, asked("the check-in does not ask for the instructions to students; Print asks, as in 1.1 (ruling of 16 December, 05:48)")),
    F("print", "Proof: Confirm", "f_statement", "Statement on page 2, signed by the student", false, from("exam.page2.signed_statement")),
    F("print", "Proof: Confirm", "f_scratch", "Add a scratch page at the end", false, from("exam.page2.scratch_page")),
    A("print", "Proof: Confirm", "toProof", "Make the proof", ["fieldsReady"], "First turn every field above green.", "proofMade", asked("moves on once every field is green")),
    A("print", "Checking questions for personal information", "qCopy", "Copy the prompt", ["checkOn"], "Your check-in turned the question check off.", "qCopied", from("privacy.check_questions")),
    F("print", "Checking questions for personal information", "qReply", "The chat assistant's whole reply", true, asked("the chat assistant's reply exists only after the chat")),
    A("print", "Checking questions for personal information", "qRead", "Read the reply", ["qPasted"], "First paste the chat assistant's whole reply above.", "qReplyRead", asked("the reply is pasted here")),
    F("print", "Checking questions for personal information", "q_by", "Questions checked by (your name)", true, from("persona.name")),
    A("print", "Checking questions for personal information", "qSign", "Sign off and save", ["qDecided", "qBy"], "First choose a decision for every flagged question, and type your name.", "qSigned", asked("a sign-off: pressed by the person")),
    A("print", "Checking questions for personal information", "qProof", "Continue", ["qGateOk"], "First sign off the questions above.", "qContinued", asked("moves on, to Proof, once the questions are signed off (E11)")),
    F("print", "Proof", "f_by", "Print file approved by (your name)", true, from("persona.name")),
    A("print", "Proof", "approve", "Approve and make the print file", ["fBy"], "First type your name above.", "printMade", asked("a sign-off: pressed by the person")),
    F("print", "Publish", "p_by", "Published by (your name)", true, from("persona.name")),
    A("print", "Publish", "publish", "Publish", ["pBy"], "First type your name above.", "published", asked("a sign-off: pressed by the person")),
    A("print", "Print file", "stepNext", "Continue: Exam day", [], "", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 2 Sort and match
    A("scan", "1 Start", "start", "Start", ["inputsReady"], "First put the class list in the classlist folder and the scanner's PDFs in the scans folder.", "started", asked("the class list and the scans exist only after the exam")),
    A("scan", "1 Start", "lmsGo", "Make the class list", ["exportChosen"], "First choose the export from your learning system.", "lmsMade", asked("the export comes from your learning system")),
    A("scan", "3 Your calls", "voidAll", "Void all ticked", [], "", "voided", asked("which booklets are void is your call")),
    A("scan", "3 Your calls", "okCall", "Confirm this student", ["studentPicked"], "First type part of the student's name or number, and pick the student.", "confirmed", { row: true, ...asked("which student wrote a booklet is known only from its front page") }),
    A("scan", "3 Your calls", "confirmCalls", "Confirm these calls and write", [], "", "written", asked("your calls are made here")),
    A("scan", "4 Done", "routeGL", "In GradeLoop", [], "", "routeChosen", from("grading.grade_in")),
    A("scan", "4 Done", "routeGS", "In Gradescope", [], "", "routeChosen", from("grading.grade_in")),
    A("scan", "4 Done", "mkGrading", "Make the grading folder", [], "", "gradingMade", asked("made once the calls are written")),
    A("scan", "4 Done", "mkGS", "Make the Gradescope files", [], "", "gsMade", asked("made once the calls are written")),
    A("scan", "4 Done", "stepNext", "Continue: <next step>", ["routeMade"], "First make the grading folder, or the Gradescope files.", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 2b Name kept exams
    A("match", "Name kept exams", "okKept", "Confirm", ["studentPicked"], "First type part of the student's name or number, and pick the student.", "confirmed", { row: true, ...asked("the name is read from the front page here") }),
    A("match", "Name kept exams", "stepNext", "Continue: <next step>", [], "", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 3 Check for names
    F("names", "Check for names", "gate", "Check for names before anything is sent", false, from("privacy.names_check")),
    A("names", "Check for names", "gateConfirm", "Confirm: Off, as your check-in says", [], "", "gateSaved", from("privacy.names_check")),
    A("names", "Check every answer", "goLocal", "Check every answer on this computer", ["gateOn"], "The check is switched off. Switch it On to check the answers.", "allChecked", asked("runs on this computer, on the answers")),
    A("names", "Check every answer", "stepNext", "Continue: <next step>", ["namesDone"], "First check every answer, or switch the check off.", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 4 AI assistance
    F("reader", "The AI provider", "prov", "AI provider", false, from("grading.ai.service")),
    F("reader", "The AI provider", "region", "AWS region", false, from("grading.ai.region")),
    F("reader", "The AI provider", "model", "Model ID", true, from("grading.ai.model")),
    F("reader", "The AI provider", "key", "API key", true, asked("the key is asked every session and never saved, by design")),
    A("reader", "The questions", "qTick", "The question's tick", [], "", "ticked", { row: true, ...asked("you choose the questions here") }),
    A("reader", "The questions", "goRead", "Read the handwriting (OCR) of the ticked questions", ["keyIn", "ticked"], "First paste your API key above, and tick the questions.", "readDone", asked("you choose the questions here")),
    A("reader", "The questions", "goSuggest", "Suggest rubric items (AI assistance) for the ticked questions", ["solutionsOk", "keyIn", "ticked"], "First paste your API key above, and tick the questions.", "suggestDone", { whys: { solutionsOk: SOLUTIONS_WHY }, ...from("services.ai_grading") }),
    F("reader", "Confirm", "cOk", "I have read the prompt and what will be sent", true, asked("a confirmation: ticked by the person each time")),
    A("reader", "Confirm", "send", "Send", ["sendOk", "cOk", "listReady"], "First tick the box above.", "sent", { whys: { sendOk: SOLUTIONS_WHY }, ...asked("pressed by the person") }),
    A("reader", "The questions", "stepNext", "Continue: <next step>", [], "", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 5 Grade
    F("grade", "Open", "grader", "Your name", true, from("persona.name")),
    F("grade", "Rubrics for the whole exam", "exWho1", "Which chat assistant will you use? (solve)", true, from("grading.solutions_by")),
    F("grade", "Rubrics for the whole exam", "exWho2", "Which chat assistant will you use? (draft)", true, from("grading.rubric_items_by")),
    A("grade", "Rubrics and who grades what", "writeRubric", "Write the rubric (one per question)", [], "", "approved", { row: true, ...asked("each question's rubric is yours to approve") }),
    A("grade", "Rubrics and who grades what", "toGrade", "Go to grading", ["solutionsOk", "rubricsReady"], "First approve every question's rubric, with its final answer.", "left", { whys: { solutionsOk: SOLUTIONS_WHY }, ...asked("moves on once every rubric is approved") }),
    F("grade", "The rubric", "rAns", "The final answer", true, asked("the final answer is written here, or solved with a chat assistant here")),
    F("grade", "The rubric", "sWho", "Which chat assistant will you use? (solve)", true, from("grading.solutions_by")),
    F("grade", "The rubric", "sReply", "The chat's whole reply (solve)", true, asked("the chat assistant's reply exists only after the chat")),
    A("grade", "The rubric", "sUse", "Use this solution", ["sPasted"], "First paste the chat's whole reply above.", "sUsed", asked("the reply is pasted here")),
    F("grade", "The rubric", "sChecked", "I have checked the worked solution", true, asked("a confirmation: ticked by the person")),
    F("grade", "The rubric", "rMode", "How the score is counted", false, from("grading.scoring")),
    F("grade", "The rubric", "dWho", "Which chat assistant will you use? (draft)", true, from("grading.rubric_items_by")),
    F("grade", "The rubric", "dReply", "The chat's whole reply (draft)", true, asked("the chat assistant's reply exists only after the chat")),
    A("grade", "The rubric", "dUse", "Use this draft", ["dPasted"], "First paste the chat's whole reply above.", "dUsed", asked("the reply is pasted here")),
    F("grade", "The rubric", "rBy", "Approved by", true, from("persona.name")),
    A("grade", "The rubric", "rApprove", "Approve the rubric", ["rubricComplete"], "First finish what the line above the button still needs.", "approved", asked("a sign-off: pressed by the person")),
    F("grade", "Grading", "aiOn", "Show AI suggestions", false, from("services.ai_grading")),
    A("grade", "Grading", "handBack", "Done: hand this question back", [], "", "questionGraded", { part: "questionStarted", plainUnless: "questionStarted", ...asked("pressed by the grader: orange while some answers are graded, green when all are") }),
    A("grade", "Rubrics and who grades what", "stepNext", "Continue: <next step>", ["allGraded"], "First grade every answer, or add every assistant grader's hand-back file.", "left", asked("the next step on the exam's path")),

    // ---------------------------------------------------------------- 6 Return
    A("ret", "Return", "make", "Make the returns", ["somethingGraded", "returnsReady"], "First finish what the list above still needs.", "made",
      { whys: { somethingGraded: "Nothing is graded yet: grade the answers in Grade first." }, plainUnless: "allGraded", ...asked("made once answers are graded; with nothing graded, nothing is returned (ruling R1, 22:14)") }),
    F("ret", "To your learning system", "transformer", "Your learning system", false, from("persona.learning_system")),
    A("ret", "To your learning system", "lmsGo", "Make the file for your learning system", ["exportChosen"], "First choose the export from your learning system.", "lmsMade", asked("the export comes from your learning system")),
    F("ret", "To your learning system", "sentTick", "Done: the grades and the graded exams are with the students", true, asked("only you know when the students have them")),
  ];

  // ---------------------------------------------------------------- red, green, grey
  // state(page, id, facts): { state: "need" | "isdone" | "grey", why }
  const rowOf = (page, id) => INVENTORY.find(r => r.page === page && r.id === id) || null;
  function state(page, id, facts = {}) {
    const r = rowOf(page, id); if (!r) throw new Error(`GLS: no ${page} ${id} in the inventory`);
    if (r.done && facts[r.done]) return { state: "isdone", why: "" };
    if (r.part && facts[r.part]) return { state: "part", why: "" };        // started, not finished: orange (G2)
    if (r.kind === "action") { const f = r.ready.find(x => !facts[x]); if (f) return { state: "grey", why: (r.whys && r.whys[f]) || r.why }; }
    // possible, but not the next thing to do (Return with some answers not graded, addendum 7, E3): plain, not red
    if (r.plainUnless && !facts[r.plainUnless]) return { state: "", why: "" };
    return { state: "need", why: "" };
  }
  // paint(page, facts, scope): every action and red field of the page that is on screen, coloured from the facts.
  // A row's element (several on screen, one per exam) is painted by paintRow. Returns what it painted.
  // A red field the page states no fact for is read from the field itself: ticked, or holding text (addendum 13, L2:
  // two such fields were left plain, because their pages never stated them). A fact the page states wins.
  const filled = el => /^(checkbox|radio)$/.test(el.type) ? !!el.checked : !!String(el.value == null ? "" : el.value).trim();
  function paint(page, facts, scope) {
    const doc = scope || (typeof document !== "undefined" ? document : null), out = {}; if (!doc) return out;
    const need = root.GLW && root.GLW.need;
    for (const r of INVENTORY) {
      if (r.page !== page || !r.red || r.row) continue;
      const el = doc.querySelector ? doc.querySelector("#" + r.id) : null; if (!el) continue;
      const f = r.kind === "field" && !(r.done in facts) ? { ...facts, [r.done]: filled(el) } : facts;
      const s = state(page, r.id, f); out[r.id] = s.state;
      if (need) need(el, s.state, s.why);
    }
    return out;
  }
  // AI assistance, the service signed in the contract (addendum 7, E7): the key only is asked
  const keyLine = v => `Paste your API key for ${SERVICE_NAME[v.prov] || v.prov}${v.prov === "bedrock" && v.region ? ", " + v.region : ""}.`;
  // Return, some answers not graded (addendum 7, E3): the plain line above Make the returns
  const ungradedLine = n => `${n} answer${n === 1 ? " is" : "s are"} not graded yet: ${n === 1 ? "it shows" : "they show"} as "not graded" on each return.`;
  // watch(page, repaint): the page repaints whenever the person types in, pastes into, ticks or chooses any field this table
  // lists for it (addendum 13, L1: Read the reply stayed grey after a paste, because that one box had no listener). One
  // listener on the document, after the field's own handlers, so fields drawn later are covered too.
  function watch(page, repaint, scope) {
    const doc = scope || (typeof document !== "undefined" ? document : null); if (!doc || !doc.addEventListener) return;
    const ids = new Set(INVENTORY.filter(r => r.page === page && r.kind === "field").map(r => r.id));
    const on = e => { if (e.target && ids.has(e.target.id)) repaint(); };
    doc.addEventListener("input", on); doc.addEventListener("change", on);
  }
  function paintRow(page, id, el, facts) { const s = state(page, id, facts); if (el && root.GLW && root.GLW.need) root.GLW.need(el, s.state, s.why); return s.state; }

  // ---------------------------------------------------------------- prefill: the check-in's answers, field by field
  // Print's term field takes a term code, as in 1.1: "FQ 2026". From the check-in's term ("Winter 2027", "WQ 2027").
  function termField(term) {
    const t = GLC ? GLC.termCode(term) : String(term || "");
    const m = String(t).match(/^(FQ|WQ|SQ|SS)\s*(\d{4})$/i); return m ? m[1].toUpperCase() + " " + m[2] : "";
  }
  // The exam code, derived as Print 1.1 derives it, from the course and the exam's kind (final, midterm, quiz) in its title:
  // the course letters and digits and the kind (ENG6FN) when that fits in 10, else the course number and the kind (170FN).
  function examKind(text) {
    const b = String(text || "");
    if (/final/i.test(b)) return "FN";
    if (b.match(/midterm\s*_?(\d?)/i) || b.match(/\bMT\s*_?(\d?)/)) return "MT" + ((b.match(/(?:midterm|MT)\s*_?(\d)/i) || [])[1] || "");
    if (b.match(/quiz\s*_?(\d*)/i) || b.match(/\bQ(\d+)\b/)) return "Q" + ((b.match(/(?:quiz\s*_?|\bQ)(\d+)/i) || [])[1] || "");
    return "";
  }
  function examCode(course, title) {
    const cc = String(course || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), kind = examKind(title);
    if (!cc) return "";
    const num = (cc.match(/\d+[A-Z]{0,2}$/) || [""])[0];
    return ((cc + kind).length <= 10 ? cc + kind : num ? num + kind : cc).slice(0, 10);
  }
  // A code that is still a placeholder holds the step red (addendum A5): empty, GradeLoop's fallback "EXAM", or one letter repeated.
  const placeholderCode = code => { const c = String(code || "").trim().toUpperCase(); return !c || c === "EXAM" || /^(.)\1+$/.test(c); };
  const CHAT_NAMES = GLC ? GLC.CHATS.filter(x => x !== "Other") : ["Claude", "ChatGPT", "Gemini", "Microsoft Copilot"];
  const chatOf = v => (CHAT_NAMES.includes(v) ? v : "");
  const TRANSFORMER = { canvas: "canvas.py" };

  // prefill(page, c): { id: value } for the page's fields, from the check-in c (format 2, as GLC.load gives it).
  // A value that is undefined is not filled. Nothing else: a page fills exactly what the table says.
  function prefill(page, c) {
    if (!c) return {};
    const p = c.persona || {}, e = c.exam || {}, g = c.grading || {}, s = c.services || {}, pr = e.printing || {}, p2 = e.page2 || {};
    const on = GLR ? GLR.protectionsOn(c.privacy, c.exam) : (c.privacy || {});
    const name = String(p.name || "").trim() || undefined;
    if (page === "print") return {
      s0Add: e.file ? String(e.file).split(/[\\/]/).pop() : undefined,
      exam_figures: typeof e.figures === "boolean" ? e.figures : undefined,
      a_by: name, q_by: name, f_by: name, p_by: name,
      f_title: String(e.title || "").trim() || undefined, f_course: String(e.course || "").trim() || undefined,
      f_term: termField(e.term) || undefined, f_code: examCode(e.course, e.title) || undefined,
      f_n: Number.isInteger(pr.booklets) && pr.booklets > 0 ? pr.booklets : undefined,
      f_statement: p2.signed_statement === false ? false : p2.signed_statement === true ? true : undefined,
      f_scratch: typeof p2.scratch_page === "boolean" ? p2.scratch_page : undefined,
      check_questions: !!on.check_questions,
    };
    if (page === "scan") return { grade_in: ["gradeloop", "gradescope"].includes(g.grade_in) ? g.grade_in : undefined, booklets: pr.booklets || undefined,
      transformer: p.learning_system === "other" ? "" : TRANSFORMER[p.learning_system] };
    if (page === "names") return { gate: !!on.names_check };
    if (page === "reader") { const ai = g.ai || {};
      return { prov: ["bedrock", "anthropic", "none"].includes(ai.service) ? ai.service : undefined, region: ai.service === "bedrock" && ai.region ? ai.region : undefined,
        model: ai.service !== "none" && ai.model ? ai.model : undefined, ai_grading: !!s.ai_grading }; }
    if (page === "grade") {
      return { grader: name, rBy: name, aiOn: !!s.ai_grading,
        sWho: chatOf(g.solutions_by) || undefined, exWho1: chatOf(g.solutions_by) || undefined,
        dWho: chatOf(g.rubric_items_by) && g.rubric_items_by !== g.solutions_by ? g.rubric_items_by : undefined,
        exWho2: chatOf(g.rubric_items_by) && g.rubric_items_by !== g.solutions_by ? g.rubric_items_by : undefined,
        rMode: ["add", "subtract"].includes(g.scoring) ? g.scoring : undefined }; }
    if (page === "ret") return { transformer: p.learning_system === "other" ? "" : TRANSFORMER[p.learning_system], keep_scans: !!on.keep_scans };
    return {};
  }
  // The steps after Sort and match, in the exam's own order (its path; every step without a check-in), each with what it
  // does, by its name only (addendum 2, A11: the same words and order as the loop, the board and Where am I?)
  const AFTER_SCAN = [["names", "Check for names", ": the AI on this computer looks for a name, ID or email a student wrote inside an answer, before anything is sent (required unless you switch it off there)."],
    ["reader", "AI assistance", ": reads the answers, and suggests rubric items for each question whose rubric is approved in Grade."],
    ["grade", "Grade", ": approve each question's rubric, then grade yourself, and add the hand-back files of any assistant graders."],
    ["return", "Return", ", when every question is graded."]];
  const nextSteps = path => AFTER_SCAN.filter(([id]) => !path || path.includes(id)).map(([, n, t]) => [n, t]);
  // The drafting list offers only the assistants the solver did not take (ruling of 16 December, 16:49).
  const SERVICE_NAME = { bedrock: "Amazon Bedrock", anthropic: "Anthropic API", none: "none" };
  const draftChoices = (solver, all = CHAT_NAMES) => all.filter(x => x !== solver);
  // The line under a page's title when the exam's check-in did not choose that step (design phase 2, rule 6).
  const NOT_ON_ROUTE = { reader: "AI-assisted grading", names: "the check for names", print: "printing" };
  const notOnRouteLine = what => `This exam's check-in did not choose ${what}. You can still use this page.`;
  const FROM = "From your check-in.";

  // ---------------------------------------------------------------- the instructor's tasks (addendum 17, O1)
  // Every screen of Typeset and of Grade says, in one line, which task the instructor is doing now, and its strip
  // names the tasks, done, now and next (rulings register E5). The names and their order are here and nowhere else:
  // E4 as amended by E10; which screens belong to which task, E11. A page passes its screen; GLS.tasks draws the rest.
  // The prepared-folder route (E17, E25; docs/INTAKE_INTERFACE.md section 1): its three tasks come first, on the intake
  // page; the Author route's three come next, on Print. Each route skips the other's (ROUTE_SKIP); from Checking questions
  // for personal information on, both routes share Print's tasks. An exam from Author shows exactly 1.2's tasks.
  const TASKS = [
    { id: "bring", name: "Bringing in your exam", workName: "Bringing in your assignment", page: "intake", screens: ["intake-folder", "intake-gate"] },
    { id: "units", name: "Checking the answer units", page: "intake", screens: ["intake-units"] },
    { id: "approve", name: "Approving the solutions and rubrics", page: "intake", screens: ["intake-approve"] },
    { id: "who", name: "Who grades", page: "intake", screens: ["intake-who"] },
    { id: "zip", name: "Your exam's zip", workName: "Your assignment's zip", page: "intake", screens: ["intake-zip"] },      // a screen of its own, so the line never says Who grades there (R13)
    { id: "format", name: "Formatting your exam", page: "print", screens: ["author-format"] },
    { id: "figures", name: "Marking the figures", page: "print", screens: ["author-figures"] },
    { id: "content", name: "Checking every question", page: "print", screens: ["author-content"] },
    { id: "personal", name: "Checking questions for personal information", page: "print", screens: ["vQ"] },
    { id: "proof", name: "Proof", page: "print", screens: ["v2", "v3", "v4"] },
    { id: "printfile", name: "Print file", page: "print", screens: ["v5"] },
    { id: "publish", name: "Publish", page: "print", screens: ["vP"], work: true },   // homework or a lab only (o.work), in place of the two before it (E133)
    { id: "solutions", name: "Solutions and rubrics", page: "grade", screens: ["solutions"] },
    { id: "examday", name: "Exam day", workName: "Hand in", page: null, screens: [] },
    { id: "scan", name: "Sort and match", workName: "Take in student files", page: "scan", screens: [] },
    { id: "names", name: "Check for names", page: "names", screens: [] },
    { id: "reader", name: "AI assistance", page: "reader", screens: [] },
    { id: "grading", name: "Grading", page: "grade", screens: ["grading"] },
    { id: "return", name: "Return", page: "ret", screens: [] },
  ];
  // The tasks each route leaves out (checkin.json exam.source: "prepared_folder", or "author", which a check-in from before
  // this release is read as, E15)
  const ROUTE_SKIP = { author: ["bring", "units", "approve", "who", "zip"], prepared_folder: ["format", "figures", "content", "personal", "solutions"] };   // solutions: approved in the intake (interface section 1 item 4); personal: checked at Bring in (E166)
  const routeOf = c => c && c.exam && c.exam.source === "prepared_folder" ? "prepared_folder" : "author";
  const routeTasks = route => TASKS.filter(t => !t.work && !(ROUTE_SKIP[route] || []).includes(t.id));
  // Screens that open a page and belong to no task (E11: choosing the folder)
  const NO_TASK = { print: ["v1"], grade: ["v1"] };
  const TASK = Object.fromEntries(TASKS.map(t => [t.id, t]));
  const taskOf = (page, screen) => TASKS.find(t => t.page === page && t.screens.includes(screen)) || null;
  const taskName = id => TASK[id].name;
  // The strip and the line, for a page's screen. o.skip: tasks not on this exam's way (an exam from the instructor's own
  // pages has no Author tasks; the question check turned off at the check-in). o.chat: the chat assistant a task works with.
  // o.over: every task of this page is done, and the line names the one after it.
  // o.open: tasks before the one now that are not done. o.done: the tasks done by their own records (a page that passes it ticks nothing else). o.correction: a correction round, "Now: Formatting your exam, with Claude: one correction to send back". Returns { strip, line } (HTML).
  function taskView(page, screen, o = {}) {
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const skip = new Set([...(o.skip || []), ...(o.work ? [] : TASKS.filter(t => t.work).map(t => t.id))]), mine = TASKS.filter(t => t.page === page && !skip.has(t.id)), now = taskOf(page, screen);
    const at = o.over ? mine.length : now ? mine.indexOf(now) : -1, after = TASKS.slice(TASKS.indexOf(mine[mine.length - 1]) + 1).find(t => !skip.has(t.id));
    const open = new Set(o.open || []);   // tasks before this one that are not done yet (the solutions, deferred: E3)
    // o.done: the tasks whose own record says done (T2); given, a task before this one is ticked only if it is in it
    const rec = o.done ? new Set(o.done) : null;
    const cls = i => at < 0 ? (i === 0 ? "next" : "later") : i < at ? (open.has(mine[i].id) || (rec && !rec.has(mine[i].id)) ? "todo" : "done") : i === at ? "now" : i === at + 1 ? "next" : "later";
    const nm = t => (o.work && t.workName) || t.name, pill = (t, c) => `<span class="${c}" data-task="${t.id}">${esc(nm(t))}${/^next/.test(c) ? ' <em>next</em>' : ""}</span>`;
    const pills = mine.map((t, i) => pill(t, cls(i)));
    if (after && at >= mine.length - 1) pills.push(pill(after, "next after"));
    // the task now and the next one are one group: the strip wraps between groups, never leaving "next" alone on a line (F1)
    const strip = pills.reduce((out, h, i) => (i && /class="next/.test(h) && /class="now"/.test(pills[i - 1])) ? (out.pop(), [...out, `<div class="grp">${pills[i - 1]}${h}</div>`]) : [...out, h], []).join("");
    const who = o.chat ? `, with ${esc(o.chat)}` : "";
    // one form on every screen (F3): "Now: <task>", then ", with <chat assistant>", then ": <what this round is>"
    const line = o.over && after ? `<b>Next: ${esc(nm(after))}</b>` : !now ? (mine.length ? `Next: ${esc(nm(mine[0]))}` : "")
      : `<b>Now: ${esc(nm(now))}</b>${who}` + (o.correction ? `: ${o.correction === 1 ? "one correction" : o.correction + " corrections"} to send back${o.chat ? "" : " to your chat assistant"}` : "");
    return { strip, line, task: now ? now.id : null };
  }
  // Draws them into the page's two places, #taskStrip and #taskNow
  function tasks(page, screen, o = {}) {
    const v = taskView(page, screen, o), d = root.document; if (!d) return v;
    const s = d.getElementById("taskStrip"), l = d.getElementById("taskNow");
    if (s) { s.innerHTML = v.strip; s.dataset.screen = screen; } if (l) l.innerHTML = v.line;
    return v;
  }

  // ---------------------------------------------------------------- the inventory as a document
  function inventoryMarkdown() {
    const L = ["> **Internal: not for publication.** GradeLoop project working document.", "",
      "# GradeLoop step pages: every required action and field", "",
      "Made from `gl_steps.js` (`node tools/make_step_inventory.js`); `tests/check_step_pages.js` checks that this file matches the table there. Work order of 16 December 2026, 22:00 (phase 2b), item 1.", "",
      "**Terms.** A *required action* is a button, field or tick the person must act on before the step can go on. *Red* (`need`): required and possible now. *Green* (`isdone`): done. *Grey*: not possible yet; pressed, it says in one line what comes first. *Prefilled*: for an exam made through the check-in, the field holds the check-in's answer and shows \"From your check-in.\"; the person can still change it, and still presses every button.", ""];
    for (const pg of Object.keys(PAGES)) {
      L.push(`## ${PAGE_TITLE[pg]} (\`${PAGES[pg]}\`)`, "", "| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |", "|---|---|---|---|---|");
      for (const r of INVENTORY.filter(x => x.page === pg)) {
        const rg = r.red ? (r.kind === "action" ? `yes (item 3)${r.ready.length ? `; grey until ${r.ready.join(", ")}: "${r.why}"` : ""}` : "yes (item 3)") : "no: optional";
        const src = r.from ? `\`${r.from}\` (item 4)` : `asked here, because ${r.asked}`;
        L.push(`| ${r.step} | \`${r.id}\`${r.row ? " (one per exam)" : ""}: ${r.label} | ${r.kind} | ${rg} | ${src} |`);
      }
      L.push("");
    }
    return L.join("\n");
  }

  const GLS = { keyLine, ungradedLine, nextSteps, AFTER_SCAN, SERVICE_NAME, PAGES, PAGE_TITLE, INVENTORY, rowOf, state, paint, paintRow, watch, prefill, termField, examKind, examCode, placeholderCode, draftChoices, CHAT_NAMES,
    NOT_ON_ROUTE, notOnRouteLine, FROM, inventoryMarkdown, TASKS, NO_TASK, TASK, taskOf, taskName, taskView, tasks, ROUTE_SKIP, routeOf, routeTasks };
  if (typeof module !== "undefined" && module.exports) module.exports = GLS; else root.GLS = GLS;
})(typeof window !== "undefined" ? window : globalThis);
