// GradeLoop: the check-in, the pages an instructor fills in before GradeLoop does anything for an exam, and checkin.json,
// the one file they write into the assessment folder.
//
// Step: the check-in, before 1 Typeset. Invariants: 1, 4, 6 and 9. The design of record is
// docs\CHECKIN_DESIGN_v2_2026-12-15.md (André Knoesen, 15 December 2026). Phase 1 builds the pages and the file; nothing
// else in GradeLoop reads the file yet (phase 2).
//
// This file holds every rule of the check-in that is not drawing: the defaults, the route (which pages this exam needs),
// which rows apply, what is still red (an action still to take) and so holds Next, the privacy level and badge, the
// two-chat rule, what may never be in checkin.json, Create, reading format 1, the changes a chat assistant
// proposes, the agreement, the board, and the record-of-use fields. GradeLoop_checkin.html draws the pages and calls
// these; tests\check_checkin.js tests them in Node. One rule, one place.
//
// Runs in the browser (window.GLC) and in Node (module.exports), unchanged; no outside library.
"use strict";
(function (root) {
  const FORMAT = "gradeloop-checkin-2", FORMAT_1 = "gradeloop-checkin-1";
  // The protections, the rule for which are on, and dates written for people live in gl_record_of_use.js, which the
  // record of use reads them with.
  const GLR = root.GLR || (typeof require === "function" ? require("./gl_record_of_use.js") : null);
  // The step names and the path (one table, in gl_workspace.js: the board, the services' path, Where am I? and About)
  const GLW = root.GLW || (typeof require === "function" ? require("./gl_workspace.js") : null);

  // The pages, by their names in GradeLoop's vocabulary (design v2: "the page names are GradeLoop's vocabulary").
  const PAGE = { which: "Which exam?", services: "Services", persona: "Persona", privacy: "Student privacy", protections: "What the protections do",
    exam: "Exam Profile", before: "Before Take in", grading: "Grading Profile", agreement: "the agreement", board: "the board",
    format: "Only format an exam", change: "Change a few entries", review: "Review changes" };

  const CHATS = ["Claude", "ChatGPT", "Gemini", "Microsoft Copilot", "Other"];
  // 1.1's defaults (GradeLoop_reader.html, DEFAULT_MODEL); the tested models
  const MODELS = { bedrock: "us.anthropic.claude-opus-4-8", anthropic: "claude-opus-5-5" };
  const REGIONS = ["us-west-2", "us-east-1", "us-east-2"];
  const PROTECTIONS = GLR.PROTECTIONS;
  // The services: "How can GradeLoop help with your exam?" (design 2a, section 3). One tick per service, the line under it,
  // and the checkin.json fields it sets (format 2, unchanged). Format exam for printing is always ticked and sets nothing.
  const TICKS = [
    ["format", "Format exam for printing", "Your draft becomes GradeLoop's exam pages; you check every question.", []],
    ["print", "Print booklets", "One booklet per student, with QR codes.", ["print"]],
    ["ai_help", "AI help with solutions and rubrics", "Your chat assistants draft; you approve.", ["ai_solutions", "ai_rubrics"]],
    ["scan_in", "Take in", "Pages back in their booklets, matched to students.", ["scan_in"]],
    ["grade", "Grade", "You decide every score.", ["grade"]],
    ["return", "Return to students", "Graded PDFs and a grades file for your learning system.", ["return"]],
  ];
  // The services a kind of work has (N18): a homework or a lab that students open in the app is never laid out for paper, printed or
  // scanned; its files are taken in, under that step's own name and sentence
  const ticksFor = c => !GLW.isOnline(c) ? TICKS : TICKS.filter(([k]) => k !== "format" && k !== "print").map(t => t[0] === "scan_in" ? ["scan_in", GLW.stepOf({ work: true }, "scan").name, GLW.stepOf({ work: true }, "scan").needs, t[3]] : t);
  const AI_SUGGESTIONS = "with AI suggestions";    // the switch under Grade: services.ai_grading
  // A tick changed: its fields follow it. Grade's switch is on by default and off without Grade (so the route never asks
  // about student work Grade does not do).
  function tick(c, key, on) {
    const t = TICKS.find(x => x[0] === key); if (!t || key === "format") return c;
    for (const f of t[3]) c.services[f] = !!on;
    if (key === "grade") c.services.ai_grading = !!on;
    return aiSettle(c);     // the AI choice follows (B4c)
  }
  // Print booklets follows "What is it?" (coordinator, 24 December 2026, 23:05): off when it becomes homework or a lab, and
  // back as it was when it becomes an exam again. mem holds the tick as it was, on the page only; was: published before the change.
  // E163: a homework or a lab comes in as a prepared folder, and is not asked how. An exam is asked; what it had said is kept in mem
  // while the kind is something else. A homework already made with Author stays as it was made. wasWork: before the kind was changed.
  function kindFollows(c, mem, wasWork) {
    if (isWork(c) && !wasWork) { mem.sourceWas = c.exam.source; c.exam.source = "prepared_folder"; }
    else if (!isWork(c) && wasWork && "sourceWas" in mem) { c.exam.source = mem.sourceWas; delete mem.sourceWas; }
    return c;
  }
  function printFollows(c, mem, was = false) {
    const now = GLW.isOnline(c), kept = "printWas" in mem;
    if (now && !was && !kept) { mem.printWas = c.services.print; c.services.print = false; }
    else if (!now && (was || kept)) { c.services.print = kept ? mem.printWas : true; delete mem.printWas; }
    return c;
  }
  const ticked = (c, key) => { const t = TICKS.find(x => x[0] === key); return key === "format" || (!!t && t[3].every(f => c.services[f])); };
  // The labels Review changes shows for the services' fields
  const SERVICES = [["print", "Print booklets"], ["ai_solutions", "AI help with solutions"], ["ai_rubrics", "AI help with rubrics"], ["scan_in", "Take in"],
    ["grade", "Grade"], ["ai_grading", "Grade " + AI_SUGGESTIONS], ["return", "Return to students"]];
  const WHO = ["solved_by", "drafted_by"], OTHER = "other", WHO_CHATS = CHATS.filter(x => x !== "Other");      // G16
  const WHO_WHY = "Say who solved the solutions and who drafted the rubric. Both are needed.";
  const ME = "me", EARLIER = "earlier_exam";     // "I write them"; "From an earlier exam"

  // ------------------------------------------------------------------ a new check-in, every choice at its default
  function blank() {
    return {
      format: FORMAT, saved_at: "", saved_by: "", started_from: null,
      persona: { name: "", institution: "", department: "", chat_assistants: [], learning_system: "canvas", learning_system_other: "" },
      services: { format_only: false, print: true, ai_solutions: true, ai_rubrics: true, scan_in: true, grade: true, ai_grading: true, return: true },
      privacy: { level: "maximum", check_questions: true, names_check: true, one_class_list: true, keep_scans: true },
      exam: { source: "", kind: "", file: "", figures: null, course: "", term: "", title: "", due: "", folder_name: "",     // due: a homework's due date, for words only (G9); source, kind: "How does your exam come in?", "What is it?" (B1, B4c; André Knoesen, 18:36): red until chosen     // figures: "Does your exam have figures?" (true, false, or null: not sure); Print's Author reads it (phase 2b)
        page2: { signed_statement: true, scratch_page: true },     // Instructions for students: asked by Print, as in 1.1 (ruling 11)
        printing: { students: null, extra_copies: null, paper: "legal", booklets: null } },    // Legal by default (ruling, finding 12)
      grading: { grade_in: "gradeloop", gradescope: null, ai: { service: "bedrock", region: "us-west-2", model: MODELS.bedrock }, ai_use: null,
        scoring: "add", solutions_by: "", rubric_items_by: "" },
      return: { learning_system: "canvas" },
      agreement: null,
    };
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const isObj = o => o && typeof o === "object" && !Array.isArray(o);

  // A loaded file merged over the defaults. Fields this version does not know are kept, not dropped, so a file written
  // by a later GradeLoop survives a save by this one.
  function merge(base, over) {
    if (!isObj(base) || !isObj(over)) return over === undefined ? base : clone(over);
    const out = clone(base);
    for (const k of Object.keys(over)) out[k] = (k in base) && isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : clone(over[k]);
    return out;
  }
  // Reading a format 1 file (design v2, "Reading a format 1 file"): the fields format 2 removed are dropped, not kept as
  // unknown fields; the grader list becomes a count. In format 1 the list held the assistant graders, one row each, and the
  // instructor graded too (format 1 had no way to say otherwise); rows with no name were saved by mistake (finding 18).
  // So: count = the named rows + 1, You grade too on. Format 2 is written on the next save.
  function upgrade(o) {
    if (!isObj(o) || o.format !== FORMAT_1) return o;
    const u = clone(o);
    if (isObj(u.persona)) delete u.persona.canvas;
    if (isObj(u.privacy)) delete u.privacy.delete_scans_on;
    if (isObj(u.grading)) {
      const list = Array.isArray(u.grading.graders) ? u.grading.graders : [];
      const named = list.filter(g => g && String(g.name || "").trim()).length;
      u.grading.graders = { count: named + 1, instructor_grades: true };
    }
    u.format = FORMAT;
    return u;
  }
  // A check-in saved before this release has no exam.source or exam.kind: it reads as Author and an exam (E15), so 1.2
  // exams open as they did; a new check-in starts with neither chosen.
  function load(text) {
    const raw = upgrade(typeof text === "string" ? JSON.parse(text) : text), c = merge(blank(), raw), ex = isObj(raw) && isObj(raw.exam) ? raw.exam : {};
    if (!("source" in ex)) c.exam.source = "author";
    if (!("kind" in ex)) c.exam.kind = "exam";
    return settle(c);
  }

  // a check-in whose file says Letter opens with Legal, and Your exam says so (E164)
  const saidLetter = text => { try { return JSON.parse(text).exam.printing.paper === "letter"; } catch (e) { return false; } };

  // ------------------------------------------------------------------ the route: which pages this exam needs (design v2)
  const studentWork = c => !!(c.services.scan_in || c.services.grade || c.services.ai_grading || c.services.return);
  function route(c) {
    if (c.services.format_only) return ["format"];
    return ["services", "persona", ...(studentWork(c) ? ["privacy"] : []), "exam", ...(c.services.scan_in && !GLW.isOnline(c) ? ["before"] : []), ...(c.services.grade ? ["grading"] : [])];
  }

  // ------------------------------------------------------------------ the parts that follow from other answers
  // G16 (André Knoesen, 26 December 2026, 10:44): who solved the solutions and who drafted the rubric of a prepared folder,
  // asked once, here, with no default; the approval screen shows the two and asks nothing. The check-in comes before the
  // folder is read, and no folder carries the two names (input specification 0.7), so the check-in always asks.
  // Kept as { who } (ME, a chat assistant's name, or OTHER with the name typed). whoDid gives the name, or "" when not said.
  const whoDid = (c, k) => { const w = c && c.exam && c.exam.source === "prepared_folder" && isObj(c.exam[k]) ? c.exam[k] : {};
    return String((w.who === ME ? c.persona && c.persona.name : w.who === OTHER ? w.name : w.who) || "").trim(); };
  const chatsOf = c => (c.persona.chat_assistants || []).filter(x => CHATS.includes(x));
  // Solutions and rubric items default to the first and second chat assistants ticked on Persona
  function fillDefaults(c) {
    if (c.exam.source === "prepared_folder") return c;   // F1: not asked on the prepared route (settle keeps none)
    const ch = chatsOf(c);
    if (!c.grading.solutions_by || (c.grading.solutions_by !== ME && !ch.includes(c.grading.solutions_by))) c.grading.solutions_by = ch[0] || ME;
    if (!c.grading.rubric_items_by || (![ME, EARLIER].includes(c.grading.rubric_items_by) && !ch.includes(c.grading.rubric_items_by))) c.grading.rubric_items_by = ch[1] || ME;
    return c;
  }
  function booklets(c) {
    const s = c.exam.printing.students, x = c.exam.printing.extra_copies;
    return Number.isInteger(s) && s >= 0 ? s + (Number.isInteger(x) && x >= 0 ? x : 0) : null;
  }
  // Everything that is derived, made true before every save, so a saved file never disagrees with itself.
  // One protection switched (E53): Level follows, Custom when any is off, Maximum when all four are on. No lock (A6).
  function privacySwitch(c, k, on) {
    c.privacy[k] = !!on;
    c.privacy.level = PROTECTIONS.every(([x]) => c.privacy[x] === true) ? "maximum" : "custom";
    return c;
  }
  function settle(c) {
    c.format = FORMAT;
    c.exam.printing.booklets = booklets(c);
    c.exam.printing.paper = "legal";      // E164: the one size GradeLoop prints; Letter is a choice again when its own layout is certified
    if (isWork(c) && !c.exam.source) c.exam.source = "prepared_folder";      // E163
    c.return = { ...(isObj(c.return) ? c.return : {}), learning_system: c.persona.learning_system };
    // Student privacy skipped by the route (no student work): saved at Maximum (design v2, page 3)
    if (!c.services.format_only && !studentWork(c)) c.privacy.level = "maximum";
    // Level and the four protections, both ways (E53, E34): Maximum is exactly every protection on. Maximum turns every
    // protection on; every protection on shows Maximum. Switching one off is privacySwitch's (it moves Level to Custom).
    // Root cause of P2 in 1.3: the rule was one way only, and the page disabled the switches under Maximum.
    // For a homework or a lab, Check for names and the question check cannot be switched off, here or by an edit of the file (E155,
    // E157). The rule for what is on is GLR.protectionsOn, for this page and for the record of use.
    const on = GLR.protectionsOn(c.privacy, c.exam); for (const [k] of PROTECTIONS) if (on[k]) c.privacy[k] = true;
    if (PROTECTIONS.every(([k]) => c.privacy[k] === true)) c.privacy.level = "maximum";
    delete c.privacy.hold_unsure;                     // gone (André Knoesen, 20:47): an older check-in's key is read and not kept
    if (c.grading.grade_in !== "gradescope") c.grading.gradescope = null;
    else if (!isObj(c.grading.gradescope)) c.grading.gradescope = { course: "", assignment: "", upload_folder: "" };
    if (!aiRows(c)) c.grading.ai = { service: "none", region: "", model: "" };
    else if (c.grading.ai.service !== "bedrock") c.grading.ai.region = "";
    if (c.grading.ai.service === "none") c.grading.ai.model = "";
    aiSettle(c);
    // "None: I prepared it myself" (kept as ME) answers one question only; where that is not asked it names no chat assistant
    if (!preparedNoAi(c) && Array.isArray(c.persona.chat_assistants)) c.persona.chat_assistants = c.persona.chat_assistants.filter(x => x !== ME);
    // F1 of 21:50 (reading 4, P5): on the prepared route the scoring comes with the folder's rubrics;
    // the check-in keeps none of the Author route's three answers, so nothing is written from its hidden controls.
    // Root cause: the rows were hidden, but blank()'s defaults (scoring "add") and fillDefaults' names were still saved.
    if (c.exam.source === "prepared_folder") { delete c.grading.scoring; delete c.grading.solutions_by; delete c.grading.rubric_items_by; }
    // G16: who solved and who drafted, asked on the prepared route only (WHO, below); a typed name is kept only with "Someone else"
    for (const k of WHO) {
      if (!show.whoAsk(c)) { delete c.exam[k]; continue; }
      const w = isObj(c.exam[k]) ? c.exam[k] : {}, who = [ME, OTHER, ...WHO_CHATS].includes(w.who) ? w.who : "";
      c.exam[k] = who === OTHER ? { who, name: String(w.name || "") } : { who };
    }
    // grading.graders and grading.graders_see: asked by 1.4 and earlier. They stay in an older file as they are; who grades is asked
    // once, after the intake's approval (GLW.whoGrades, E106)
    return c;
  }

  // ------------------------------------------------------------------ the AI choice (interface section 6.1; B4c)
  // grading.ai_use: the scope (all, some, none) and three kinds, each on or off, each with its own service, Region and
  // model (André Knoesen, 15:14 and 18:36). It is kept in step with 1.2's fields: grading.ai is the first kind that is on;
  // with no AI (the switch under Grade off, or the service None), every kind is off. Nothing per question here (A3).
  const AI_KINDS = [["reading", "Read the handwriting"], ["categorizing", "Sort answers by the rubric's items"], ["suggesting", "Suggest scores"]];
  // the AI providers AI assistance can use, in one list: the check-in offers these, and the reader refuses every other
  const AI_SERVICES = { bedrock: "Amazon Bedrock", anthropic: "Anthropic" };
  const aiCanUse = name => Object.prototype.hasOwnProperty.call(AI_SERVICES, String(name));
  const providerName = name => aiCanUse(name) ? AI_SERVICES[name] : name === "ollama" ? "Ollama, on this computer" : String(name || "").trim() || "no AI provider";
  // "" for a provider AI assistance can use; otherwise the words that refuse it, on the check-in and in AI assistance
  const aiRefusal = (name, kind) => aiCanUse(name) ? "" : `This exam's check-in chooses ${providerName(name)} for ${kind === "reading" ? "reading" : "categorizing and suggesting"}. AI assistance can use only Amazon Bedrock or Anthropic. Change it at the check-in; nothing was sent.`;
  function aiKind(k) {
    if (!isObj(k) || !k.on) return { on: false };
    const service = String(k.service || "");      // as the file says, never another in its place: one that cannot be used is shown in red
    return { on: true, service, region: service === "bedrock" ? (REGIONS.includes(k.region) ? k.region : "us-west-2") : null, model: String(k.model || "") };
  }
  function aiSettle(c) {
    const g = c.grading, base = () => ({ on: true, service: g.ai.service, region: g.ai.region, model: g.ai.model });
    let u = isObj(g.ai_use) && ["all", "some", "none"].includes(g.ai_use.scope) ? g.ai_use : null;
    if (!aiRows(c) || g.ai.service === "none") u = { scope: "none" };
    else if (!u || u.scope === "none") u = { scope: "all", ...Object.fromEntries(AI_KINDS.map(([k]) => [k, base()])) };
    for (const [k] of AI_KINDS) u[k] = u.scope === "none" ? { on: false } : aiKind(u[k]);
    if (u.scope !== "none" && !AI_KINDS.some(([k]) => u[k].on)) { u.scope = "none"; }
    g.ai_use = u;
    return c;
  }
  // grading.ai, 1.2's one service (what 1.2's pages read): the first kind that is on, when a kind is changed here; a kind
  // with a provider that cannot be used leaves it as it was
  function aiToOne(c) {
    const g = c.grading, u = g.ai_use, first = isObj(u) ? AI_KINDS.map(([k]) => u[k]).find(x => isObj(x) && x.on && aiCanUse(x.service)) : null;
    if (first) g.ai = { service: first.service, region: first.service === "bedrock" ? first.region : "", model: first.model };
    return c;
  }
  // One change on the grading page's AI rows (data-f): the scope, a kind's tick, or a kind's service, Region or model.
  // The scope None turns the switch under Grade off, All or Some on; with every kind unticked, no AI is used.
  function aiChange(c, f, v) {
    const g = c.grading, u = isObj(g.ai_use) ? g.ai_use : { scope: "none" };
    if (f === "ai_scope") { c.services.ai_grading = v !== "none"; if (v !== "none" && g.ai.service === "none") { g.ai = { service: "bedrock", region: "us-west-2", model: MODELS.bedrock }; } u.scope = v === "none" ? "none" : v; if (v !== "none") for (const [k] of AI_KINDS) if (!isObj(u[k]) || !u[k].on) u[k] = { on: true, service: g.ai.service, region: g.ai.region, model: g.ai.model }; }
    const m = f.match(/^ai_(reading|categorizing|suggesting)(?:_(service|region|model))?$/);
    if (m) {
      const k = m[1], cur = isObj(u[k]) && u[k].on ? u[k] : { on: false, service: g.ai.service, region: g.ai.region, model: g.ai.model };
      if (!m[2]) u[k] = v ? { ...cur, on: true } : { on: false };
      else { u[k] = { ...cur, on: true, [m[2]]: v }; if (m[2] === "service") u[k].model = MODELS[v] || ""; }
      // C9 (E40): categorizing and suggesting run together, on one service and model; only reading may differ
      const pair = { categorizing: "suggesting", suggesting: "categorizing" }[k];
      if (pair && isObj(u[k]) && u[k].on && isObj(u[pair]) && u[pair].on) {
        if (m[2]) u[pair] = { ...u[pair], service: u[k].service, region: u[k].region, model: u[k].model };
        else u[k] = { ...u[k], service: u[pair].service, region: u[pair].region, model: u[pair].model };
      }
      if (!AI_KINDS.some(([x]) => isObj(u[x]) && u[x].on)) { u.scope = "none"; c.services.ai_grading = false; }
    }
    g.ai_use = u;
    return aiToOne(settle(c));
  }
  // the grading page's one service row (1.2's): every kind that is on follows it ("one service for all three", 15:14)
  function aiFollow(c) { const g = c.grading; if (isObj(g.ai_use)) for (const [k] of AI_KINDS) if (isObj(g.ai_use[k]) && g.ai_use[k].on) g.ai_use[k] = { on: true, service: g.ai.service, region: g.ai.region, model: g.ai.model }; return settle(c); }

  // ------------------------------------------------------------------ which rows are shown (design rule 8)
  // The AI rows: only when AI-assisted grading is wanted and GradeLoop grades; 1.1's AI assistance works on GradeLoop's
  // grading folder only, so Gradescope and paper hide them.
  const aiRows = c => !!c.services.ai_grading && c.grading.grade_in === "gradeloop";
  // AI off (E167): the check-in then asks and states nothing about AI, and there is no check for names (way B: nothing goes to an AI provider).
  // The one rule is GLW.aiOff, the path's too.
  const aiOff = GLW.aiOff;
  const PREPARED_BY = "Which chat assistant prepared the folder?", BY_HAND = "None: I prepared it myself";      // the coordinator's words of 27 December 2026
  // a chat assistant has a part in this exam: help with solutions or rubrics, or the reading of the questions
  const chatPart = c => !!(c.services.ai_solutions || c.services.ai_rubrics || GLR.protectionsOn(c.privacy, c.exam).check_questions);
  // its answer: a chat assistant's name, or ME; two or more names, from an earlier check-in, are no answer
  const preparedBy = c => { const a = c.persona.chat_assistants || []; return a.length === 1 && (a[0] === ME || CHATS.includes(a[0])) ? a[0] : ""; };
  const preparedNoAi = c => c.exam.source === "prepared_folder" && aiOff(c);
  const show = {
    // Chat assistants: only when AI-assisted solutions, AI-assisted rubrics or Check the questions needs one
    chats: c => chatPart(c) && !preparedNoAi(c),
    chatPrepared: c => chatPart(c) && preparedNoAi(c),      // E167: the one useful fact, which chat assistant prepared the folder
    privacyAll: c => !aiOff(c),                             // E167: with AI off, Student privacy shows only what applies: no level, no count
    learningSystem: c => !!c.services.return,
    learningOther: c => !!c.services.return && c.persona.learning_system === "other",
    printing: c => !!c.services.print && !GLW.isOnline(c),
    gradescope: c => c.grading.grade_in === "gradescope",
    belowGradeIn: c => c.grading.grade_in !== "paper",
    // Rubric scoring and the solution rows work only on GradeLoop's own grading route
    gradeloopRoute: c => c.grading.grade_in === "gradeloop",
    aiService: c => aiRows(c),
    region: c => aiRows(c) && c.grading.ai.service === "bedrock",
    model: c => aiRows(c) && c.grading.ai.service !== "none",
    solutionsBy: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_solutions,
    rubricItemsBy: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_rubrics,
    // F1 (reading 4): on the prepared route the rubric and its scoring come with the folder, so these three rows are the
    // Author route's. Who solved and who drafted the folder's own is whoAsk, on Your exam (G16).
    scoring: c => c.grading.grade_in === "gradeloop" && c.exam.source !== "prepared_folder",
    rubricRows: c => c.grading.grade_in === "gradeloop" && c.exam.source !== "prepared_folder",
    solutionsAsk: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_solutions && c.exam.source !== "prepared_folder",
    rubricItemsAsk: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_rubrics && c.exam.source !== "prepared_folder",
    // the services: Grade's switch "with AI suggestions", shown only when Grade is ticked
    aiSuggestions: c => !!c.services.grade,
    // the prepared-folder route: no exam file and no figures question (André Knoesen, 18:36)
    sourceAsk: c => !isWork(c) || c.exam.source === "author",      // E163: asked of an exam; a homework made with Author shows what it was
    examFile: c => c.exam.source === "author",      // N21: nothing of the Author route before it is chosen
    kindChosen: c => !!c.exam.kind,                 // N18: the kind of work is asked first; the services follow it
    workOnly: c => isWork(c), examOnly: c => !!c.exam.kind && !isWork(c),
    whoAsk: c => c.exam.source === "prepared_folder" && !c.services.format_only,
    solvedOther: c => show.whoAsk(c) && isObj(c.exam.solved_by) && c.exam.solved_by.who === OTHER,
    draftedOther: c => show.whoAsk(c) && isObj(c.exam.drafted_by) && c.exam.drafted_by.who === OTHER,
    namesAlways: c => GLW.isOnline(c) && studentWork(c) && !aiOff(c),      // E155, E157: said where the work is chosen, after Student privacy
    notExam: c => !!c.exam.kind && c.exam.kind !== "exam",
    // the AI choice: its scope whenever GradeLoop grades; its kinds when AI is on (interface section 6.1)
    aiScope: c => !!c.services.grade && !aiOff(c),          // E167: not asked with AI off
  };

  // ------------------------------------------------------------------ red: an action still to take (design v2, rule 6)
  const empty = v => v === null || v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
  const REQUIRED = [
    // [path, page, label, applies(c)]
    ["persona.name", "persona", "Name", () => true],
    ["exam.source", "exam", "How does your exam come in?", c => !c.services.format_only && show.sourceAsk(c)],
    ["exam.kind", "services", "What is it?", c => !c.services.format_only],
    ["exam.solved_by.who", "exam", WHO_WHY, c => show.whoAsk(c)], ["exam.solved_by.name", "exam", WHO_WHY, c => show.solvedOther(c)],
    ["exam.drafted_by.who", "exam", WHO_WHY, c => show.whoAsk(c)], ["exam.drafted_by.name", "exam", WHO_WHY, c => show.draftedOther(c)],
    ["exam.file", "exam", "Provide exam file", c => c.services.format_only || show.examFile(c)],
    ["exam.folder_name", "exam", "Assessment folder", () => true],
    ["exam.printing.students", "exam", "Number of students", c => !c.services.format_only && show.printing(c)],
    ["exam.printing.extra_copies", "exam", "Number of extra copies", c => !c.services.format_only && show.printing(c)],
    ["grading.ai.model", "grading", "Model", c => !c.services.format_only && c.services.grade && show.model(c)],
  ];
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  const set = (o, p, v) => { const ks = p.split("."); let a = o; for (const k of ks.slice(0, -1)) { if (!isObj(a[k])) a[k] = {}; a = a[k]; } a[ks.at(-1)] = v; };
  const pageOf = pg => pg === "format" ? ["persona", "exam"] : [pg];
  function missing(c, page) { return REQUIRED.filter(([p, pg, , applies]) => (!page || pageOf(page).includes(pg)) && applies(c) && empty(get(c, p))).map(([p, pg, label]) => ({ path: p, page: pg, label })); }

  // What the AI provider keeps, told once under the provider chosen (E110): one line for each provider the exam uses, the field's
  // first. GradeLoop tells it and does nothing more: no choice, signature or send waits on a provider's settings.
  const PROVIDER_FACTS = {
    bedrock: 'Amazon Bedrock keeps nothing only if your AWS account is set up for it: data retention set to none, and model invocation logging off. Whoever runs your AWS account sets this up; Help says what is needed, under "Setting up Amazon Bedrock".',
    anthropic: "With GradeLoop, the Anthropic API keeps what is sent for up to 30 days, and longer in some cases, such as content Anthropic's safety systems flag.",
  };
  function providerFacts(c) {
    if (!aiRows(c)) return [];
    const u = c.grading.ai_use, kinds = isObj(u) ? AI_KINDS.filter(([k]) => isObj(u[k]) && u[k].on).map(([k]) => u[k].service) : [];
    return [...new Set([c.grading.ai.service, ...kinds])].filter(x => PROVIDER_FACTS[x]).map(x => ({ provider: x, text: PROVIDER_FACTS[x] }));
  }

  const TWO_CHATS = "Tick a second chat assistant to go on: one solves, one checks.";     // N19, the coordinator's words of 27 December 2026
  // Problems: answers that are wrong rather than missing (both red too).
  function problems(c, page) {
    const out = [], on = pg => !page || pageOf(page).includes(pg);
    if (on("grading") && !c.services.format_only && c.services.grade) {
      if (twoChatClash(c)) out.push({ page: "grading", path: "grading.rubric_items_by", text: "Pick two different chat assistants." });
      if (show.model(c) && c.grading.ai.service === "bedrock" && c.grading.ai.model && !/^us\./.test(c.grading.ai.model))
        out.push({ page: "grading", path: "grading.ai.model", text: 'On Amazon Bedrock, the model ID must start with "us.".' });
      if (show.region(c) && !REGIONS.includes(c.grading.ai.region)) out.push({ page: "grading", path: "grading.ai.region", text: "Choose the Region." });
      const u = c.grading.ai_use;
      if (show.aiService(c) && isObj(u) && u.scope !== "none") for (const [k, label] of AI_KINDS) {
        const x = u[k]; if (!isObj(x) || !x.on) continue;
        const no = aiRefusal(x.service, k); if (no) { out.push({ page: "grading", path: `grading.ai_use.${k}.service`, text: no }); continue; }
        if (!String(x.model || "").trim()) out.push({ page: "grading", path: `grading.ai_use.${k}.model`, text: `${label}: type its model.` });
        else if (x.service === "bedrock" && !/^us\./.test(x.model)) out.push({ page: "grading", path: `grading.ai_use.${k}.model`, text: `${label}: on Amazon Bedrock, the model ID must start with "us.".` });
      }
    }
    // AI help with solutions and rubrics needs two different chat assistants: one solves, the other checks (André Knoesen,
    // 16 December 2026, 16:52). About you holds Next until a second is ticked or the service is unticked.
    if (on("persona") && !c.services.format_only && c.services.ai_solutions && c.services.ai_rubrics && !preparedNoAi(c) && chatsOf(c).length < 2)
      out.push({ page: "persona", path: "persona.chat_assistants", text: TWO_CHATS });
    // E167: one answer, for a homework or a lab. An exam learns on a later page that a folder is coming: what was ticked before stands
    if (on("persona") && !c.services.format_only && isWork(c) && show.chatPrepared(c) && !preparedBy(c)) out.push({ page: "persona", path: "persona.chat_assistants", text: PREPARED_BY });
    return out;
  }
  // The two-chat rule (1.1, gl_workspace.js chatClash): one chat assistant solves, a different one drafts the items.
  function twoChatClash(c) {
    const s = c.grading.solutions_by, r = c.grading.rubric_items_by;
    if (!show.solutionsAsk(c) || !show.rubricItemsAsk(c)) return false;
    return !!s && s === r && s !== ME && s !== EARLIER;
  }
  // Every red element on a page: missing answers, wrong answers, and the required buttons not yet pressed. ui: what
  // only the page knows: { created } (Create pressed, or the assessment folder already exists), { scans } (Select this
  // folder confirmed the right folder). The check-in asks nothing about a class list (E178). Next is available only when this list is empty (rule 6).
  // ui.fileChosen: an exam file chosen and waiting to be copied by Create (exam.file is set by the copy). The assessment folder
  // is the Create button's own red, so its name is not listed twice.
  // A refused save is red too (the Certifier's T6f): what rule 11 forbids (a key, a class-list name or ID, a full path
  // outside the assessment folder) is red on the page whose field holds it, so Next cannot go on to a save that would refuse.
  const PAGE_OF_PREFIX = { persona: "persona", services: "services", privacy: "privacy", exam: "exam", grading: "grading" };
  function forbiddenOn(c, page, classNames = []) {
    return forbidden(c, { classNames }).filter(f => { const pg = (LABEL[f.path] || [])[1] || PAGE_OF_PREFIX[f.path.split(".")[0]]; return pg && pageOf(page).includes(pg); })
      .map(f => ({ key: f.path, text: `Not allowed in your answers: ${f.what} in ${(LABEL[f.path] || [f.path])[0]}.` }));
  }
  function reds(c, page, ui = {}) {
    const out = [...missing(c, page).filter(m => !(m.path === "exam.file" && ui.fileChosen) && !(m.path === "exam.folder_name" && !ui.created))
      .map(m => ({ key: m.path, text: m.label })), ...problems(c, page).map(p => ({ key: p.path, text: p.text })), ...forbiddenOn(c, page, ui.classNames || [])];
    if (page === "exam" && ui.folderFirst) return [{ key: "prepared", text: "Choose your prepared folder" }, ...out];      // item 8: the folder first; Register comes after it
    if ((page === "exam" || page === "format") && !ui.created) out.push({ key: "create", text: "Register the exam" });
    if (page === "before") {
      if (!ui.scans) out.push({ key: "scans", text: "Select this folder: the scans" });
    }
    return out;
  }
  const nextAvailable = (c, page, ui = {}) => reds(c, page, ui).length === 0;
  // The one state of a page (the Certifier's T22b; design v2, rule 6): its reds, whether Next is available, and, for
  // every element that can be red, "red", "green" or "none". Green means an action this page asks for now is done;
  // "none" means nothing asks for it yet (an empty Assessment folder box before a file is chosen is neither red nor green).
  // The page takes every color and Next from this one object, and from nothing else.
  function pageState(c, page, ui = {}) {
    const R = reds(c, page, ui), red = new Set(R.map(r => r.key));
    const asks = new Set(REQUIRED.filter(([p, pg, , applies]) => pageOf(page).includes(pg) && applies(c)).map(([p]) => p));
    if (!ui.created) asks.delete("exam.folder_name");
    if (page === "exam" || page === "format") asks.add("create");
    if (page === "before") asks.add("scans");
    return { reds: R, next: R.length === 0, state: key => red.has(key) ? "red" : asks.has(key) ? "green" : "none" };
  }
  // The one line beside a held Next, and in the box that needs the change (N19): the first thing to do. A sentence is said as it is
  // written; the name of a field, or of a button to press, comes after "Still to do".
  const holdLine = R => !R.length ? "" : R[0].key === "exam.kind" ? "Choose what it is: an exam, homework or a lab." : /[.?!]$/.test(R[0].text) && !/^(What is it|How does your exam come in|Does your exam)/.test(R[0].text) ? R[0].text : `Still to do: ${R[0].text}`;
  // The booklet (rule 2): one box per page of the route as it is now, so it follows every Services switch at once
  // (the Certifier's T21a, T21d). view: the page shown; 3b counts as Student privacy; the agreement fills every box.
  function booklet(c, view) {
    const r = route(c), at = r.indexOf(view === "protections" ? "privacy" : view);
    if (view === "agreement") return { show: true, n: r.length + 1, m: r.length };
    return { show: at >= 0 && view !== "format", n: at + 1, m: r.length };
  }
  // GradeLoop's look (design v2, rule 1; the Certifier's T13e): the step pages' base styles are the Print page's first
  // <style> block. The check-in carries an exact copy of it (it must work opened from disk, so it reads no other page at
  // load; André Knoesen's ruling, 15 December 2026); tests\check_checkin.js D5 compares the two with this function and
  // fails on one character's difference. One stylesheet for every page is To-Do item 9.
  function printStyle(printHtml) { const m = String(printHtml || "").match(/<style>([\s\S]*?)<\/style>/); return m ? m[1] : ""; }
  // Select this folder (4a): the folder the person chose is this exam's own scans (or classlist) folder, by the File
  // System Access API's own comparison of the two handles, never by name (another exam's "scans" has the same name).
  async function folderConfirmed(chosen, expected) {
    try { return !!(chosen && expected && await chosen.isSameEntry(expected)); } catch (e) { return false; }
  }

  // ------------------------------------------------------------------ Student privacy: level, badge, meter
  // The badge follows the switches only: the check-in does not know whether the local model is installed.
  function privacyState(c) {
    const on = GLR.protectionsOn(c.privacy, c.exam);
    const off = PROTECTIONS.filter(([k]) => !on[k]).map(([k, label]) => ({ key: k, label }));
    const n = off.length;
    const badge = n === 0 ? { kind: "maximum", text: "Maximum student privacy, every protection is on" }
      : n === PROTECTIONS.length ? { kind: "danger", text: "Danger zone: every protection is off. Student information can leave this computer unchecked." }
      : { kind: "custom", text: `Custom: ${n} of ${PROTECTIONS.length} protections off, noted in your record of use` };
    // five steps: all on, then one to four off; one shade per step, green to red
    const SHADES = ["#266041", "#8a8a1e", "#c96a12", "#c8461d", "#C10230"];
    // the meter counts the protections on, full at Maximum (finding 6)
    const onCount = PROTECTIONS.length - n;
    return { on, off, count: n, onCount, meterText: `${onCount} of ${PROTECTIONS.length} protections on`, step: n, max: PROTECTIONS.length, badge, shade: SHADES[n], level: c.privacy.level };
  }

  // ------------------------------------------------------------------ never in checkin.json (design rule 11)
  // An API key, anything from the class list or the scans, or a full path outside the assessment folder. Checked on every
  // save, on Create before anything is made, and on every reply pasted from a chat assistant.
  const KEY_PATTERNS = [
    [/sk-ant-[A-Za-z0-9_-]{8,}/, "an Anthropic API key"],
    [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, "an AWS access key"],
    [/\bABSK[A-Za-z0-9+/=]{20,}/, "an Amazon Bedrock API key"],
    [/\bsk-[A-Za-z0-9_-]{20,}/, "an API key"],
  ];
  // No catch-all for long strings: it refused GradeLoop's own folder names (D3). A key is recognized by the known
  // formats above and by a field named as a key (KEY_NAMES).
  const KEY_NAMES = /^(api_?key|key|secret|token|password|aws_secret_access_key|authorization)$/i;
  const PATH_FIELDS = new Set(["exam.file", "exam.folder_name", "grading.gradescope.upload_folder", "started_from.exam_folder"]);
  const HASH_FIELDS = new Set(["started_from.sha256", "agreement.sha256", "agreement.answers_sha256"]);
  // classNames: names and IDs read from the class list in the page's memory, when the assessment folder holds one (never written)
  function forbidden(c, { classNames = [] } = {}) {
    const out = [], seen = new Set();
    const norm = s => String(s).toLowerCase().replace(/\s+/g, " ").trim();
    const people = classNames.map(norm).filter(s => s.length >= 3);
    (function walk(v, path) {
      if (Array.isArray(v)) return v.forEach((x, i) => walk(x, path));
      if (isObj(v)) return Object.keys(v).forEach(k => {
        if (KEY_NAMES.test(k) && !empty(v[k])) out.push({ path: path ? path + "." + k : k, what: "a key" });
        walk(v[k], path ? path + "." + k : k);
      });
      if (typeof v !== "string" || !v) return;
      if (!HASH_FIELDS.has(path)) for (const [re, what] of KEY_PATTERNS) if (re.test(v)) { out.push({ path, what }); break; }
      if (/^[A-Za-z]:[\\/]|^\\\\|^\/|^~[\\/]|(^|[\\/])\.\.([\\/]|$)/.test(v.trim()) && (PATH_FIELDS.has(path) || /[\\/]/.test(v)))
        out.push({ path, what: "a full path outside the assessment folder" });
      const n = norm(v);
      for (const p of people) if ((" " + n + " ").includes(" " + p + " ") || n === p) { out.push({ path, what: "a name or ID from the class list" }); break; }
    })(c, "");
    return out.filter(x => { const k = x.path + x.what; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  // Names and IDs from a class list (.csv), read in memory only to check checkin.json against them. Only the columns
  // that name or identify a student (by their heading), so a course or section column does not flag the course name.
  function classListNames(csvText) {
    const split = l => { const out = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === "," && !q) { out.push(cur.trim()); cur = ""; } else cur += ch; } out.push(cur.trim()); return out; };
    const rows = String(csvText || "").split(/\r?\n/).filter(l => l.trim()).map(split);
    if (!rows.length) return [];
    const head = rows[0].map(h => h.toLowerCase());
    let cols = head.map((h, i) => /student|name|\bid\b|^id$|sis|login|e-?mail|surname/.test(h) && !/section|course|assignment/.test(h) ? i : -1).filter(i => i >= 0);
    if (!cols.length) cols = head.map((h, i) => i);
    const out = new Set();
    for (const r of rows.slice(1)) {
      const cells = cols.map(i => r[i] || "").filter(x => x && /[A-Za-z]{2,}|\d{5,}/.test(x) && x.length <= 80);
      for (const x of cells) { out.add(x); const lf = x.match(/^([^,]+),\s*(.+)$/); if (lf) out.add(`${lf[2]} ${lf[1]}`); }
      const nm = cols.filter(i => /first|given/.test(head[i])).map(i => r[i]), ln = cols.filter(i => /last|family|surname/.test(head[i])).map(i => r[i]);
      if (nm[0] && ln[0]) out.add(`${nm[0]} ${ln[0]}`);
    }
    return [...out];
  }

  // ------------------------------------------------------------------ the file, as written
  // stamp: the time with the computer's own UTC offset (machine form, kept in checkin.json; rule 13)
  function stamp(d = new Date()) {
    const p = n => String(Math.abs(n)).padStart(2, "0"), o = -d.getTimezoneOffset();
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o >= 0 ? "+" : "-"}${p(Math.trunc(o / 60))}:${p(o % 60)}`;
  }
  // serialize: settle, stamp, check. Refuses (throws) rather than write anything rule 11 forbids. Always format 2.
  function serialize(c, { now = new Date(), classNames = [] } = {}) {
    const out = settle(merge(blank(), upgrade(clone(c))));
    out.saved_at = stamp(now); out.saved_by = out.persona.name;
    const bad = forbidden(out, { classNames });
    if (bad.length) { const e = new Error("Not saved: " + bad.map(b => `${b.what} in ${b.path}`).join("; ") + "."); e.forbidden = bad; throw e; }
    return JSON.stringify(out, null, 2) + "\n";
  }

  // Create: the answers are checked as a save checks them, with the folder name and the exam file's place as they will
  // be, BEFORE anything is made; only then the folder, its three subfolders, the copy and checkin.json (D4).
  const safeName = n => String(n || "").trim().replace(/[\\/:*?"<>|]/g, "_");
  // Where the exam file goes (André Knoesen, 16 December 2026, 04:40): the assessment folder's author folder, where Print's
  // Author looks for it. An .md file is the author input, so it is saved as author_input.md and Author opens it at the
  // review step; any other file (PDF, Word) keeps its own name, and Author's step 0 lists it. One rule, used by Create
  // and by a file chosen after Create; exam.file names the place the file went. The folder exam inside the assessment folder is
  // Print's own output, which Print makes when it writes there.
  const AUTHOR = "author";
  // The exam files the check-in accepts: only those Print's Author uses (ruling 10): a PDF or Word file, which Author's
  // step 0 lists, or GradeLoop's own author file (.md), which Author opens at its review step.
  // Photos of a handwritten draft too (André Knoesen, 16 December 2026, 21:03): JPEG, PNG or HEIC, combined into one PDF
  // for Author (photosPdf), each photo on its own page, upright as the phone took it.
  const PHOTO_TYPES = { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"], "image/heic": [".heic"] };
  const EXAM_FILE_TYPES = { "application/pdf": [".pdf"], "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"], "text/markdown": [".md"], ...PHOTO_TYPES };
  const isPhoto = n => Object.values(PHOTO_TYPES).flat().some(x => String(n || "").toLowerCase().endsWith(x));
  const PHOTOS_PDF = "handwritten_exam.pdf";
  // jpegs: [{ bytes }] (each photo as JPEG, already upright); returns the PDF's bytes. Each page 8.5 in wide, its height in
  // proportion to the photo.
  async function photosPdf(PDFLib, jpegs) {
    const doc = await PDFLib.PDFDocument.create();
    for (const j of jpegs) { const img = await doc.embedJpg(j.bytes), w = 612, h = Math.round(612 * img.height / img.width);
      doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h }); }
    return doc.save();
  }
  // "What file to provide" (ruling 10): information only; shown on Your exam and on the format-only page.
  const FILE_INFO = [
    ["Your exam as it stands now", ", as a PDF or Word file, or photos of a handwritten draft. A rough draft is fine."],
    ["Where GradeLoop meets it:", " in Author, your chat assistant turns your exam into GradeLoop's format, and you check and finish every question there. Nothing is final until you approve the print file."],
    ["If your exam has figures,", " Author cuts them from a PDF. If you wrote the exam in Word, provide the Word file now and add a PDF of it in Author."],
    ["Already have GradeLoop's author file (.md)?", " If your chat assistant has already written it with GradeLoop's prompt, choose that file instead. Author then opens at its review step."],
  ];
  const authorName = fileName => /\.md$/i.test(String(fileName || "")) ? "author_input.md" : safeName(fileName);
  const authorPath = fileName => AUTHOR + "/" + authorName(fileName);
  async function createExam(parent, name, c, file, { classNames = [], now = new Date(), write } = {}) {
    name = safeName(name);
    if (!name) throw new Error("Type a name for the assessment folder.");
    let exists = null; try { exists = await parent.getDirectoryHandle(name); } catch (e) { /* a new folder */ }
    if (exists) { for await (const _ of exists.keys()) throw new Error(`${name} already exists in ${parent.name} and is not empty. Choose another name, or open it from Assessments in GradeLoop.`); }
    const next = clone(c), fileName = file ? authorName(file.name) : "";
    next.exam.folder_name = name;
    if (file) next.exam.file = authorPath(file.name);
    const text = serialize(next, { classNames, now });          // throws, and nothing is made, if the answers are refused
    const put = write || (async (d, n, data) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); });
    const dir = await parent.getDirectoryHandle(name, { create: true });
    try {
    // The folders the check-in's jobs name (4a) and the one the exam file goes in; the steps make the rest, as in 1.1
    for (const sub of [AUTHOR, "scans", "classlist"]) await dir.getDirectoryHandle(sub, { create: true });
    if (file) await put(await dir.getDirectoryHandle(AUTHOR), fileName, file);
    await put(dir, "checkin.json", text);
    } catch (e) {      // nothing half made is left, so the same name can be used again: the folder was new, or empty
      if (!exists) try { await parent.removeEntry(name, { recursive: true }); } catch (x) { /* left */ }
      else for (const made of [AUTHOR, "scans", "classlist", "checkin.json"]) try { await dir.removeEntry(made, { recursive: true }); } catch (x) { /* never made */ }
      throw e;
    }
    return { dir, text, checkin: load(text) };
  }

  // "Start from the answers of" (page 1): every page filled from the earlier exam, except Services, which is this exam's
  // own choice on the page that asks it; the exam's own file, course, term, title, folder and printing numbers always
  // start empty; nothing signed carries over.
  // kind: what this one is, chosen before the earlier answers are taken (N18). Another kind than the earlier one's comes in its own way.
  function startFrom(prev, services, { folder = "", sha256 = "", kind = "" } = {}) {
    const c = load(prev);
    if (services) c.services = clone(services);
    if (kind && kind !== c.exam.kind) { if (isWork(c)) c.exam.source = ""; c.exam.kind = kind; }
    if (isWork(c)) c.exam.source = "prepared_folder";      // E163, also when the earlier homework was made with Author
    c.exam = { ...c.exam, file: "", course: "", term: "", title: "", due: "", folder_name: "", solved_by: null, drafted_by: null,      // asked again: another folder (G16)
      printing: { ...c.exam.printing, students: null, extra_copies: null, booklets: null } };
    c.agreement = null; c.saved_at = ""; c.saved_by = "";
    c.started_from = folder ? { exam_folder: folder, sha256 } : null;
    return settle(c);
  }

  // Start fresh (N17, N35): blank answers, with only what this check-in's own first page asks (the services and the kind). Chosen after an
  // earlier exam, it is the same as if that exam had never been chosen. The persona is filled in from the newest exam, as in every new check-in.
  function startFresh(services, kind = "", persona = null) {
    const c = blank();
    if (services) c.services = clone(services);
    if (kind) c.exam.kind = kind;
    if (persona) c.persona = clone(persona);
    return settle(c);
  }

  // Suggested assessment folder: course, title, term, for example EEC1_Final_WQ2027. When the title already begins with the
  // course ("Engineering 6" and "Engineering 6 Final Examination"), the course is not written twice (finding 11).
  function termCode(term) {
    const t = String(term || "").trim(), m = t.match(/(Fall|Winter|Spring|Summer)\D*(\d{4})/i);
    if (m) return { fall: "FQ", winter: "WQ", spring: "SQ", summer: "SS" }[m[1].toLowerCase()] + m[2];
    const q = t.match(/^(FQ|WQ|SQ|SS)\s*(\d{4})$/i); return q ? q[1].toUpperCase() + q[2] : t.replace(/[^A-Za-z0-9]/g, "");
  }
  // Letters and digits only are compared, so "ENG6" is also the start of "ENG 6: Mini-Project 1" (E170, 27 December 2026).
  function titleWithoutCourse(course, title) {
    const tw = String(title || "").trim().split(/\s+/).filter(Boolean), n = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""), c = n(course);
    for (let i = 1; c && i < tw.length; i++) if (n(tw.slice(0, i).join("")) === c) return tw.slice(i).join(" ");
    return String(title || "").trim();
  }
  // The suggested folder name, avoiding a name already taken in the exams folder: name, then name_2, name_3, ...
  // (finding of the third Chrome run). taken: the folder names there; Windows folder names ignore case.
  function freeFolderName(name, taken = []) {
    const t = new Set([...taken].map(x => String(x).toLowerCase()));
    if (!name || !t.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) if (!t.has((name + "_" + i).toLowerCase())) return name + "_" + i;
  }
  // The banner on each page after "Start from the answers of" (the third Chrome run): it says what was filled, and only
  // on the pages that were filled. from: { name, all } (all: false when only About you was filled, "None"); null: none.
  function filledBanner(from, page) {
    if (!from || !from.name) return "";
    const end = ` filled from ${from.name}. Update anything that has changed.`;
    if (page === "persona") return "Your name, institution, department, chat assistants and learning system are" + end;
    if (!from.all) return "";
    if (page === "privacy") return "Your privacy choices are" + end;
    if (page === "grading") return "Your grading choices are" + end;
    return "";
  }
  function folderName(c) {
    const part = s => String(s || "").replace(/[^A-Za-z0-9]+/g, "");
    return [part(c.exam.course), part(titleWithoutCourse(c.exam.course, c.exam.title)), termCode(c.exam.term)].filter(Boolean).join("_");
  }
  // The exam's name for people: the title, with the course first only when the title does not already begin with it.
  // The exam's name, the one name every page shows (addendum 17, D1): course and title (the title alone when it already
  // starts with the course), then the term. examTitle: the same without the term (the board's heading, Assessments in GradeLoop' rows).
  function examTitle(c) {
    const t = titleWithoutCourse(c.exam.course, c.exam.title);
    return String(t === String(c.exam.title || "").trim() ? [c.exam.course, c.exam.title].filter(Boolean).join(" ") : c.exam.title || "").trim();
  }
  function examName(c) {
    return [examTitle(c), String(c.exam.term || "").trim()].filter(Boolean).join(", ") || c.exam.folder_name;
  }
  // Course, Term and Title from GradeLoop's author input (its "Exam details" section, as Print reads it in 1.1). Other
  // files hold no fields GradeLoop knows; the three start empty there, to be typed.
  function examDetails(text) {
    const t = String(text || "");
    const m = t.match(/^## Exam details[^\n]*\n([\s\S]*?)(?=^## |^---\s*$|(?![\s\S]))/m);
    if (!m) return null;
    const d = {}; for (const x of m[1].matchAll(/^(exam title|course|term):[ \t]*(.*?)\s*$/gm)) d[x[1]] = x[2];
    const clean = v => (v && !/^\(.*\)$/.test(v) ? v : "");
    return { course: clean(d.course), term: clean(d.term), title: clean(d["exam title"]) };
  }

  // ------------------------------------------------------------------ Change a few entries, and Review changes (1a, 1b)
  const LABEL = {
    "persona.name": ["Name", "persona"], "persona.institution": ["Institution", "persona"], "persona.department": ["Department", "persona"],
    "persona.chat_assistants": ["Chat assistants you can use", "persona"], "persona.learning_system": ["Students see grades in", "persona"],
    "persona.learning_system_other": ["Students see grades in: other", "persona"],
    "privacy.level": ["Level", "privacy"],
    "exam.source": ["How does your exam come in?", "exam"], "exam.kind": ["What is it?", "services"], "exam.file": ["Provide exam file", "exam"],
    "exam.solved_by.who": ["Who solved the solutions?", "exam"], "exam.solved_by.name": ["Who solved the solutions? Their name", "exam"], "exam.drafted_by.who": ["Who drafted the rubric?", "exam"], "exam.drafted_by.name": ["Who drafted the rubric? Their name", "exam"],
    "exam.figures": ["Does your exam have figures?", "exam"], "exam.course": ["Course", "exam"], "exam.term": ["Term", "exam"], "exam.title": ["Title", "exam"],
    "exam.folder_name": ["Assessment folder", "exam"], "exam.page2.signed_statement": ["Signed statement", "exam"], "exam.page2.scratch_page": ["Scratch page", "exam"],
    "exam.printing.students": ["Number of students", "exam"],
    "exam.printing.extra_copies": ["Number of extra copies", "exam"], "exam.printing.paper": ["Paper size", "exam"], "exam.printing.booklets": ["GradeLoop prints", "exam"],
    "grading.grade_in": ["Grade in", "grading"], "grading.gradescope.course": ["Gradescope course", "grading"], "grading.gradescope.assignment": ["Gradescope assignment", "grading"],
    "grading.gradescope.upload_folder": ["Upload folder", "grading"], "grading.ai.service": ["AI provider", "grading"], "grading.ai.region": ["Region", "grading"],
    "grading.ai.model": ["Model", "grading"],
    
    "grading.scoring": ["Rubric scoring", "grading"], "grading.solutions_by": ["Solutions solved by", "grading"], "grading.rubric_items_by": ["Rubric items drafted by", "grading"],
  };
  for (const [k, l] of SERVICES) LABEL["services." + k] = [l, "services"];
  LABEL["services.format_only"] = ["Only format an exam", "services"];
  for (const [k, l] of PROTECTIONS) LABEL["privacy." + k] = [l, "privacy"];
  // Not entries the person changes: GradeLoop writes them.
  const BOOKKEEPING = new Set(["format", "saved_at", "saved_by", "started_from", "agreement", "return", "exam.printing.booklets", "privacy.ai_keeps_nothing", "grading.graders", "grading.graders_see"]);   // the last three: gone (E110, E106), left in an older file as they are

  function leaves(o, path = "", out = {}) {
    if (isObj(o)) { for (const k of Object.keys(o)) leaves(o[k], path ? path + "." + k : k, out); if (!Object.keys(o).length && path) out[path] = o; }
    else if (path) out[path] = o;
    return out;
  }
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  // The changes from the saved check-in to a proposed one: one row per entry that changed. A change that lowers a
  // protection or changes the privacy level starts switched off; a change that empties a required field cannot be kept.
  function diff(saved, proposed) {
    const a = load(saved), b = load(proposed);
    const A = leaves(a), B = leaves(b), keys = [...new Set([...Object.keys(A), ...Object.keys(B)])];
    const req = missing(b).map(m => m.path);
    const rows = [];
    for (const k of keys) {
      if ([...BOOKKEEPING].some(x => k === x || k.startsWith(x + "."))) continue;
      if (same(A[k], B[k])) continue;
      const [label, page] = LABEL[k] || [k, null];
      const lowers = (k.startsWith("privacy.") && PROTECTIONS.some(([p]) => "privacy." + p === k) && A[k] === true && B[k] === false) || k === "privacy.level";
      const emptiesRequired = req.includes(k) && !empty(A[k]);
      rows.push({ path: k, label, page, pageName: page ? PAGE[page] : "", old: A[k], new: B[k], lowers, emptiesRequired,
        keep: !lowers && !emptiesRequired, canKeep: !emptiesRequired,
        note: emptiesRequired ? `Required: fill this in on ${PAGE[page] || "its page"}.` : "" });
    }
    return rows;
  }
  // Apply the rows switched on. A row that empties a required field is never applied, whatever its switch says.
  function applyChanges(saved, proposed, rows) {
    const out = load(saved), b = load(proposed);
    for (const r of rows) if (r.keep && r.canKeep && !r.emptiesRequired) set(out, r.path, clone(get(b, r.path) ?? null));
    return settle(out);
  }
  function changePrompt(c, assistant) {
    return `Below is my GradeLoop check-in, the file checkin.json. I will describe a change to it.
Reply with the whole file, with only the changes I ask for made in it, as one JSON block, and nothing else:
no explanation, no other text. Do not add an API key, a password, or any student's name or ID.
${assistant ? `(Pasted into ${assistant}.)\n` : ""}
${JSON.stringify(load(c), null, 2)}

My change:
`;
  }
  // The reply pasted back: the JSON in it, from the first "{" to the last "}" (a chat assistant often adds a code fence).
  function parseReply(text) {
    const t = String(text || ""), i = t.indexOf("{"), j = t.lastIndexOf("}");
    if (i < 0 || j < i) throw new Error("The reply holds none of your answers: paste the whole reply.");
    let o; try { o = JSON.parse(t.slice(i, j + 1)); } catch (e) { throw new Error("The reply is not whole: ask the chat assistant for its whole reply again."); }
    if (!isObj(o) || ![FORMAT, FORMAT_1].includes(o.format)) throw new Error(`The reply is not a GradeLoop check-in (its "format" is not ${FORMAT}).`);
    return o;
  }

  // ------------------------------------------------------------------ the agreement (page 5a)
  const SERVICE_NAME = { bedrock: "Amazon Bedrock", anthropic: "the Anthropic API", none: "no AI provider" };
  const LS_NAME = c => c.persona.learning_system === "canvas" ? "Canvas" : c.persona.learning_system === "paper" ? "paper" : (c.persona.learning_system_other || "your learning system");
  // One line per thing GradeLoop does, and per job of the instructor, from the saved answers only. page: where the line
  // was set (its link), or null for a line that is always true.
  function agreementLines(c0) {
    const c = load(c0), ps = privacyState(c), g = c.grading, s = c.services, hw = GLW.isOnline(c), will = [], you = [];     // hw: homework or a lab, published; the words of 25 December 2026, 00:10
    const nB = c.exam.printing.booklets;
    will.push({ text: hw ? "Format the assignment." : s.print ? `Format the exam and print ${nB != null ? nB + " booklets" : "one booklet per student"} on Legal paper, with QR codes.` : "Format the exam.", page: "exam" });
    if (ps.on.check_questions) will.push({ text: hw ? "Check every question for personal information before the assignment can be published." : "Check every question for personal information before the exam can be printed.", page: studentWork(c) ? "privacy" : null });
    if (s.scan_in) will.push({ text: hw ? "Check each student file handed in, keep names apart, and lay out the answers by number, on this computer." : "Put every scanned page back in its booklet and match each booklet to its student, on this computer.", page: "services" });
    if (studentWork(c) && ps.on.names_check && !aiOff(c)) will.push({ text: "Look for names in answers on this computer.", page: "privacy" });
    if (s.grade && g.grade_in === "gradescope") will.push({ text: "Make one PDF per student for Gradescope.", page: "grading" });
    if (s.grade && g.grade_in === "paper") will.push({ text: "Leave the grading to the graders, on the booklets themselves.", page: "grading" });
    if (s.grade && g.grade_in === "gradeloop") {
      // one line per kind that is on, naming its service and model; 1.2's one line, word for word, when every kind that
      // is on uses one service and model (André Knoesen, 18:36)
      const u = g.ai_use, on = isObj(u) ? AI_KINDS.filter(([k]) => isObj(u[k]) && u[k].on) : [];
      const f0 = on.length ? u[on[0][0]] : null, one = on.every(([k]) => u[k].service === f0.service && u[k].model === f0.model && (u[k].region || "") === (f0.region || ""));
      if (aiRows(c) && g.ai.service !== "none" && (!on.length || one) && !(f0 && !aiCanUse(f0.service)))   // a provider that cannot be used: named per kind below
        will.push({ text: `Use ${SERVICE_NAME[g.ai.service]}${g.ai.service === "bedrock" ? ` (${g.ai.region})` : ""}, model ${g.ai.model}, for AI-assisted grading.`, page: "grading" });
      else if (aiRows(c) && g.ai.service !== "none") for (const [k, label] of on) { const x = u[k];
        will.push({ text: `${label}: use ${x.service === "ollama" ? "Ollama on this computer" : aiCanUse(x.service) ? SERVICE_NAME[x.service] : providerName(x.service)}${x.service === "bedrock" ? ` (${x.region})` : ""}, model ${x.model}.`, page: "grading" }); }
      else will.push({ text: "People grade every answer.", page: "grading" });      // E167
      // P6: for each online service the exam uses, what is sent and to whom (the 1.2 walk, 07:00 to 07:05)
      if (aiRows(c) && g.ai.service !== "none") {
        const used = on.length ? on.map(([k]) => u[k]) : [g.ai], seen = new Set();
        for (const x of used) { if (!x || !aiCanUse(x.service)) continue;
          const name = x.service === "bedrock" ? `Amazon Bedrock (${x.region})` : x.service === "anthropic" ? "the Anthropic API" : SERVICE_NAME[x.service];
          if (seen.has(name)) continue; seen.add(name); will.push({ text: `Send answers, with no names, to ${name}.`, page: "grading" }); }
      }
      will.push({ text: c.exam.source === "prepared_folder" ? "Score with the rubrics of your prepared folder, as you approve them on Bring in your " + (hw ? "assignment." : "exam.")
        : `Score with rubrics that ${g.scoring === "subtract" ? "start at full marks, items taking off points" : "start at 0, items adding points"}.`, page: "grading" });
    }
    if (s.return && g.grade_in !== "paper") will.push({ text: `Return one graded PDF per student${c.persona.learning_system !== "paper" ? `, and the grades file for ${LS_NAME(c)}` : ""}.`, page: "persona" });
    if (!aiOff(c)) will.push({ text: "Never send cover pages, answers marked never send, or student names to an AI provider.", page: null });
    if (!aiOff(c)) will.push({ text: `Keep a record of use: record_of_use.html in the assessment folder, listing what was sent, to which AI provider, and when.`, page: null });

    if (s.scan_in && hw) you.push({ text: `After the due date, download the submissions and the gradebook export from Canvas. Put the gradebook export in the classlist folder,${ps.on.one_class_list ? "" : " and"} take the submissions in on Take in student files${ps.on.one_class_list ? ", and delete every other copy of the gradebook export" : ""}.`, page: null, step: "scan" });
    else if (s.scan_in) you.push({ text: `Put the scans and the class list in their folders before Take in${ps.on.one_class_list ? ", and delete every other copy of the class list" : ""}.`, page: "before" });
    if (studentWork(c) && ps.on.names_check && !aiOff(c)) you.push({ text: "Install Ollama and qwen2.5vl:7b before Check for names.", page: "privacy" });
    const solve = s.grade && show.solutionsBy(c), draft = s.grade && show.rubricItemsBy(c);
    if (solve || draft) you.push({ text: `Approve the ${solve && draft ? "solutions and rubrics" : solve ? "solutions" : "rubrics"} before grading${solve && show.solutionsAsk(c) && g.solutions_by && g.solutions_by !== ME ? `; ${g.solutions_by} solves` : ""}${draft && show.rubricItemsAsk(c) && g.rubric_items_by && g.rubric_items_by !== ME && g.rubric_items_by !== EARLIER ? `, ${g.rubric_items_by} drafts the items` : ""}.`, page: "grading" });
    const off = ps.off.filter(o => o.key !== "names_check" || !aiOff(c));
    if (studentWork(c) && off.length) you.push({ text: `Know that you turned off: ${off.map(o => o.label).join(", ")}. Your record of use notes it.`, page: "privacy" });
    return { will, you, badge: ps.badge, shade: ps.shade, count: ps.count };
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const humanDate = GLR.humanDate;
  // agreement.html: printable, no script, nothing loaded from anywhere. Made from the answers and the signature only, so
  // the same answers and signature always make the same file, and the same sha256.
  function agreementHTML(c0, { signed_by, signed_at }) {
    const c = load(c0), L = agreementLines(c), li = x => `<li>${esc(x.text)}${x.page ? ` <span class="m">(${esc(isWork(c) && x.page === "exam" ? "Assignment details" : PAGE[x.page])})</span>` : ""}</li>`;
    const title = examName(c);
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>GradeLoop agreement: ${esc(title)}</title>
<style>body{font:15px/1.5 Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1d1d1f}h1{font-size:21px;color:#022851}h2{font-size:17px;margin-top:22px}
.badge{display:inline-block;padding:4px 10px;border-radius:12px;color:#fff;font-weight:700}.m{color:#555}.sig{margin-top:26px;border-top:1px solid #ccc;padding-top:10px}</style></head><body>
<h1>Your ${GLW.isOnline(c) ? "assignment" : "exam"}'s agreement: ${esc(title)}</h1>
${aiOff(c) ? "" : `<p><span class="badge" style="background:${L.shade}">${esc(L.badge.text)}</span></p>
`}<h2>GradeLoop will</h2>
<ul>${L.will.map(li).join("\n")}</ul>
<h2>You will</h2>
<ul>${L.you.map(li).join("\n")}</ul>
<p class="sig">Signed by <b>${esc(signed_by)}</b>, ${esc(humanDate(signed_at))}. Assessment folder: ${esc(c.exam.folder_name)}.</p>
<p class="m">Made by GradeLoop from the answers in checkin.json. Each line names the check-in page that set it.</p>
</body></html>
`;
  }
  // Signing again: the lines of the agreement now that are not in the one last signed (its agreement.html), so the page
  // marks each "changed" (finding 9). No agreement signed yet: none is marked.
  function changedLines(signedHTML, L) {
    if (!signedHTML) return new Set();
    const un = t => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    const old = new Set([...String(signedHTML).matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => un(m[1].replace(/ <span class="m">[\s\S]*?<\/span>/, "")).trim()));
    return new Set([...L.will, ...L.you].map(x => x.text).filter(t => !old.has(t)));
  }
  // ---- does a signature still stand? (E221, 30 December 2026)
  // It stands while the person's answers are the ones signed. The answers are compared, never GradeLoop's words: before 1.6.0 the
  // fingerprint of the whole agreement was compared, so a new word in it told everybody that their answers had changed.
  // agreementAnswers: every answer an agreement is made from, and nothing else, so an answer it does not state (a due date) asks for
  // no signature. A signature keeps their fingerprint, answers_sha256. A new line in agreementLines that states an answer needs it here too.
  function agreementAnswers(c0, { signed_by, signed_at }) {
    const c = load(c0), g = c.grading, s = c.services, ps = privacyState(c), hw = GLW.isOnline(c), off = aiOff(c), loop = !!s.grade && g.grade_in === "gradeloop", u = g.ai_use, ai = loop && aiRows(c) && g.ai.service !== "none";
    const on = ai && isObj(u) ? AI_KINDS.filter(([k]) => isObj(u[k]) && u[k].on).map(([k]) => [k, u[k].service, u[k].region || "", u[k].model]) : [], one = on.every(x => J(x.slice(1)) === J(on[0].slice(1))) && !(on.length && !aiCanUse(on[0][1]));
    const solve = !!s.grade && show.solutionsBy(c), draft = !!s.grade && show.rubricItemsBy(c), by = (asked, x, not) => asked && x && !not.includes(x) ? x : "";
    return J({ answers: 1, signed_by, signed_at, work: isWork(c), online: hw, course: String(c.exam.course || "").trim(), title: String(c.exam.title || "").trim(), term: String(c.exam.term || "").trim(), folder: c.exam.folder_name,
      print: !hw && !!s.print, booklets: !hw && s.print ? c.exam.printing.booklets : null, scan_in: !!s.scan_in, student_work: studentWork(c), ai_off: off, protections_off: ps.off.map(o => o.key).filter(k => !(k === "names_check" && off)),
      grade_in: s.grade ? g.grade_in : "", ai: !ai ? [] : !on.length || one ? [g.ai.service, g.ai.region || "", g.ai.model, ...(on.length ? on[0].slice(1, 3) : [])] : on, scoring: !loop ? "" : c.exam.source === "prepared_folder" ? "prepared_folder" : g.scoring === "subtract" ? "subtract" : "add",
      returns: s.return && g.grade_in !== "paper" ? [c.persona.learning_system, c.persona.learning_system === "other" ? c.persona.learning_system_other || "" : ""] : null,
      solutions: solve, rubrics: draft, solutions_by: by(solve && show.solutionsAsk(c), g.solutions_by, [ME]), rubric_items_by: by(draft && show.rubricItemsAsk(c), g.rubric_items_by, [ME, EARLIER]) });
  }
  const J = JSON.stringify;
  // Signed before 1.6.0: only the agreement's own fingerprint was kept. The agreement is made again in the words of each release that
  // could have made it, from checkin.json as it stands on disk (raw: a later release leaves out answers it no longer asks), and one that
  // gives the kept fingerprint shows that no answer changed. Frozen: these are old releases' words, never to be edited. Proven
  // against the releases' own files: tests/signed_before.json.
  const EARLIER_RELEASES = ["1.5.1", "1.5", "1.4.1", "1.4", "1.3", "1.2"];      // 1.4.2's are 1.4.1's
  function earlierHTML(raw0, { signed_by, signed_at }, release) {
    const at = (...v) => v.includes(release), raw = upgrade(clone(raw0)), c = load(raw), R = p => get(raw, p), s = c.services, g = c.grading, will = [], you = [];
    const v5 = at("1.5", "1.5.1"), hw = v5 && GLW.isOnline(c), off = v5 && aiOff(c), prep = !at("1.2", "1.3", "1.4") && (v5 ? c.exam.source : R("exam.source")) === "prepared_folder", provider = at("1.2", "1.3", "1.4") ? "service" : "provider";
    const P = [["check_questions", "Check the questions"], ["names_check", "Look for names in answers"], ...(at("1.2") ? [["hold_unsure", "Hold back unsure pages"]] : []), ...(at("1.2", "1.3", "1.4") ? [["ai_keeps_nothing", "Only an AI service that keeps nothing"]] : []), ["one_class_list", "One copy of the class list"], ["keep_scans", "Keep full scans safe for grade challenges"]];
    const p = R("privacy") || {}, on = {}; for (const [k] of P) on[k] = p.level === "maximum" || !studentWork(c) || (hw && ["check_questions", "names_check"].includes(k)) || p[k] !== false; if (at("1.2") && !on.names_check) on.hold_unsure = false;
    const gone = P.filter(([k]) => !on[k]), n = gone.length, shades = { 4: ["#266041", "#8a8a1e", "#c96a12", "#c8461d", "#C10230"], 5: ["#266041", "#5a7d2a", "#8a8a1e", "#c96a12", "#c8461d", "#C10230"], 6: ["#266041", "#5a7d2a", "#8a8a1e", "#b8860b", "#c96a12", "#c8461d", "#C10230"] }[P.length];
    const badge = n === 0 ? "Maximum student privacy, every protection is on" : n === P.length ? "Danger zone: every protection is off. Student information can leave this computer unchecked." : `Custom: ${n} of ${P.length} protections off, noted in your record of use`;
    const NAME = { bedrock: "Amazon Bedrock", anthropic: "the Anthropic API", none: `no AI ${provider}` }, nB = c.exam.printing.booklets, size = v5 ? "Legal" : { legal: "Legal", letter: "Letter" }[R("exam.printing.paper") ?? "legal"] || "";
    will.push([hw ? "Format the assignment." : s.print ? `Format the exam and print ${nB != null ? nB + " booklets" : "one booklet per student"}${size ? ` on ${size} paper` : ""}, with QR codes.` : "Format the exam.", "exam"]);
    if (on.check_questions) will.push([`Check every question for personal information before the ${hw ? "assignment can be published" : "exam can be printed"}.`, studentWork(c) ? "privacy" : null]);
    if (s.scan_in) will.push([hw ? "Check each student file handed in, keep names apart, and lay out the answers by number, on this computer." : "Put every scanned page back in its booklet and match each booklet to its student, on this computer.", "services"]);
    if (studentWork(c) && on.names_check && !off) will.push([`Look for names in answers on this computer${on.hold_unsure ? " and hold back unsure pages" : ""}.`, "privacy"]);
    if (s.grade && g.grade_in === "gradescope") will.push(["Make one PDF per student for Gradescope.", "grading"]);
    if (s.grade && g.grade_in === "paper") will.push(["Leave the grading to the graders, on the booklets themselves.", "grading"]);
    const ai = aiRows(c) && g.ai.service !== "none", u = g.ai_use, kinds = !at("1.2") && isObj(u) ? AI_KINDS.filter(([k]) => isObj(u[k]) && u[k].on) : [], first = kinds.length ? u[kinds[0][0]] : null;
    if (s.grade && g.grade_in === "gradeloop") {
      const one = kinds.every(([k]) => u[k].service === first.service && u[k].model === first.model && (u[k].region || "") === (first.region || "")), where = x => x.service === "bedrock" ? ` (${x.region})` : "";
      const split = first && !at("1.2", "1.3") && (at("1.5.1") ? !aiCanUse(first.service) : first.service === "ollama");
      if (ai && (!kinds.length || one) && !split) will.push([`Use ${NAME[g.ai.service]}${where(g.ai)}, model ${g.ai.model}, for AI-assisted grading${at("1.2") && on.ai_keeps_nothing ? ", only with retention set to none" : ""}.`, "grading"]);
      else if (ai) for (const [k, label] of kinds) will.push([`${label}: use ${u[k].service === "ollama" ? "Ollama on this computer" : at("1.5.1") && !aiCanUse(u[k].service) ? providerName(u[k].service) : NAME[u[k].service]}${where(u[k])}, model ${u[k].model}.`, "grading"]);
      else will.push([v5 ? "People grade every answer." : `Use no AI ${provider}: people grade every answer.`, "grading"]);
      if (ai && !at("1.2", "1.3")) for (const x of new Set((kinds.length ? kinds.map(([k]) => u[k]) : [g.ai]).filter(x => x.service && (at("1.5.1") ? aiCanUse(x.service) : !["ollama", "none"].includes(x.service))).map(x => NAME[x.service] + where(x)))) will.push([`Send answers, with no names, to ${x}.`, "grading"]);
      will.push([prep ? `Score with the rubrics of your prepared folder, as you approve them on Bring in your ${hw ? "assignment" : "exam"}.` : `Score with rubrics that ${R("grading.scoring") === "subtract" ? "start at full marks, items taking off points" : "start at 0, items adding points"}.`, "grading"]);
    }
    if (s.return && g.grade_in !== "paper") will.push([`Return one graded PDF per student${c.persona.learning_system !== "paper" ? `, and the grades file for ${LS_NAME(c)}` : ""}.`, "persona"]);
    if (!off) will.push([`Never send cover pages, answers marked never send, or student names to an AI ${provider}.`, null]);
    if (!off) will.push([at("1.2", "1.3") ? "Keep a record of use." : `Keep a record of use: record_of_use.html in the ${hw ? "assignment" : "exam"} folder, listing what was sent, to which ${at("1.4") ? "service" : "AI provider"}, and when.`, null]);
    if (s.scan_in && hw) you.push([`After the due date, download the submissions and the gradebook export from Canvas. Put the gradebook export in the classlist folder,${on.one_class_list ? "" : " and"} take the submissions in on Take in student files${on.one_class_list ? ", and delete every other copy of the gradebook export" : ""}.`, null]);
    else if (s.scan_in) you.push([`Put the scans and the class list in their folders before Scan in${on.one_class_list ? ", and delete every other copy of the class list" : ""}.`, "before"]);
    if (studentWork(c) && on.names_check && !off) you.push(["Install Ollama and qwen2.5vl:7b before Check for names.", "privacy"]);
    const solve = s.grade && show.solutionsBy(c), draft = s.grade && show.rubricItemsBy(c), S = prep ? "" : R("grading.solutions_by"), D = prep ? "" : R("grading.rubric_items_by");
    if (solve || draft) you.push([`Approve the ${solve && draft ? "solutions and rubrics" : solve ? "solutions" : "rubrics"} before grading${solve && S && S !== ME ? `; ${S} solves` : ""}${draft && D && D !== ME && D !== EARLIER ? `, ${D} drafts the items` : ""}.`, "grading"]);
    if (at("1.2", "1.3", "1.4") && s.grade && g.grade_in === "gradeloop") { const q = R("grading.graders") || {}, count = Math.max(1, Number.isFinite(+q.count) ? Math.floor(+q.count) : 1), too = q.instructor_grades !== false, o = Math.max(0, count - (too ? 1 : 0));
      you.push([too ? (o ? `You and ${o} other grader${o === 1 ? "" : "s"} grade; send each their package and add the file they send back.` : "You grade.") : `${count} grader${count === 1 ? " grades" : "s grade"}; you do not. Send each their package and add the file they send back.`, "grading"]);
      if (!at("1.2") && studentWork(c) && on.ai_keeps_nothing && ai) you.push([`${at("1.3") ? "Use" : "I will use"} AI-assisted grading only with a service set to keep nothing (Amazon Bedrock with retention set to none).`, "privacy"]); }
    const said = gone.filter(([k]) => k !== "names_check" || !off); if (studentWork(c) && said.length) you.push([`Know that you turned off: ${said.map(([, l]) => l).join(", ")}. Your record of use notes it.`, "privacy"]);
    // the exam's name, as it was made before E170: the course is left out of the title word by word
    const words = t => String(t || "").trim().split(/\s+/).filter(Boolean), bare = t => t.toLowerCase().replace(/[^a-z0-9]/g, ""), cw = words(c.exam.course), tw = words(c.exam.title), whole = String(c.exam.title || "").trim();
    const twice = cw.length && tw.length > cw.length && cw.every((w, i) => bare(w) === bare(tw[i])) && tw.slice(cw.length).join(" ") !== whole, name = [(twice ? whole : [c.exam.course, c.exam.title].filter(Boolean).join(" ")).trim(), String(c.exam.term || "").trim()].filter(Boolean).join(", ") || c.exam.folder_name;
    const page = x => x === "before" ? "Before Scan in" : x === "exam" && v5 && isWork(c) ? "Assignment details" : PAGE[x], li = ([t, x]) => `<li>${esc(t)}${x ? ` <span class="m">(${esc(page(x))})</span>` : ""}</li>`;
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>GradeLoop agreement: ${esc(name)}</title>
<style>body{font:15px/1.5 Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1d1d1f}h1{font-size:21px;color:#022851}h2{font-size:17px;margin-top:22px}
.badge{display:inline-block;padding:4px 10px;border-radius:12px;color:#fff;font-weight:700}.m{color:#555}.sig{margin-top:26px;border-top:1px solid #ccc;padding-top:10px}</style></head><body>
<h1>Your ${hw ? "assignment" : "exam"}'s agreement: ${esc(name)}</h1>
${off ? "" : `<p><span class="badge" style="background:${shades[n]}">${esc(badge)}</span></p>
`}<h2>GradeLoop will</h2>
<ul>${will.map(li).join("\n")}</ul>
<h2>You will</h2>
<ul>${you.map(li).join("\n")}</ul>
<p class="sig">Signed by <b>${esc(signed_by)}</b>, ${esc(humanDate(signed_at))}. ${v5 && isWork(c) ? "Assignment" : "Exam"} folder: ${esc(c.exam.folder_name)}.</p>
<p class="m">Made by GradeLoop from the answers in checkin.json. Each line names the check-in page that set it.</p>
</body></html>
`;
  }
  // c: the check-in, as read from the file (a check-in signed before 1.6.0 is judged on the file's own answers)
  async function agreementCurrent(c, sha) {
    const a = c && c.agreement; if (!a || !a.sha256) return false;
    if (a.answers_sha256) return (await sha(agreementAnswers(c, a))) === a.answers_sha256;
    if ((await sha(agreementHTML(c, a))) === a.sha256) return true;
    // A homework or a lab has had an agreement of its own since 1.5 (28 December 2026). In a file that 1.5 or later wrote (it has
    // exam.due) and that was signed since, the words of an earlier release, the same for an exam and a homework, would hide that the
    // kind of work was changed
    const own = GLW.isOnline(load(c)) && isObj(c.exam) && "due" in c.exam && String(a.signed_at) >= "2026-12-28";
    for (const r of EARLIER_RELEASES) if ((r >= "1.5" || !own) && (await sha(earlierHTML(c, a, r))) === a.sha256) return true;
    return false;
  }
  // The check-in page reads a check-in: a signature that stands gets the fingerprint of its answers, before any of them can be changed
  // or saved again, so that it goes on standing for these answers and no others.
  async function loadSigned(text, sha) {
    const raw = JSON.parse(text), c = load(raw);
    if (c.agreement && !c.agreement.answers_sha256 && await agreementCurrent(raw, sha)) c.agreement.answers_sha256 = await sha(agreementAnswers(c, c.agreement));
    return c;
  }
  async function sha256(text) {
    const bytes = new TextEncoder().encode(text);
    if (root.crypto && root.crypto.subtle) { const h = await root.crypto.subtle.digest("SHA-256", bytes); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""); }
    return require("crypto").createHash("sha256").update(Buffer.from(bytes)).digest("hex");
  }

  // ------------------------------------------------------------------ the record of use: its four check-in fields
  const recordFields = c0 => GLR.checkinFacts(c0 ? load(c0) : null, typeof c0 === "string" ? JSON.parse(c0) : c0);

  // ------------------------------------------------------------------ the board (design 2a, section 4)
  // The path: the step names on this exam's route (GLW.stepPath, the one table). "You are here": Check-in until the
  // agreement is signed; then, with status (GLW.examStatus of the assessment folder), the step of the first line still to do
  // (GLW.hereStep, the same answer as Where am I?); signed without status: Typeset. Steps before it are done.
  const isWork = c => !!(c && c.exam && c.exam.kind && c.exam.kind !== "exam");   // homework or a lab: two steps have their own names
  const pathOf = c => GLW.stepPath(c.services, GLR.protectionsOn(c.privacy, c.exam).names_check, GLW.isOnline(c), aiOff(c));
  function board(c0, status = null) {
    const c = load(c0), s = c.services, g = c.grading, path = pathOf(c), W = { work: isWork(c), items: status ? status.items : [] };
    const here = status && Array.isArray(status.items) ? GLW.hereStep(status, path) : !c.agreement && !s.format_only ? "checkin" : "author";
    const at = here === "done" ? path.length : path.indexOf(here);
    const steps = path.map((id, i) => ({ id, name: GLW.stepOf(W, id).name, state: i < at ? "done" : i === at ? "here" : "later" }));
    const go = here === "done" ? null : GLW.continueStep(here), sol = status && Array.isArray(status.items) ? GLW.solutionsNext(status, path) : null;   // the solutions and rubrics: Continue opens Grade (addendum 18)
    // the step's page and name by the exam's route (P1): a prepared folder goes to Bring in your exam until version 1 is certified
    const tg = go ? GLW.stepTarget(status && Array.isArray(status.items) ? status : { route: c.exam.source === "prepared_folder" ? "prepared_folder" : "author", items: [] }, here) : null;
    const aiGrade = s.grade && aiRows(c) && g.ai.service !== "none";
    const tokens = [...(show.chats(c) ? chatsOf(c) : [])];
    if (s.return) { if (c.persona.learning_system === "canvas") tokens.push("Canvas"); else if (c.persona.learning_system === "other" && c.persona.learning_system_other) tokens.push(c.persona.learning_system_other); }
    if (s.print) tokens.push("QR codes");
    if (s.grade && g.grade_in === "gradescope") tokens.push("Gradescope"); else if (s.grade && g.grade_in === "paper") tokens.push("On paper");
    if (aiGrade) tokens.push(g.ai.service === "bedrock" ? "Bedrock" : "Anthropic");
    return { title: examTitle(c) || c.exam.folder_name, term: String(c.exam.term || "").trim(), path, steps, here,
      hereName: here === "done" ? "" : GLW.stepOf(W, here).name, continueTo: go, continueName: sol ? sol.name : tg ? tg.name : "", page: sol ? sol.href : tg ? tg.page : null,
      continueScreen: sol ? "solutions" : tg ? tg.screen : null,
      needs: here === "done" ? "" : GLW.stepOf({ work: isWork(c) }, here).needs, tokens };
  }

  // ------------------------------------------------------------------ Assessments in GradeLoop (design 2a, section 2)
  // The exams in the exams folder: each assessment folder holding a checkin.json, newest first by its last save, with its title,
  // term and the step it is at ("done" when every step on its path is done); and the exam folders made before the
  // check-in (GradeLoop's folders, no checkin.json), by folder name, which open on About.
  async function yourExams(parent) {
    const withCheckin = [], before = [];
    for await (const [name, h] of parent.entries()) {
      if (h.kind !== "directory" || name.startsWith(".")) continue;
      let f = null; try { f = await (await h.getFileHandle("checkin.json")).getFile(); } catch (e) { /* none */ }
      if (f) {
        let c; try { c = load(await f.text()); } catch (e) { continue; }
        let st = null; try { st = await GLW.examStatus(h); } catch (e) { /* unreadable: from the answers only */ }
        const B = board(c, st);
        withCheckin.push({ name, h, progress: GLW.gradeProgress ? GLW.gradeProgress(st) : "", at: f.lastModified, title: B.title || name, term: B.term, here: B.here, next: B.here === "done" ? "done" : "next: " + B.hereName });
      } else if ((await GLW.kind(h)).kind === "exam") {
        // G11: an exam made before the check-in is listed like the others: its title and term, its next step, Open
        let st = null, ex = null; try { st = await GLW.examStatus(h); } catch (e) {}
        try { ex = JSON.parse(await (await (await (await h.getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text()); } catch (e) {}
        const here = st ? GLW.hereStep(st, null) : "author";
        before.push({ name, h, title: (ex && (ex.title || ex.code)) || name, term: (ex && ex.term) || "", here, next: here === "done" ? "done" : "next: " + GLW.STEP[here].name });
      }
    }
    withCheckin.sort((a, b) => b.at - a.at);     // each row also names its folder: exams of the same title and term differ there before.sort((a, b) => a.name.localeCompare(b.name));
    return { withCheckin, before };
  }

  // A choice of "Start from the answers of": "<title>, <term> (<folder name>)"
  const examChoice = x => `${[x.title, x.term].filter(Boolean).join(", ")} (${x.name})`;

  const GLC = { holdLine, saidLetter, kindFollows, ticksFor, whoDid, WHO_CHATS, OTHER, TWO_CHATS, PHOTO_TYPES, isPhoto, PHOTOS_PDF, photosPdf, FORMAT, FORMAT_1, PAGE, CHATS, MODELS, REGIONS, PROTECTIONS, SERVICES, ME, EARLIER, LABEL, REQUIRED, yourExams, examChoice, TICKS, AI_SUGGESTIONS, tick, ticked, printFollows, pathOf, isWork,
    blank, load, upgrade, merge, settle, aiOff, preparedBy, PREPARED_BY, BY_HAND, privacySwitch, AI_KINDS, AI_SERVICES, aiCanUse, providerName, aiRefusal, aiSettle, aiChange, aiFollow, aiToOne, route, studentWork, fillDefaults, booklets, show, aiRows, missing, problems, PROVIDER_FACTS, providerFacts, reds, nextAvailable,
    folderConfirmed, pageState, booklet, printStyle, twoChatClash, privacyState, forbidden, classListNames, stamp, serialize, AUTHOR, EXAM_FILE_TYPES, FILE_INFO, authorName, authorPath, createExam, startFrom, startFresh, termCode, titleWithoutCourse,
    folderName, freeFolderName, filledBanner, examName, examTitle, examDetails, diff, applyChanges, changePrompt, parseReply, agreementLines, agreementHTML,
    agreementCurrent, agreementAnswers, earlierHTML, EARLIER_RELEASES, loadSigned, changedLines, sha256, humanDate, recordFields, board, get, set, esc };
  if (typeof module !== "undefined" && module.exports) module.exports = GLC; else root.GLC = GLC;
})(typeof window !== "undefined" ? window : globalThis);
