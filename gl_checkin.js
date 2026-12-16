// GradeLoop: the check-in, the pages an instructor fills in before GradeLoop does anything for an exam, and checkin.json,
// the one file they write into the exam folder.
//
// Step: the check-in, before 1 Author and Print. Invariants: 1, 4, 6 and 9. The design of record is
// docs\CHECKIN_DESIGN_v1_2026-12-15.md (André Knoesen, 15 December 2026). Phase 1 builds the pages and the file; nothing
// else in GradeLoop reads the file yet (phase 2).
//
// This file holds every rule of the check-in that is not drawing: the defaults, which rows apply, what is required, the
// privacy level and badge, the two-chat rule, what may never be in checkin.json, the changes a chat assistant proposes,
// the agreement, the calendar file, the board, and the five record-of-use fields. GradeLoop_checkin.html draws the pages
// and calls these; tests\check_checkin.js tests them in Node. One rule, one place.
//
// Runs in the browser (window.GLC) and in Node (module.exports), unchanged; no outside library.
"use strict";
(function (root) {
  const FORMAT = "gradeloop-checkin-1";
  // The protections and the rule for which are on live in gl_record_of_use.js, which the record of use reads them with.
  const GLR = root.GLR || (typeof require === "function" ? require("./gl_record_of_use.js") : null);

  // The pages, by their names in GradeLoop's vocabulary (design: "the page names are GradeLoop's vocabulary").
  const PAGE = { start: "Start", change: "Change a few entries", review: "Review changes", persona: "Persona", services: "Services",
    privacy: "Student privacy", protections: "What the protections do", exam: "Exam Profile", before: "Before Scan in",
    grading: "Grading Profile", agreement: "the agreement", board: "the board", format: "Only format an exam" };

  const CHATS = ["Claude", "ChatGPT", "Gemini", "Microsoft Copilot", "Other"];
  // 1.1's defaults (GradeLoop_reader.html, DEFAULT_MODEL); the tested models
  const MODELS = { bedrock: "us.anthropic.claude-opus-4-8", anthropic: "claude-opus-5-5" };
  const REGIONS = ["us-west-2", "us-east-1", "us-east-2"];
  const PROTECTIONS = GLR.PROTECTIONS;
  const SERVICES = [
    ["print", "Print with QR codes", "before"], ["ai_solutions", "AI-assisted solutions", "before"], ["ai_rubrics", "AI-assisted rubrics", "before"],
    ["scan_in", "Scan in", "after"], ["grade", "Grade", "after"], ["ai_grading", "AI-assisted grading", "after"], ["return", "Return to students", "after"],
  ];
  const ME = "me", EARLIER = "earlier_exam";     // "I write them"; "From an earlier exam"

  // ------------------------------------------------------------------ a new check-in, every choice at its default
  function blank() {
    return {
      format: FORMAT, saved_at: "", saved_by: "", started_from: null,
      persona: { name: "", institution: "", department: "", chat_assistants: [], learning_system: "canvas", learning_system_other: "",
        canvas: { course_address: "", assignment_name: "" } },
      services: { format_only: false, print: true, ai_solutions: true, ai_rubrics: true, scan_in: true, grade: true, ai_grading: true, return: true },
      privacy: { level: "maximum", check_questions: true, names_check: true, hold_unsure: true, ai_keeps_nothing: true, one_class_list: true, keep_scans: true,
        delete_scans_on: "" },
      exam: { file: "", course: "", term: "", title: "", folder_name: "",
        page2: { signed_statement: true, scratch_page: true, instructions: "" },
        printing: { students: null, extra_copies: null, paper: "", booklets: null } },
      grading: { grade_in: "gradeloop", gradescope: null, ai: { service: "bedrock", region: "us-west-2", model: MODELS.bedrock },
        graders: [{ name: "", questions: [] }], graders_see: "reading_and_suggestions", scoring: "add", solutions_by: "", rubric_items_by: "" },
      return: { learning_system: "canvas" },
      agreement: null,
    };
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  const isObj = o => o && typeof o === "object" && !Array.isArray(o);

  // A loaded file merged over the defaults. Fields this version does not know are kept, not dropped (design: "unknown
  // fields in a later version are kept on save"), so a file written by a later GradeLoop survives a save by this one.
  function merge(base, over) {
    if (!isObj(base) || !isObj(over)) return over === undefined ? base : clone(over);
    const out = clone(base);
    for (const k of Object.keys(over)) out[k] = (k in base) && isObj(base[k]) && isObj(over[k]) ? merge(base[k], over[k]) : clone(over[k]);
    return out;
  }
  const load = text => merge(blank(), typeof text === "string" ? JSON.parse(text) : text);

  // ------------------------------------------------------------------ the parts that follow from other answers
  const chatsOf = c => (c.persona.chat_assistants || []).filter(x => CHATS.includes(x));
  // Solutions and rubric items default to the first and second chat assistants ticked on Persona (design, Grading Profile)
  function fillDefaults(c) {
    const ch = chatsOf(c);
    if (!c.grading.solutions_by) c.grading.solutions_by = ch[0] || ME;
    if (!c.grading.rubric_items_by) c.grading.rubric_items_by = ch[1] || ME;
    return c;
  }
  function booklets(c) {
    const s = c.exam.printing.students, x = c.exam.printing.extra_copies;
    return Number.isInteger(s) && s >= 0 ? s + (Number.isInteger(x) && x >= 0 ? x : 0) : null;
  }
  // Everything that is derived, made true before every save: the sum, Return's learning system, the AI rows that do not
  // apply, Gradescope's details only for Gradescope. One function, so a saved file never disagrees with itself.
  function settle(c) {
    c.format = FORMAT;
    c.exam.printing.booklets = booklets(c);
    c.return = { ...(isObj(c.return) ? c.return : {}), learning_system: c.persona.learning_system };
    if (c.privacy.level === "maximum") for (const [k] of PROTECTIONS) c.privacy[k] = true;     // Maximum turns every protection on and locks them
    if (c.grading.grade_in !== "gradescope") c.grading.gradescope = null;
    else if (!isObj(c.grading.gradescope)) c.grading.gradescope = { course: "", assignment: "", upload_folder: "" };
    if (!aiRows(c)) c.grading.ai = { service: "none", region: "", model: "" };
    else if (c.grading.ai.service !== "bedrock") c.grading.ai.region = "";
    if (c.grading.ai.service === "none") c.grading.ai.model = "";
    return c;
  }

  // ------------------------------------------------------------------ which rows are shown (design rule 8: rows follow earlier answers)
  // The AI rows: only when AI-assisted grading is wanted and GradeLoop grades; 1.1's AI reader works on GradeLoop's
  // grading folder only, so grading on paper or in Gradescope hides them (rule 3: offer only what GradeLoop does).
  const aiRows = c => !!c.services.ai_grading && c.grading.grade_in === "gradeloop";
  const show = {
    canvas: c => c.persona.learning_system === "canvas",
    learningOther: c => c.persona.learning_system === "other",
    printing: c => !!c.services.print,
    gradescope: c => c.grading.grade_in === "gradescope",
    belowGradeIn: c => c.grading.grade_in !== "paper",
    // Graders, Other graders see, Rubric scoring and the solution rows work only on GradeLoop's own grading route in 1.1
    // (HELP, Grade): hidden for Gradescope and for paper (coordinator's ruling, 15 December 2026, rules 3 and 8)
    gradeloopRoute: c => c.grading.grade_in === "gradeloop",
    aiService: c => aiRows(c),
    region: c => aiRows(c) && c.grading.ai.service === "bedrock",
    model: c => aiRows(c) && c.grading.ai.service !== "none",
    gradersSee: c => aiRows(c) && c.grading.ai.service !== "none",
    solutionsBy: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_solutions,
    rubricItemsBy: c => c.grading.grade_in === "gradeloop" && !!c.services.ai_rubrics,
  };

  // ------------------------------------------------------------------ what is required, by page. An empty required
  // field holds Next (and Grading Profile's Review and sign) until filled (design rule 6).
  const empty = v => v === null || v === undefined || (typeof v === "string" && !v.trim()) || (Array.isArray(v) && !v.length);
  const REQUIRED = [
    // [path, page, label, applies(c)]
    ["persona.name", "persona", "Name", () => true],
    ["privacy.delete_scans_on", "privacy", "I will delete the full scans on", c => !c.services.format_only],
    ["exam.file", "exam", "Exam file", () => true],
    ["exam.folder_name", "exam", "Exam folder", () => true],
    ["exam.printing.paper", "exam", "Paper", c => !c.services.format_only && !!c.services.print],
    ["grading.ai.model", "grading", "Model", c => !c.services.format_only && show.model(c)],
  ];
  const get = (o, p) => p.split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
  const set = (o, p, v) => { const ks = p.split("."); let a = o; for (const k of ks.slice(0, -1)) { if (!isObj(a[k])) a[k] = {}; a = a[k]; } a[ks.at(-1)] = v; };
  function missing(c, page) { return REQUIRED.filter(([p, pg, , applies]) => (!page || pg === page) && applies(c) && empty(get(c, p))).map(([p, pg, label]) => ({ path: p, page: pg, label })); }

  // Problems that hold a page beyond an empty field: the two-chat rule and the Bedrock model ID (both 1.1's rules).
  function problems(c, page) {
    const out = [];
    if ((!page || page === "grading") && !c.services.format_only) {
      if (twoChatClash(c)) out.push({ page: "grading", path: "grading.rubric_items_by", text: "Pick two different chat assistants." });
      if (show.model(c) && c.grading.ai.service === "bedrock" && c.grading.ai.model && !/^us\./.test(c.grading.ai.model))
        out.push({ page: "grading", path: "grading.ai.model", text: 'On Amazon Bedrock, the model ID must start with "us.".' });
      if (show.region(c) && !REGIONS.includes(c.grading.ai.region)) out.push({ page: "grading", path: "grading.ai.region", text: "Choose the Region." });
    }
    if ((!page || page === "exam") && c.exam.printing.paper === "letter")
      out.push({ page: "exam", path: "exam.printing.paper", text: "Letter is not available yet: GradeLoop 1.1 prints on Legal paper." });
    return out;
  }
  // The two-chat rule (1.1, gl_workspace.js chatClash): one chat assistant solves, a different one drafts the items.
  // "I write them" and "From an earlier exam" are not chat assistants, so they never clash.
  function twoChatClash(c) {
    const s = c.grading.solutions_by, r = c.grading.rubric_items_by;
    if (!show.solutionsBy(c) || !show.rubricItemsBy(c)) return false;
    return !!s && s === r && s !== ME && s !== EARLIER;
  }
  const pageReady = (c, page) => !missing(c, page).length && !problems(c, page).length;

  // ------------------------------------------------------------------ Student privacy: level, badge, meter
  // The badge follows the switches only (André Knoesen, 15 December 2026): the check-in does not know whether the
  // local model is installed; that is the instructor's job, and 3b says how. Hold back needs Look for names.
  function privacyState(c) {
    const on = GLR.protectionsOn(c.privacy);
    const off = PROTECTIONS.filter(([k]) => !on[k]).map(([k, label]) => ({ key: k, label }));
    const n = off.length;
    const badge = n === 0 ? { kind: "maximum", text: "Maximum student privacy, every protection is on" }
      : n === PROTECTIONS.length ? { kind: "danger", text: "Danger zone: every protection is off. Student information can leave this computer unchecked." }
      : { kind: "custom", text: `Custom: ${n} of ${PROTECTIONS.length} protections off, noted in your record of use` };
    // seven steps: all on, then one to six off; one shade per step, green to red
    const SHADES = ["#266041", "#5a7d2a", "#8a8a1e", "#b8860b", "#c96a12", "#c8461d", "#C10230"];
    return { on, off, count: n, step: n, max: PROTECTIONS.length, badge, shade: SHADES[n], level: c.privacy.level };
  }

  // ------------------------------------------------------------------ never in checkin.json (design rule 10)
  // An API key, anything from the class list or the scans, or a full path outside the exam folder. Checked on every
  // save, and on every reply pasted from a chat assistant, before anything is shown or written.
  const KEY_PATTERNS = [
    [/sk-ant-[A-Za-z0-9_-]{8,}/, "an Anthropic API key"],
    [/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/, "an AWS access key"],
    [/\bABSK[A-Za-z0-9+/=]{20,}/, "an Amazon Bedrock API key"],
    [/\bsk-[A-Za-z0-9_-]{20,}/, "an API key"],
  ];
  // No catch-all for long strings: it refused GradeLoop's own folder names (the Certifier's D3; André Knoesen,
  // 15 December 2026). A key is recognised by the known formats above and by a field named as a key (KEY_NAMES).
  const KEY_NAMES = /^(api_?key|key|secret|token|password|aws_secret_access_key|authorization)$/i;
  const PATH_FIELDS = new Set(["exam.file", "exam.folder_name", "grading.gradescope.upload_folder", "started_from.exam_folder"]);
  const HASH_FIELDS = new Set(["started_from.sha256", "agreement.sha256"]);
  // classNames: names and IDs read from the class list in the page's memory, when the exam folder holds one (never written)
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
        out.push({ path, what: "a full path outside the exam folder" });
      const n = norm(v);
      for (const p of people) if ((" " + n + " ").includes(" " + p + " ") || n === p) { out.push({ path, what: "a name or ID from the class list" }); break; }
    })(c, "");
    return out.filter(x => { const k = x.path + x.what; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  // Names and IDs from a class list (.csv) read in memory, only to check checkin.json against them: every cell of
  // every row after the first, and first-and-last pairs. Nothing from it is kept or written.
  // Only the columns that name or identify a student (by their heading: student, name, ID, SIS, login, email), so a
  // course or section column does not make the course name look like a student's; every column if none is headed so.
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
  // stamp: the time with the computer's own UTC offset (design: "2026-12-15T13:20:00-08:00")
  function stamp(d = new Date()) {
    const p = n => String(Math.abs(n)).padStart(2, "0"), o = -d.getTimezoneOffset();
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}${o >= 0 ? "+" : "-"}${p(Math.trunc(o / 60))}:${p(o % 60)}`;
  }
  // serialize: settle, stamp, check. Refuses (throws) rather than write anything rule 10 forbids.
  function serialize(c, { now = new Date(), classNames = [] } = {}) {
    const out = settle(clone(c));
    out.saved_at = stamp(now); out.saved_by = out.persona.name;
    const bad = forbidden(out, { classNames });
    if (bad.length) { const e = new Error("Not saved: " + bad.map(b => `${b.what} in ${b.path}`).join("; ") + "."); e.forbidden = bad; throw e; }
    return JSON.stringify(out, null, 2) + "\n";
  }

  // Create (Exam Profile): the answers are checked as a save checks them, with the folder name and the exam file's place
  // as they will be, BEFORE anything is made; only then is the folder made, its three subfolders, the file copied and
  // checkin.json written. So a refused save never leaves a folder behind (the Certifier's D4). parent: a directory
  // handle (the File System Access API, or a stand-in with the same methods); file: a File or Blob with a name, or null;
  // write(dir, name, data): writes one file (the page passes GLW.writeFile, which explains a locked file).
  const safeName = n => String(n || "").trim().replace(/[\\/:*?"<>|]/g, "_");
  async function createExam(parent, name, c, file, { classNames = [], now = new Date(), write } = {}) {
    name = safeName(name);
    if (!name) throw new Error("Type a name for the exam folder.");
    let exists = null; try { exists = await parent.getDirectoryHandle(name); } catch (e) { /* a new folder */ }
    if (exists) { for await (const _ of exists.keys()) throw new Error(`${name} already exists in ${parent.name} and is not empty. Choose another name, or use Change a few entries.`); }
    const next = clone(c), fileName = file ? safeName(file.name) : "";
    next.exam.folder_name = name;
    if (file) next.exam.file = "exam/" + fileName;
    const text = serialize(next, { classNames, now });          // throws, and nothing is made, if the answers are refused
    const put = write || (async (d, n, data) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); });
    const dir = await parent.getDirectoryHandle(name, { create: true });
    // The folders the check-in's jobs name (4a) and the one the exam file goes in; the steps make the rest, as in 1.1
    for (const sub of ["exam", "scans", "classlist"]) await dir.getDirectoryHandle(sub, { create: true });
    if (file) await put(await dir.getDirectoryHandle("exam"), fileName, file);
    await put(dir, "checkin.json", text);
    return { dir, text, checkin: load(text) };
  }

  // "Pick up where you left off": every page filled from the earlier exam; the Exam Profile's file, course, term, title,
  // folder and printing numbers start empty; Paper and the page 2 settings carry over; nothing signed carries over.
  function pickUp(prev, { folder = "", sha256 = "" } = {}) {
    const c = load(prev);
    c.exam = { ...c.exam, file: "", course: "", term: "", title: "", folder_name: "",
      printing: { ...c.exam.printing, students: null, extra_copies: null, booklets: null } };
    c.agreement = null; c.saved_at = ""; c.saved_by = "";
    c.started_from = { exam_folder: folder, sha256 };
    return c;
  }

  // Suggested exam folder: course, title, term, for example EEC1_Final_WQ2027
  function termCode(term) {
    const t = String(term || "").trim(), m = t.match(/(Fall|Winter|Spring|Summer)\D*(\d{4})/i);
    if (m) return { fall: "FQ", winter: "WQ", spring: "SQ", summer: "SS" }[m[1].toLowerCase()] + m[2];
    const q = t.match(/^(FQ|WQ|SQ|SS)\s*(\d{4})$/i); return q ? q[1].toUpperCase() + q[2] : t.replace(/[^A-Za-z0-9]/g, "");
  }
  function folderName(c) {
    const part = s => String(s || "").replace(/[^A-Za-z0-9]+/g, "");
    return [part(c.exam.course), part(c.exam.title), termCode(c.exam.term)].filter(Boolean).join("_");
  }
  // Course, Term and Title from the exam file: GradeLoop's author input (its "Exam details" section, as Print reads it in
  // 1.1). Other files (PDF, Word, LaTeX) hold no fields GradeLoop knows; the three start empty there, to be typed.
  function examDetails(text) {
    const t = String(text || "");
    const m = t.match(/^## Exam details[^\n]*\n([\s\S]*?)(?=^## |^---\s*$|(?![\s\S]))/m);
    if (!m) return null;
    const d = {}; for (const x of m[1].matchAll(/^(exam title|course|term):[ \t]*(.*?)\s*$/gm)) d[x[1]] = x[2];
    const clean = v => (v && !/^\(.*\)$/.test(v) ? v : "");
    return { course: clean(d.course), term: clean(d.term), title: clean(d["exam title"]) };
  }

  // ------------------------------------------------------------------ Review changes (page 1b)
  const LABEL = {
    "persona.name": ["Name", "persona"], "persona.institution": ["Institution", "persona"], "persona.department": ["Department", "persona"],
    "persona.chat_assistants": ["Chat assistants you can use", "persona"], "persona.learning_system": ["Students see grades in", "persona"],
    "persona.learning_system_other": ["Students see grades in: other", "persona"], "persona.canvas.course_address": ["Canvas course address", "persona"],
    "persona.canvas.assignment_name": ["Canvas assignment name", "persona"],
    "privacy.level": ["Level", "privacy"], "privacy.delete_scans_on": ["I will delete the full scans on", "privacy"],
    "exam.file": ["Exam file", "exam"], "exam.course": ["Course", "exam"], "exam.term": ["Term", "exam"], "exam.title": ["Title", "exam"],
    "exam.folder_name": ["Exam folder", "exam"], "exam.page2.signed_statement": ["Signed statement", "exam"], "exam.page2.scratch_page": ["Scratch page", "exam"],
    "exam.page2.instructions": ["Instructions for students", "exam"], "exam.printing.students": ["Number of students", "exam"],
    "exam.printing.extra_copies": ["Number of extra copies", "exam"], "exam.printing.paper": ["Paper", "exam"], "exam.printing.booklets": ["GradeLoop prints", "exam"],
    "grading.grade_in": ["Grade in", "grading"], "grading.gradescope.course": ["Gradescope course", "grading"], "grading.gradescope.assignment": ["Gradescope assignment", "grading"],
    "grading.gradescope.upload_folder": ["Upload folder", "grading"], "grading.ai.service": ["Service", "grading"], "grading.ai.region": ["Region", "grading"],
    "grading.ai.model": ["Model", "grading"], "grading.graders": ["Graders", "grading"], "grading.graders_see": ["Other graders see", "grading"],
    "grading.scoring": ["Rubric scoring", "grading"], "grading.solutions_by": ["Solutions solved by", "grading"], "grading.rubric_items_by": ["Rubric items drafted by", "grading"],
  };
  for (const [k, l] of SERVICES) LABEL["services." + k] = [l, "services"];
  LABEL["services.format_only"] = ["Only format an exam", "services"];
  for (const [k, l] of PROTECTIONS) LABEL["privacy." + k] = [l, "privacy"];
  // Not entries the person changes: GradeLoop writes them.
  const BOOKKEEPING = new Set(["format", "saved_at", "saved_by", "started_from", "agreement", "return", "exam.printing.booklets"]);

  function leaves(o, path = "", out = {}) {
    if (isObj(o)) { for (const k of Object.keys(o)) leaves(o[k], path ? path + "." + k : k, out); if (!Object.keys(o).length && path) out[path] = o; }
    else if (path) out[path] = o;
    return out;
  }
  const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  // The changes from the saved check-in to a proposed one: one row per entry that changed. A change that lowers a
  // protection or changes the privacy level starts switched off ("you did not ask for this" is not detected in phase 1);
  // a change that empties a required field cannot be kept (design, 1b).
  function diff(saved, proposed) {
    const a = settle(load(saved)), b = settle(load(proposed));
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
  // The prompt for "Copy your answers and the prompt": the saved answers, and what to reply with.
  function changePrompt(c, assistant) {
    return `Below is my GradeLoop check-in, the file checkin.json. I will describe a change to it.
Reply with the whole file, with only the changes I ask for made in it, as one JSON block, and nothing else:
no explanation, no other text. Do not add an API key, a password, or any student's name or ID.
${assistant ? `(Pasted into ${assistant}.)\n` : ""}
${JSON.stringify(settle(load(c)), null, 2)}

My change:
`;
  }
  // The reply pasted back: the JSON in it, from the first "{" to the last "}" (a chat assistant often adds a code fence).
  function parseReply(text) {
    const t = String(text || ""), i = t.indexOf("{"), j = t.lastIndexOf("}");
    if (i < 0 || j < i) throw new Error("The reply holds no checkin.json: paste the whole reply.");
    let o; try { o = JSON.parse(t.slice(i, j + 1)); } catch (e) { throw new Error("The reply is not a whole checkin.json: ask the chat assistant for the whole file again."); }
    if (!isObj(o) || o.format !== FORMAT) throw new Error(`The reply is not a GradeLoop check-in (its "format" is not ${FORMAT}).`);
    return o;
  }

  // ------------------------------------------------------------------ the agreement (page 5a)
  const SERVICE_NAME = { bedrock: "Amazon Bedrock", anthropic: "the Anthropic API", none: "no AI service" };
  const LS_NAME = c => c.persona.learning_system === "canvas" ? "Canvas" : c.persona.learning_system === "paper" ? "paper" : (c.persona.learning_system_other || "your learning system");
  const PAPER_NAME = { legal: "Legal", letter: "Letter" };
  // One line per thing GradeLoop does, and per job of the instructor, from the saved answers only. page: where the line
  // was set (its link), or null for a line that is always true.
  function agreementLines(c0) {
    const c = settle(clone(c0)), ps = privacyState(c), g = c.grading, s = c.services, will = [], you = [];
    const nB = c.exam.printing.booklets, paper = PAPER_NAME[c.exam.printing.paper] || "";
    will.push({ text: s.print ? `Format the exam and print ${nB != null ? nB + " booklets" : "one booklet per student"}${paper ? ` on ${paper} paper` : ""}, with QR codes.` : "Format the exam.", page: "exam" });
    if (ps.on.check_questions) will.push({ text: "Check every question for personal information before the exam can be printed.", page: "privacy" });
    if (s.scan_in) will.push({ text: "Put every scanned page back in its booklet and match each booklet to its student, on this computer.", page: "services" });
    if (ps.on.names_check) will.push({ text: `Look for names in answers on this computer${ps.on.hold_unsure ? " and hold back unsure pages" : ""}.`, page: "privacy" });
    if (g.grade_in === "gradescope") will.push({ text: "Make one PDF per student for Gradescope.", page: "grading" });
    if (g.grade_in === "paper") will.push({ text: "Leave the grading to the graders, on the booklets themselves.", page: "grading" });
    if (g.grade_in === "gradeloop" && s.grade) {
      if (aiRows(c) && g.ai.service !== "none")
        will.push({ text: `Use ${SERVICE_NAME[g.ai.service]}${g.ai.service === "bedrock" ? ` (${g.ai.region})` : ""}, model ${g.ai.model}, for AI-assisted grading${ps.on.ai_keeps_nothing ? ", only with retention set to none" : ""}.`, page: "grading" });
      else will.push({ text: "Use no AI service: people grade every answer.", page: "grading" });
      will.push({ text: `Score with rubrics that ${g.scoring === "subtract" ? "start at full marks, items taking off points" : "start at 0, items adding points"}.`, page: "grading" });
    }
    if (s.return && g.grade_in !== "paper") will.push({ text: `Return one graded PDF per student${c.persona.learning_system !== "paper" ? `, and the grades file for ${LS_NAME(c)}` : ""}.`, page: "services" });
    will.push({ text: "Never send cover pages, answers marked never send, or student names to an AI service.", page: null });
    will.push({ text: "Keep a record of use.", page: null });

    if (s.scan_in) you.push({ text: `Put the scans and the class list in their folders before Scan in${ps.on.one_class_list ? ", and delete every other copy of the class list" : ""}.`, page: "before" });
    if (ps.on.names_check) you.push({ text: "Install Ollama and qwen2.5vl:7b before Check for names.", page: "privacy" });
    const solve = show.solutionsBy(c), draft = show.rubricItemsBy(c);
    if (solve || draft) you.push({ text: `Approve the ${solve && draft ? "solutions and rubrics" : solve ? "solutions" : "rubrics"} before grading${solve && g.solutions_by && g.solutions_by !== ME ? `; ${g.solutions_by} solves` : ""}${draft && g.rubric_items_by && g.rubric_items_by !== ME && g.rubric_items_by !== EARLIER ? `, ${g.rubric_items_by} drafts the items` : ""}.`, page: "grading" });
    const graders = (g.graders || []).filter(x => x && String(x.name || "").trim());
    if (g.grade_in === "gradeloop" && graders.length)
      you.push({ text: `Send ${graders.map(x => x.name.trim()).join(", ")} ${graders.length === 1 ? "their grader package" : "their grader packages"}, and add the files they send back.`, page: "grading" });
    if (!c.services.format_only && c.privacy.delete_scans_on) you.push({ text: `Delete the full scans on ${longDate(c.privacy.delete_scans_on)}.`, page: "privacy" });
    if (ps.count) you.push({ text: `Know that you turned off: ${ps.off.map(o => o.label).join(", ")}. Your record of use notes it.`, page: "privacy" });
    return { will, you, badge: ps.badge, shade: ps.shade, count: ps.count };
  }
  function longDate(iso) {
    const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return String(iso);
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()]} ${+m[3]} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1]} ${m[1]}`;
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  // agreement.html: printable, no script, nothing loaded from anywhere. Made from the answers and the signature only, so
  // the same answers and signature always make the same file, and the same sha256.
  function agreementHTML(c, { signed_by, signed_at }) {
    const L = agreementLines(c), li = x => `<li>${esc(x.text)}${x.page ? ` <span class="m">(${esc(PAGE[x.page])})</span>` : ""}</li>`;
    const title = [c.exam.course, c.exam.title, c.exam.term].filter(Boolean).join(", ") || c.exam.folder_name;
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>GradeLoop agreement: ${esc(title)}</title>
<style>body{font:15px/1.5 Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1d1d1f}h1{font-size:21px}h2{font-size:17px;margin-top:22px}
.badge{display:inline-block;padding:4px 10px;border-radius:12px;color:#fff;font-weight:700}.m{color:#555}.sig{margin-top:26px;border-top:1px solid #ccc;padding-top:10px}</style></head><body>
<h1>Your exam's agreement: ${esc(title)}</h1>
<p><span class="badge" style="background:${L.shade}">${esc(L.badge.text)}</span></p>
<h2>GradeLoop will</h2>
<ul>${L.will.map(li).join("\n")}</ul>
<h2>You will</h2>
<ul>${L.you.map(li).join("\n")}</ul>
<p class="sig">Signed by <b>${esc(signed_by)}</b>, ${esc(signed_at)}. Exam folder: ${esc(c.exam.folder_name)}.</p>
<p class="m">Made by GradeLoop from the answers in checkin.json. Each line names the check-in page that set it.</p>
</body></html>
`;
  }
  // The agreement still matches the answers: the agreement made now, with the same signature, has the saved sha256.
  // A change after signing makes them differ, and the page asks for a new signature.
  async function agreementCurrent(c, sha) {
    if (!c.agreement || !c.agreement.sha256) return false;
    return (await sha(agreementHTML(c, c.agreement))) === c.agreement.sha256;
  }
  async function sha256(text) {
    const bytes = new TextEncoder().encode(text);
    if (root.crypto && root.crypto.subtle) { const h = await root.crypto.subtle.digest("SHA-256", bytes); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join(""); }
    return require("crypto").createHash("sha256").update(Buffer.from(bytes)).digest("hex");
  }

  // ------------------------------------------------------------------ the record of use: its five check-in fields
  // (design, checkin.json format 1). The record shows them with who and when; the bug-report summary without any name.
  const recordFields = c0 => GLR.checkinFacts(c0 ? load(c0) : null);

  // ------------------------------------------------------------------ the calendar file (3b): one all-day event
  function ics(dateISO, what = "the full scans") {
    const d = String(dateISO).replace(/-/g, ""), n = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8) + 1));
    const next = `${n.getUTCFullYear()}${String(n.getUTCMonth() + 1).padStart(2, "0")}${String(n.getUTCDate()).padStart(2, "0")}`;
    const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GradeLoop//check-in//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
      `UID:gradeloop-delete-scans-${d}-${Math.random().toString(36).slice(2, 10)}@gradeloop.invalid`, `DTSTAMP:${now}`,
      `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:Delete ${what} (GradeLoop)`,
      "DESCRIPTION:Your GradeLoop agreement says you delete the full scans today. GradeLoop does not delete them\\; you do.",
      "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  }

  // ------------------------------------------------------------------ the board (page 6): display only in phase 1
  function board(c0) {
    const c = settle(clone(c0)), s = c.services, ps = privacyState(c), g = c.grading;
    if (s.format_only) return { squares: [{ id: "format", name: "Format", lit: true, here: true }], tokens: [] };
    const aiGrade = s.grade && aiRows(c) && g.ai.service !== "none";
    const sq = [
      ["checkin", "Check-in", true, ""], ["format", "Format", true, ""], ["questions", "Check questions", ps.on.check_questions, ""],
      ["print", "Print", s.print, ""], ["solutions", "Solutions and rubrics", (s.ai_solutions || s.ai_rubrics || s.grade) && g.grade_in !== "paper", "any time before Grade"],
      ["examday", "Exam day", true, ""], ["scan", "Scan in", s.scan_in, "you first: scans and class list in their folders"],
      ["names", "Check names", s.scan_in && ps.on.names_check && g.grade_in === "gradeloop", ""],
      ["grade", aiGrade ? "Grade AI-assisted" : "Grade", s.grade, aiGrade ? "opens when solutions and rubrics are approved" : ""],
      ["return", "Return", s.return && g.grade_in !== "paper", ""], ["record", "Record of use", true, ""], ["next", "Next exam", true, ""],
    ].map(([id, name, lit, note]) => ({ id, name, lit: !!lit, note, here: false }));
    const done = c.agreement ? 1 : 0;   // the check-in is done once signed: the exam is at the next lit square
    const at = sq.findIndex((x, i) => i >= done && x.lit); if (at >= 0) sq[at].here = true;
    const tokens = [...chatsOf(c)];
    if (c.persona.learning_system === "canvas") tokens.push("Canvas"); else if (c.persona.learning_system === "other" && c.persona.learning_system_other) tokens.push(c.persona.learning_system_other);
    if (s.print) tokens.push("QR codes");
    if (g.grade_in === "gradescope") tokens.push("Gradescope"); else if (g.grade_in === "paper") tokens.push("On paper");
    if (aiGrade) tokens.push(g.ai.service === "bedrock" ? "Bedrock" : "Anthropic");
    const nG = (g.graders || []).filter(x => x && String(x.name || "").trim()).length; if (nG && g.grade_in === "gradeloop") tokens.push(`${nG} grader${nG === 1 ? "" : "s"}`);
    return { squares: sq, tokens };
  }

  const GLC = { FORMAT, PAGE, CHATS, MODELS, REGIONS, PROTECTIONS, SERVICES, ME, EARLIER, LABEL, REQUIRED,
    blank, load, merge, settle, fillDefaults, booklets, show, aiRows, missing, problems, pageReady, twoChatClash, privacyState,
    forbidden, classListNames, stamp, serialize, createExam, pickUp, termCode, folderName, examDetails, diff, applyChanges, changePrompt, parseReply,
    agreementLines, agreementHTML, agreementCurrent, sha256, longDate, recordFields, ics, board, get, set, esc };
  if (typeof module !== "undefined" && module.exports) module.exports = GLC; else root.GLC = GLC;
})(typeof window !== "undefined" ? window : globalThis);
