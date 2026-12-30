// GradeLoop: Publish, what an assignment's Typeset ends with in place of a print file (docs/ASSIGNMENT_ROUTE_INTERFACE.md,
// sections 1 and 2; rulings E133, E139, E140). Two things are made from the approved version, and nothing else:
//   studentPackage: the one file students open in the GradeLoop Student Submission app. It holds only what a student may see, and is
//     built from the closed lists of keys below, never by copying the record and taking things out.
//   examJson: exam\exam.json, the layout the intake of submissions fills: one page a piece, every page the same size.
//
// Step: 1 Typeset. Runs in the browser (window.GLPB) and in Node (module.exports), unchanged. No file and no network here.
"use strict";
(function (root) {
  const GLI = typeof module !== "undefined" && module.exports ? require("./gl_intake.js") : root.GLI;
  const FORMAT = "gradeloop-student-package-1.0", MAX_BYTES = 1024 * 1024;   // the app keeps the package in the browser's small store
  const PAGE = { width: 215.9, height: 330.2 }, BOX = [15, 20, 200.9, 312];
  // the closed lists of keys, in the order written; the keys after "?" are written only when they say something
  const KEYS = { package: ["format", "assignment_fingerprint", "id", "courseCode", "title", "term", "kind", "inputMode", "preamble", "problems", "?reference"],
    problem: ["id", "name", "description", "subsections"], unit: ["id", "name", "description", "points", "submissionType", "?minWords", "?maxImages", "?max_characters", "?max_pages", "?page_group"] };
  const TYPE = { typed: "Text", image: "Image", typed_and_image: "Text and Image", handwritten: "Handwritten" };
  const ordered = (keys, o) => { const out = {}; for (const k of keys) { const q = k.replace("?", ""); if (k[0] !== "?") out[q] = o[q]; else if (o[q] !== undefined && o[q] !== null && o[q] !== "") out[q] = o[q]; } return out; };

  // The instructor's words as the app shows them: plain text, $mathematics$ and figures. The app draws no Markdown, so
  // emphasis marks go and a list's marks become plain dashes; mathematics is never touched. figures: { Q1_1: data URL }.
  function studentWords(text, figures) {
    const out = [], drawn = String(text || "").replace(/\r\n?/g, "\n").replace(GLI.FIGLINE(), (m, nm, say) => { const url = figures[nm.toUpperCase()] || figures[nm]; if (!url) throw new Error(`no image for ${nm}`);
      return `\n![${say.replace(/[\[\]\r\n]/g, " ").replace(/\s+/g, " ").trim()}](${url})\n`; });
    for (const ln of drawn.split("\n")) {
      out.push(ln.replace(/^#{1,6}\s+/, "").replace(/^(\s*)[*+]\s+/, "$1- "));
    }
    const keep = [], hold = m => { keep.push(m); return `\u0001${keep.length - 1}\u0001`; };
    let t = out.join("\n").replace(/^!\[[^\]]*\]\(data:[^)]*\)$/gm, hold).replace(/\$\$[\s\S]+?\$\$/g, hold).replace(/(?<!\\)\$(?:\\\$|[^$\n])+?\$/g, hold);
    t = t.replace(/\*\*(\S[\s\S]*?)\*\*/g, "$1").replace(/(^|[^\w*])\*(\S[^*\n]*?)\*(?![\w*])/g, "$1$2").replace(/`([^`\n]+)`/g, "$1").replace(/\\([%#_&$])/g, "$1");
    return t.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]).replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  }
  // A part written as a paragraph: its label and the points Bring in read there are not its words. One rule, gl_intake.js's own, so the
  // printed page and the student package say the same; every other "(n points)" is the instructor's own and stays (E170).
  const ownWords = (t, points) => GLI.ownWords(String(t || ""), points);
  // the line that names a reference PDF is not in the package: Publish puts the PDF beside it, to be uploaded too
  const refWords = t => String(t || "").split("\n").filter(l => !/\[REFERENCE SHEET:/i.test(l)).join("\n");
  const pointers = t => t.replace(/\[REFERENCE:\s*([^\]]*)\]/g, "($1)");

  // rec: the version's record; gate: GLI.gate's result on the folder of that version; meta: { course, title, term } from the
  // check-in; fingerprint: the version's. Returns the package as an object, its keys in the order written.
  function studentPackage({ rec, gate, meta, fingerprint, figures }) {
    if (!/^[0-9a-f]{64}$/.test(fingerprint || "")) throw new Error("the version has no fingerprint");
    const groups = pageGroups(rec.units), gu = new Map(gate.units.map(u => [u.n, u])), W = t => studentWords(pointers(t), figures), problems = [];
    let lastP = null, lastS = null;
    for (const u of rec.units) {
      const g = gu.get(u.n); let p = problems.at(-1);
      if (!p || p.q !== u.question) {
        const own = rec.labels === "generic", tok = (g.label_as_written.match(/^[^(]+/) || [u.question])[0].trim(), rest = String(g.question_heading || "").slice(tok.length).replace(/^[\s.:)\u2013-]+/, "").trim();
        p = { q: u.question, o: { id: u.question, name: own ? `Question ${u.question}${rest ? ": " + rest : ""}` : (g.question_heading || tok), description: W(u.part === null ? g.body : g.stem), subsections: [] } };
        p.o.name = p.o.name.replace(/\*\*/g, "").replace(/\s*[.:]$/, ""); problems.push(p); lastP = lastS = null;
      }
      // the words above a sub-part go before its first sub-part, as on the printed exam
      const lead = [u.sub && u.part !== lastP ? g.stem_part : "", u.level4 && `${u.part}|${u.sub}` !== lastS ? g.stem_sub : ""].filter(Boolean).map(t => ownWords(t)); lastP = u.part; lastS = `${u.part}|${u.sub}`;
      const text = GLI.takesText(u.arrives), image = GLI.takesImage(u.arrives);
      p.o.subsections.push(ordered(KEYS.unit, { id: GLI.qid(u.n), name: `${u.name}${g.title ? " " + g.title : ""}`.replace(/\*\*/g, ""), description: u.part === null ? "" : W([...lead, ownWords(g.body, g.points)].join("\n\n")), points: u.points,
        submissionType: TYPE[u.arrives], minWords: text ? u.min_words : null, maxImages: image ? u.max_images : null, max_characters: text ? u.max_characters : null, ...(GLI.isHand(u) ? { max_pages: u.max_pages || 1, page_group: groups.get(u.n) } : {}) }));
    }
    const ref = W(refWords(gate.reference));
    return ordered(KEYS.package, { format: FORMAT, assignment_fingerprint: fingerprint, id: rec.exam_id, courseCode: meta.course, title: meta.title, term: meta.term, kind: rec.kind, inputMode: rec.units.some(GLI.isHand) ? "handwritten" : "electronic",
      preamble: W(gate.instructions), problems: problems.map(p => ordered(KEYS.problem, p.o)), reference: ref });
  }
  // every key of a package that is not in the closed lists, or is missing from them: none, or the package is not given out
  function strayKeys(pkg) {
    const bad = [], look = (o, keys, at) => { const all = keys.map(k => k.replace("?", "")), need = keys.filter(k => k[0] !== "?");
      for (const k of Object.keys(o)) if (!all.includes(k)) bad.push(`${at}.${k}`); for (const k of need) if (o[k] === undefined || o[k] === null) bad.push(`${at}.${k} missing`); };
    look(pkg, KEYS.package, "package"); for (const p of pkg.problems || []) { look(p, KEYS.problem, "problem"); for (const u of p.subsections || []) look(u, KEYS.unit, "unit"); }
    return bad;
  }
  // the page groups of a record (E194): { unit's place: "g1" }, numbered in order; a unit alone has none
  function pageGroups(units) { const out = new Map(); let k = 0; for (const r of GLI.pageRuns(units)) if (r.length > 1) { k++; for (const u of r) out.set(u.n, "g" + k); } return out; }
  const packageText = pkg => JSON.stringify(pkg, null, 1) + "\n";
  const safe = t => String(t || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const withoutCourse = m => (typeof module !== "undefined" && module.exports ? require("./gl_checkin.js") : root.GLC).titleWithoutCourse(m.course, m.title);
  const packageName = meta => `${safe(String(meta.course).replace(/\s+/g, "")) || "COURSE"}_${safe(withoutCourse(meta)) || "Assignment"}_OPEN_IN_APP.json`;      // the course once (E170)
  // a short code for the assignment, letters and digits, up to 10: ENG6HW1, EEC130BLB3
  function code(course, title, kind) {
    const cc = String(course || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), n = (String(title || "").match(/\d+/) || [""])[0].slice(0, 2), k = (kind === "lab" ? "LB" : "HW") + n;
    const num = (cc.match(/\d+[A-Z]{0,2}$/) || [""])[0]; return ((cc + k).length <= 10 ? cc + k : num + k).slice(0, 10);
  }

  // exam\exam.json, without its layout code (layoutOf adds it): one box a unit, one page a piece. page and rect_mm are the
  // piece Check for names and AI assistance may see: the typed one, else the first image, which is graded by people only.
  // A typed box carries answer_type and no arrives, so its printed text is read as an answer is (ruling P1 of 24 December).
  // A handwritten unit has a page for each page it may have, of kind "page". Parts that share a page each hold the whole page,
  // and their boxes name the group and the parts it holds (E194).
  // never: the names of units whose answers are never sent (the question check's "keep the question, but never send").
  function examJson({ rec, meta, fingerprint, never = [] }) {
    let page = 0; const groups = pageGroups(rec.units), boxes = rec.units.map(u => {
      const pieces = [...(GLI.takesText(u.arrives) ? [{ kind: "typed" }] : []), ...Array.from({ length: GLI.takesImage(u.arrives) ? u.max_images : 0 }, (_, k) => ({ kind: "image", k: k + 1 })), ...Array.from({ length: GLI.isHand(u) ? u.max_pages || 1 : 0 }, (_, k) => ({ kind: "page", k: k + 1 }))].map(p => ({ ...p, page: ++page, rect_mm: BOX.slice() }));
      return { page: pieces[0].page, rect_mm: BOX.slice(), name: u.name, wording: u.name, points: u.points, people_only: GLI.pageRuns(rec.units).find(r => r.includes(u)).some(x => !x.ai || never.includes(x.name)),      // a shared page goes whole, so one part for people only makes all of them so
        drawn: false,
        unit_id: GLI.qid(u.n), answer_type: u.arrives.replace(/_/g, " "), form: "written", ...(groups.has(u.n) ? { page_group: groups.get(u.n), page_holds: rec.units.filter(x => groups.get(x.n) === groups.get(u.n)).map(x => x.name) } : {}), pieces }; });
    return { code: code(meta.course, meta.title, rec.kind), title: meta.title, course: meta.course, term: meta.term, kind: rec.kind, pages: page, identity: [], page_roles: Array(page).fill("exam"),
      uncoded_pages: [], printed_pages: page, formula_sheets: [], instructions: "", paper: { page: { ...PAGE } }, booklets: [], printed_by: "GradeLoop publish", exam_record: { version: rec.version, fingerprint }, boxes };
  }
  async function layoutOf(ex) {
    const full = await GLI.sha256Hex(GLI.canonical({ pages: ex.pages, paper: ex.paper, boxes: ex.boxes.map(b => ({ unit_id: b.unit_id, pieces: b.pieces })) })); const { code: c, title, ...rest } = ex;
    return { code: c, title, layout: full.slice(0, 8).toUpperCase(), ...rest };
  }
  const GLPB = { FORMAT, KEYS, MAX_BYTES, PAGE, BOX, studentWords, studentPackage, pageGroups, strayKeys, packageText, packageName, code, examJson, layoutOf };
  if (typeof module !== "undefined" && module.exports) module.exports = GLPB; else root.GLPB = GLPB;
})(typeof window !== "undefined" ? window : globalThis);
