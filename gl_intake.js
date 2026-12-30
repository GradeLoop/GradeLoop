// GradeLoop: the prepared-folder intake. This file holds the gate: GradeLoop's exact check of a pre-prepared folder.
//
// Step: 1 Typeset (the intake route, E17, E25). The contract is docs/INTAKE_INTERFACE.md (revision 8);
// the rules are the input spec, prompts/stage1/GRADELOOP_INPUT_SPEC_v0.7.md, section 7, and the coordinator's
// prototype GRADELOOP_GATE_PROTOTYPE_v0.4.py where the two agree. Where they differ, the spec rules (interface
// section 8): no final answer in either file stops (no-final-answer); no END OF FILE is only reported.
//
// What it does: it reads the folder's Markdown files and images as they come, proposes a role for each file by
// its content, reads the answer units of the exam, the solutions and the rubric, and lists what stops the folder,
// what it repaired, and what it points out. Each finding is { kind, code, files, units, text }, where text is one
// plain sentence the instructor can paste to a chat assistant. It never changes the folder: repairs are made to the
// copy it reads, and the repaired texts are returned for the next steps.
//
// It is exact: the same folder gives the same result, in the same order, every time (E23). It makes no network
// call and no model call. It reads no student data: a prepared folder holds none (spec section 1).
//
// In the browser it is window.GLI; in Node, require("./gl_intake.js") (interface 12.1, N16).
(function (root) {
  "use strict";

  // --- small helpers -------------------------------------------------------------------------------------------
  const CITE = /\[cite(?:_start|_end)?(?::[^\]]*)?\]/g;
  const SKIP = /^(notes for the instructor|changes made|exam details|assignment details|instructions|reference material|grading rubric|honor code)\b/i;
  const PTS = /\((\d+(?:\.\d+)?)\s*(?:points?|pts?\.?)\)/i;
  const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };
  const FIG = /\[(SOLUTION FIGURE|FIGURE)\s+(Q\d+_\d+(?:_solution(?:_[a-h])?)?)\s*:/gi;
  const IMGLINK = /!\[[^\]]*\]\(([^)]+)\)/g;
  const IMAGE = /\.(png|jpe?g)$/i;
  const SOLNAME = /_solution(_[a-h])?$/;
  // How an answer arrives (spec 0.7, section 3): the tag in square brackets after a unit's points. Capitals and spaces do
  // not matter; anything else is not a tag GradeLoop knows. arrives: handwritten, typed, image, typed_and_image.
  const TAG = /\[(?!\s*(?:SOLUTION\s+FIGURE|FIGURE|REFERENCE)\b)([^\]\n]*)\]/i;
  const MAX = { words: 800, images: 5, all_images: 8, characters: 4000, pages: 20 };   // E140 (one page a typed answer), the coordinator's 0650, and E143 (8 images an assignment)
  function readTag(raw) {
    const t = raw.toLowerCase().replace(/\s+/g, " ").replace(/ ?, ?/g, ", ").trim(); let m;
    if ((m = t.match(/^handwritten(?:, up to ([1-9]\d*) pages?)?$/))) return { arrives: "handwritten", max_pages: m[1] ? +m[1] : null };
    if ((m = t.match(/^typed(?:, at least ([1-9]\d*) words)?$/))) return { arrives: "typed", min_words: m[1] ? +m[1] : null };
    if ((m = t.match(/^(typed and )?image(?:, up to ([1-9]\d*))?$/))) return { arrives: m[1] ? "typed_and_image" : "image", max_images: m[2] ? +m[2] : 1 };
    return { unknown: true, not_taken: /^(code|file|file upload|upload|matlab|matlab ?grader)\b/.test(t) };
  }
  const tagOf = u => u.arrives === "handwritten" ? `[handwritten${u.max_pages > 1 ? `, up to ${u.max_pages} pages` : ""}]` : u.arrives === "typed" ? `[typed${u.min_words ? `, at least ${u.min_words} words` : ""}]` : `[${u.arrives === "image" ? "image" : "typed and image"}${u.max_images > 1 ? `, up to ${u.max_images}` : ""}]`;
  const takesText = a => a === "typed" || a === "typed_and_image", takesImage = a => a === "image" || a === "typed_and_image";
  // Handwritten answers of an assignment (E187, E193, E194): max_pages, the most pages a student may hand in for the unit, 1 when
  // the record does not say; shares_page, true when the unit is written on the same page or pages as the unit just above it.
  // Parts of one problem only, one after another, so a page group is a run of units, and its members carry one max_pages.
  const isHand = u => isElectronic(u) && u.arrives === "handwritten";
  const maySharePage = (us, u) => { const i = us.indexOf(u), p = us[i - 1]; return i > 0 && isHand(u) && isHand(p) && p.question === u.question; };
  // the units in runs: each unit alone, or a page group. Given as lists of units, in order
  const pageRuns = us => us.reduce((a, u) => { if (a.length && isHand(u) && u.shares_page) a.at(-1).push(u); else a.push([u]); return a; }, []);
  const runOf = (us, u) => pageRuns(us).find(r => r.includes(u));
  // what the AI may read: typed text, and handwriting, every page of it (E200)
  const aiMay = u => takesText(u.arrives) || isHand(u);
  // the coordinator writes every word on a screen (E107): these lines wait for them, by their number in
  // docs/ASSIGNMENT_ROUTE_INTERFACE.md, section 4. No release goes out while a line here still holds a placeholder.
  // The coordinator's words for the assignment route (words 1.0, E107), by their key; {...} is what the program fills in.
  const SAY = {
    "1": "{units}: GradeLoop does not know this answer tag. Use one of: [handwritten], [handwritten, up to N pages], [typed], [typed, at least N words], [image], [image, up to N], [typed and image], [typed and image, up to N].",
    "1b": "{units}: a tag goes at the end of an answer unit's heading, not on a question with parts. Move the tag to each part.",
    "2": "{units}: GradeLoop does not take this kind of answer. Ask for the answer in handwriting, as typed text, as an image, or as typed text and an image.",
    "3": "{units}: an exam is printed and answered by hand, so every answer unit is [handwritten]. Remove the tag, or make this an assignment instead of an exam.",
    "5": "Words: a whole number from {range}. A typed answer holds at most about 800 words.",
    "5b": "Images: a whole number from {range}.",
    "5f": "Pages: a whole number from {range}.",
    "5g": "Only parts of the same problem can share a page.",
    "5c": "{units}: two dollar signs on one line are read as math in the GradeLoop Student Submission app. Write \"USD 5\" or \"5 dollars\" instead of \"$5\".",
    "5d": "{units}: students see this table as typed text, not as a table. If the layout matters, give the table as a figure.",
    "5e": "An assignment takes at most 8 images in all, and at most 5 for one answer unit.",
    "8": "{name}: an image is graded by people only in this release." };
  const WAIT = (n, what) => SAY[n].replace(/\{\w+\}/, () => what);
  const EOF_LINE = /^\s*END OF FILE\s*$/;
  // points are compared exactly: decimals are held as thousandths
  const milli = v => Math.round(parseFloat(v) * 1000);
  const show = m => String(m / 1000);
  const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const base = p => p.split(/[\\/]/).pop();
  const stem = p => base(p).replace(/\.[^.]+$/, "");
  const list = a => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];

  // the question's number as GradeLoop counts it, and its label as the instructor wrote it
  function qnum(t) {
    const m = t.trim().match(/^((?:problem|question|q)?\s*([0-9]+|[ivx]+))(?![a-z0-9])/i);
    if (!m) return null;
    const v = m[2].toLowerCase();
    const n = /^\d+$/.test(v) ? String(parseInt(v, 10)) : ROMAN[v] ? String(ROMAN[v]) : null;
    return n ? { n, tok: m[1].trim() } : null;
  }

  // --- reading one file into its answer units (spec sections 3 and 5; interface section 8, depth by nesting) ----
  // exam: on an exam only a tag GradeLoop knows is read as one; any other bracket text that ends a heading stays part of
  // the heading, as in 1.4.2 (coordinator, 24 December 2026, 19:50)
  function parse(text, exam = false) {
    const isTag = g => g && !(exam && readTag(g[1].trim()).unknown) ? g : null, endTag = t => isTag(t.match(new RegExp(TAG.source + "\\s*$", "i")));
    const L = text.replace(/\r\n?/g, "\n").split("\n");
    const nodes = new Map(), order = [], qpts = new Map(), qtok = new Map(), sections = { details: [], instructions: [], reference: [] };
    let q = null, p = null, s = null, cur = null, qLevel = 0, pLevel = 0, sLevel = 0, skipping = false, section = null, preamble = [];
    const node = (qq, pp, ss, ll, extra) => {
      const key = [qq, pp || "", ss || "", ll || ""].join("|");
      if (!nodes.has(key)) { nodes.set(key, Object.assign({ key, q: qq, part: pp || null, sub: ss || null, l4: ll || null, points: null, tag: null, line: li, body: [] }, extra || {})); order.push(key); }
      return nodes.get(key);
    };
    // where each points phrase was read (line and phrase), so the zip's Markdown can carry a changed value (revision 10)
    let li = -1;
    const setPts = (n, t) => { const w = t.replace(PTS, " "), e = endTag(w); n.title = (e ? w.slice(0, e.index) : w).replace(/\s+/g, " ").trim(); const m = t.match(PTS); if (m) { n.points = milli(m[1]); n.ptsAt = { line: li, phrase: m[0] }; }
      const g = endTag(m ? t.slice(m.index + m[0].length) : t); if (g) { n.tag = g[1].trim(); n.tagAt = { line: li, phrase: g[0].trim() }; } return m; };
    for (const ln of L) {
      li++;
      if (EOF_LINE.test(ln)) continue;
      const h = ln.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        const lev = h[1].length, t = h[2].trim();
        const sk = t.match(SKIP);
        if (sk) { skipping = true; cur = null; section = /details/i.test(sk[1]) ? "details" : /instructions/i.test(sk[1]) ? "instructions" : /reference/i.test(sk[1]) ? "reference" : null; continue; }
        if (q && lev > qLevel) {
          const pm = t.match(/^\(?([a-h])\)\s*(.*)$/), sm = t.match(/^\(?([ivx]+)[.)]\s*(.*)$/i);
          if (pm && !(s && lev > sLevel) && !(p && pLevel && lev > pLevel)) {
            skipping = false; p = pm[1]; s = null; pLevel = lev; sLevel = 0; cur = node(q, p, null, null); setPts(cur, pm[2]); continue;
          }
          if (sm && p && (!pLevel || lev > pLevel) && !(s && lev > sLevel)) {
            skipping = false; s = sm[1].toLowerCase(); sLevel = lev; cur = node(q, p, s, null); setPts(cur, sm[2]); continue;
          }
          if (s && lev > sLevel) {
            const lm = t.match(/^\(?([A-Za-z0-9]+)[.)]\s*(.*)$/);
            const tok = lm ? lm[1] : t.split(/\s+/)[0];
            skipping = false; cur = node(q, p, s, tok, { l4tok: tok }); setPts(cur, lm ? lm[2] : t); continue;
          }
          if (cur && !skipping) cur.body.push(ln);
          continue;
        }
        const qn = qnum(t);
        if (qn) {
          skipping = false; q = qn.n; p = s = null; qLevel = lev; pLevel = sLevel = 0;
          if (!qtok.has(q)) qtok.set(q, qn.tok);
          cur = node(q, null, null, null);
          const m = setPts(cur, t); if (m) qpts.set(q, milli(m[1]));
          continue;
        }
        continue;
      }
      if (skipping) { if (section) sections[section].push(ln); continue; }
      if (!q) { preamble.push(ln); continue; }
      const b = !pLevel && !s && ln.match(/^\s*(?:\*\*)?\(([a-h])\)(?:\*\*)?\s*(.*)$/);
      if (b) {
        p = b[1]; cur = node(q, p, null, null);
        const r = b[2].trim(), m = r.match(new RegExp("^" + PTS.source, "i")) || r.slice(0, 40).match(PTS);
        if (m) { cur.points = milli(m[1]); cur.ptsAt = { line: li, phrase: m[0] }; }
        // a tag right after the points of a part written as a paragraph; it is not one of the part's words
        const g = m && isTag(r.slice(m.index + m[0].length).match(new RegExp("^\\s*" + TAG.source, "i")));
        if (g) { cur.tag = g[1].trim(); cur.tagAt = { line: li, phrase: g[0].trim() }; }
        cur.body.push(g ? ln.replace(g[0].trim(), "").replace(/[ \t]{2,}/g, " ") : ln); continue;
      }
      if (cur) cur.body.push(ln);
    }
    const all = order.map(k => nodes.get(k));
    const hasChild = n => all.some(c => c !== n && c.q === n.q && (n.part === null ? c.part !== null : n.sub === null ? c.part === n.part && c.sub !== null : n.l4 === null ? c.part === n.part && c.sub === n.sub && c.l4 !== null : false));
    const leaves = all.filter(n => !hasChild(n));
    for (const n of all) {
      const tok = qtok.get(n.q) || n.q;
      const tail = (n.part ? `(${n.part})` : "") + (n.sub ? `(${n.sub})` : "") + (n.l4 ? `(${n.l4})` : "");
      n.name = n.q + tail; n.label_as_written = tok + tail;
    }
    return { all, leaves, qpts, qtok, sections, preamble };
  }

  // The zip's exam or solutions Markdown, as the version now stands (revision 10; coordinator, 20:22): only the points
  // phrases change, in the instructor's own style ("(5 pts.)" stays "pts.", "(1 point)" singular); a question's or a
  // part's own stated points become its units' sum, and a stated total the version's total. Every other byte is as
  // brought. Returns { text, changed: [label...] }; a file whose units do not line up with the version is left as it is.
  function rewritePoints(text, rec, types = false) {
    const P = parse(text), lv = P.leaves, out = { text, changed: [] };
    if (lv.length !== rec.units.length) return out;
    const L = text.split("\n"), want = new Map();
    lv.forEach((n, i) => want.set(n, milli(rec.units[i].points)));
    for (const n of P.all) if (!want.has(n)) { const kids = lv.filter(c => c.q === n.q && (n.part === null || (c.part === n.part && (n.sub === null || (c.sub === n.sub && n.l4 === null)))));
      if (kids.length) want.set(n, kids.reduce((a, c) => a + want.get(c), 0)); }
    const fmtNum = m => String(m / 1000);
    const phrase = (old, m) => { const v = fmtNum(m), one = m === 1000;
      return old.replace(/\d+(?:\.\d+)?/, v).replace(/\b(points?|pts?)(\.?)(?=\s*\))/i, (w, word, dot) => {
        const pl = /^points?$/i.test(word) ? (one ? "point" : "points") : (one ? "pt" : "pts"); return (word[0] === word[0].toUpperCase() ? pl[0].toUpperCase() + pl.slice(1) : pl) + dot; }); };
    for (const [n, m] of want) if (n.ptsAt && n.points !== m) {
      const ln = L[n.ptsAt.line], at = ln.indexOf(n.ptsAt.phrase); if (at < 0) continue;
      L[n.ptsAt.line] = ln.slice(0, at) + phrase(n.ptsAt.phrase, m) + ln.slice(at + n.ptsAt.phrase.length); out.changed.push(n.label_as_written);
    }
    // an assignment's questions file (types): a unit whose type or counts were changed gets the tag that says so
    if (types && rec.units.every(isElectronic)) lv.forEach((n, i) => {
      const now = tagOf(rec.units[i]), was = n.tag === null ? "[typed]" : tagOf({ min_words: null, max_images: null, ...readTag(n.tag) }); if (now === was) return;
      const j = (n.tagAt || n.ptsAt || n).line; if (n.tagAt) L[j] = L[j].replace(n.tagAt.phrase, () => now);
      else { const m = L[j].match(PTS); L[j] = m ? L[j].slice(0, m.index + m[0].length) + " " + now + L[j].slice(m.index + m[0].length) : L[j].replace(/\s*$/, "") + " " + now; }
      out.changed.push(n.label_as_written); });
    let t = L.join("\n");
    const st = t.match(/total (?:number of )?points (?:is|:)\s*(\d+(?:\.\d+)?)/i), tot = milli(rec.total);
    if (st && milli(st[1]) !== tot) { const i = st.index + st[0].lastIndexOf(st[1]); t = t.slice(0, i) + fmtNum(tot) + t.slice(i + st[1].length); out.changed.push("total"); }
    out.text = t; return out;
  }

  // --- roles: what each file looks like (spec section 1: files are named as the instructor likes) ----------------
  const QG = () => typeof module !== "undefined" && module.exports ? require("./gl_question_check.js") : root.QC;
  const isUnsure = name => /(^|\/)unsure\.md$/i.test(name);
  function role(name, text) {
    const low = text.toLowerCase(), n = name.toLowerCase();
    if (isUnsure(name)) return "unused";      // the fast route's list of what its assistant guessed: its rows name every part, so it reads like solutions (R9)
    const rub = /rubric kind|grading rubric|kind:\s*[ab]\b|deductions:/.test(low) || (/deductions:|kind:\s*[ab]\b|rubric kind|kind [ab]\b|subtract|start at \*\*/.test(low) && n.includes("rubric"));
    const sol = /worked solution|^\s*\**solution:?\**/m.test(low);
    const exam = /^#+\s*(?:exam|assignment) details/m.test(low);
    if (rub && n.includes("rubric")) return "rubric";
    if (rub && !sol) return "rubric";
    if (sol) return "solutions";
    if (exam) return /as_?written|as written/.test(n) ? "unused" : "exam";
    return "unused";
  }

  // the exam's content: what is printed or graded, without the record sections
  function content(text) {
    const keep = []; let skip = false;
    for (const ln of text.split("\n")) {
      const h = ln.match(/^#{1,6}\s+(.*)$/);
      if (h) skip = /^(notes for the instructor|changes made)\b/i.test(h[1].trim());
      if (!skip) keep.push(ln);
    }
    return keep.join("\n");
  }

  // the final answer under a unit, and the rubric's items (spec section 6)
  function finalOf(n) { const m = n.body.join("\n").match(/final answer:?\**\s*(.+)/i); return m ? m[1].trim() : null; }
  function itemsOf(n) {
    const out = [];
    for (const ln of n.body) {
      let m = ln.match(/^\s*-\s*\(?\+?(\d+(?:\.\d+)?)\s*(?:pts?\.?|points?)\)?\s*:?\s*(.*)$/i);
      if (m) { out.push({ pts: milli(m[1]), text: m[2].trim() }); continue; }
      m = ln.match(/^\s*-\s*[\u2212\u2013-]\s*(\d+(?:\.\d+)?)\s*(?:pts?\.?|points?)?\s*:\s*(.*)$/i);
      if (m) out.push({ pts: -milli(m[1]), text: m[2].trim() });
    }
    return out;
  }
  function commonErrors(n) {
    const t = n.body.join("\n"), i = t.search(/common errors to watch for/i);
    return i < 0 ? "" : t.slice(i).replace(/^.*common errors to watch for:?\**\s*/i, "").trim();
  }
  function workedOf(n) {
    return n.body.filter(l => !/final answer/i.test(l))
      .map(l => l.replace(/^\s*(?:\*\*)?\([a-h]\)(?:\*\*)?\s*/, "").replace(PTS, "").replace(/\**\s*(worked )?solution:?\s*\**/i, ""))
      .join("\n").replace(/\s+/g, " ").trim();
  }

  // the answer form proposed for a unit (spec section 3, "How the student answers")
  function formOf(n) {
    const lines = n.body;
    for (let i = 0; i < lines.length; i++) {
      if (!/^\s*A\)\s+\S/.test(lines[i])) continue;
      const ch = []; let j = i;
      while (j < lines.length && (lines[j].match(/^\s*([A-H])\)\s+\S/) || [])[1] === "ABCDEFGH"[ch.length]) { ch.push("ABCDEFGH"[ch.length]); j++; }
      if (ch.length >= 2) return { form: "mc", choices: ch, figure: null };
    }
    const body = lines.join("\n"), w = body.search(/\b(sketch|draw|mark)\b/i);
    if (w >= 0) {
      FIG.lastIndex = 0; let m;
      while ((m = FIG.exec(body))) if (m.index > w && m[1].toUpperCase() === "FIGURE") return { form: "draw_on_figure", choices: [], figure: m[2] };
    }
    return { form: "written", choices: [], figure: null };
  }

  // KaTeX, as Print typesets it (GradeLoop_print.html, math()): the same options, so what passes here prints
  function typesetter() {
    if (root.katex) return root.katex;
    try { if (typeof require === "function") return require((typeof __dirname !== "undefined" ? __dirname + "/" : "./") + "lib/katex/katex.min.js"); } catch (e) {}
    return null;
  }
  function mathErrors(text, K) {
    const bad = [], tryIt = (tex, display) => {
      try { K.renderToString(tex, { displayMode: display, throwOnError: true, output: "html", strict: "ignore", trust: false }); }
      catch (e) { bad.push(tex.length > 60 ? tex.slice(0, 57) + "..." : tex); }
    };
    let t = text.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
    t = t.replace(/\$\$([\s\S]+?)\$\$/g, (m, x) => { tryIt(x, true); return " "; });
    t.replace(/(?<!\\)\$((?:\\\$|[^$])+?)\$/g, (m, x) => { tryIt(x, false); return " "; });
    return bad;
  }

  // P3 (C3): exam text shown with its formulas typeset, display only; the stored text never changes. Each $$...$$ and
  // $...$ is drawn by KaTeX in Print's options (as mathErrors reads them); a formula KaTeX cannot read is shown as written.
  // Root cause in 1.3: the intake screens wrote this text escaped, and KaTeX was used only inside the gate's check.
  const escH = t => String(t ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function mathHTML(text, K = typesetter()) {
    const t = String(text ?? ""); if (!K) return escH(t);
    const re = /\$\$([\s\S]+?)\$\$|(?<!\\)\$((?:\\\$|[^$])+?)\$/g; let out = "", i = 0, m;
    while ((m = re.exec(t))) {
      out += escH(t.slice(i, m.index)); const disp = m[1] != null;
      try { out += K.renderToString(disp ? m[1] : m[2], { displayMode: disp, throwOnError: true, output: "html", strict: "ignore", trust: false }); } catch (e) { out += escH(m[0]); }
      i = re.lastIndex;
    }
    return out + escH(t.slice(i));
  }

  // one file's text as GradeLoop reads it: no byte mark, no code block around it, no citation marks
  function cleaned(text) {
    let t = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const fence = t.trim().match(/^```[^\n]*\n([\s\S]*)\n```$/); if (fence) t = fence[1] + "\n";
    const cites = (t.match(CITE) || []).length; if (cites) t = t.replace(CITE, "");
    return { t, fence: !!fence, cites };
  }
  // "Assignment details" or "Exam details" (spec section 2). Due: YYYY-MM-DD, a homework's or a lab's; a line that is no such date is
  // not read. Exam date: stays in the file and is not read yet (coordinator, 27 December 2026).
  function detailsIn(lines) {
    const det = {};
    for (const ln of lines) { const m = ln.match(/^\s*(?:[-*]\s*)?\**(title|course|term|instructor|due)\**\s*:\**\s*(.+)$/i); if (m) det[m[1].toLowerCase()] = m[2].trim(); }
    if ("due" in det) { const d = det.due.match(/^\d{4}-\d{2}-\d{2}$/) ? new Date(det.due + "T00:00:00Z") : null; if (!d || isNaN(d) || d.toISOString().slice(0, 10) !== det.due) delete det.due; }
    return det;
  }
  // For the check-in, before Bring in: the details in the folder's one questions file. files: { name: text }. found: how many there are.
  function detailsOf(files) {
    const q = Object.keys(files).filter(n => /\.md$/i.test(n)).map(n => [n, cleaned(files[n]).t]).filter(([n, t]) => role(n, t) === "exam");
    return { found: q.length, details: q.length === 1 ? detailsIn(parse(q[0][1]).sections.details) : {} };
  }

  // --- the gate (spec section 7; interface section 8) -----------------------------------------------------------
  // files: { name: text or bytes }, the folder's files by their path inside it ("figures/Q1_1.png").
  // opts.kind: the check-in's kind of work, "exam" (when absent), "homework" or "lab" (spec 0.7).
  // opts.roles: { name: "exam" | "solutions" | "rubric" | "unused" }, the instructor's choices on the roles table.
  // A gate that could not check everything never passes a folder: with no typesetter it refuses, by name, and the
  // page shows the sentence (coordinator, 17:40: no silent skips). opts.typesetter replaces KaTeX, for the tests.
  function gate(files, opts) {
    opts = opts || {};
    const K = Object.prototype.hasOwnProperty.call(opts, "typesetter") ? opts.typesetter : typesetter();
    if (!K || typeof K.renderToString !== "function") {
      const e = new Error("GradeLoop could not load its mathematics typesetter, so it cannot check this folder. Run the starter again, then choose the folder again.");
      e.name = "GLITypesetterMissing"; throw e;
    }
    const names = Object.keys(files).sort(byName);
    const md = names.filter(n => /\.md$/i.test(n) && typeof files[n] === "string");
    const images = names.filter(n => IMAGE.test(n));
    const findings = [], add = (kind, code, f, u, text) => findings.push({ kind, code, files: f || [], units: u || [], text });
    const stop = (c, f, u, t) => add("stop", c, f, u, t), repair = (c, f, u, t) => add("repair", c, f, u, t), report = (c, f, u, t) => add("report", c, f, u, t);

    // repairs first: what is read is the repaired copy (the folder itself is never changed)
    const texts = {};
    for (const n of md) {
      const { t, fence, cites: c } = cleaned(files[n]);
      if (fence) repair("code-block", [n], [], `${n} was wrapped in a code block; GradeLoop read it without the wrapping.`);
      if (c) { repair("citation-marks", [n], [], `${c} citation mark${c === 1 ? "" : "s"} such as [cite: 2], left by a chat assistant, removed from ${n}.`); }
      texts[n] = t;
    }

    // roles: proposed by content, then the instructor's choices
    const proposed = {}, roles = {};
    for (const n of md) { proposed[n] = role(n, texts[n]); roles[n] = (opts.roles && opts.roles[n]) || proposed[n]; }
    const parsed = {}; for (const n of md) parsed[n] = parse(texts[n], (opts.kind || "exam") === "exam");
    const keys = n => parsed[n].leaves.map(u => u.key).join("\n");
    const by = r => md.filter(n => roles[n] === r);
    const exams = by("exam"), sols = by("solutions"), rubs = by("rubric");
    const result = { roles, proposed, labelsMatch: {}, chosen: { exam: null, solutions: null, rubric: null }, units: [], findings, texts, kind: null,
                     details: {}, instructions: "", reference: "", figures: [], images, total: null, stated_total: null };
    if (!exams.length) { stop("no-exam", [], [], "There is no exam file: GradeLoop found no file with an \"Exam details\" section. Add the exam file, or choose it in the table."); return finish(); }
    const ex = exams[0]; result.chosen.exam = ex;
    if (exams.length > 1) stop("two-exams", exams, [], `${exams.length} files look like the exam: ${list(exams)}. Choose the one to use, and set the others to not used.`);
    for (const n of md) result.labelsMatch[n] = n !== ex && keys(n) === keys(ex) && parsed[n].leaves.length > 0;
    const pick = (cands, code0, code2, kind) => {
      if (!cands.length) { stop(code0, [], [], `There is no ${kind} file. Add it to the folder, or choose it in the table.`); return null; }
      const same = cands.filter(c => result.labelsMatch[c]);
      if (cands.length > 1) stop(code2, cands, [], `${cands.length} files look like the ${kind}: ${list(cands)}.${same.length ? ` The one${same.length === 1 ? "" : "s"} with the same answer units as the exam: ${list(same)}.` : ""} Choose the one to use, and set the others to not used.`);
      return (same.length ? same : cands)[0];
    };
    const sol = pick(sols, "no-solutions", "two-solutions", "solutions");
    const rub = pick(rubs, "no-rubric", "two-rubrics", "rubric");
    result.chosen.solutions = sol; result.chosen.rubric = rub;

    // the exam's answer units and points (spec section 3)
    const E = parsed[ex], units = E.leaves;
    const other = f => f ? new Map(parsed[f].leaves.map(u => [u.key, u])) : new Map();
    const S = other(sol), R = other(rub);
    result.details = detailsIn(E.sections.details);
    result.instructions = E.sections.instructions.join("\n").trim();
    result.reference = E.sections.reference.join("\n").trim();
    const noPts = [];
    for (const u of units) {
      if (u.points === null) { const r = R.get(u.key), s = S.get(u.key); u.points = r && r.points !== null ? r.points : s && s.points !== null ? s.points : null; }
      if (u.points === null) noPts.push(u.label_as_written);
    }
    // how each answer arrives (spec 0.7, sections 3 and 7)
    const work = opts.kind || "exam", exam = work === "exam", tags = new Map(E.all.filter(n => n.tag !== null).map(n => [n.key, { label: n.label_as_written, raw: n.tag, ...readTag(n.tag) }]));
    result.work = work;
    { const leaf = new Set(units.map(u => u.key)), on = [...tags].filter(([k]) => leaf.has(k)).map(([, t]) => t), say = a => list(a.map(t => `${t.label} [${t.raw}]`)), stopOn = (code, n, a) => { if (a.length) stop(code, [ex], a.map(t => t.label), typeof n === "function" ? n(say(a)) : WAIT(n, say(a))); };
      stopOn("tag-on-parts", "1b", [...tags].filter(([k, t]) => !leaf.has(k) && !(exam && t.arrives === "handwritten" && !t.max_pages)).map(([, t]) => t));
      stopOn("tag-unknown", s => `${WAIT(1, s)} Square brackets at the end of a heading are read as an answer tag. Use round brackets, or move the brackets elsewhere in the heading.`, on.filter(t => t.unknown && !t.not_taken));
      stopOn("tag-not-taken", 2, on.filter(t => t.not_taken));
      if (exam) stopOn("exam-not-handwritten", 3, on.filter(t => t.arrives && (t.arrives !== "handwritten" || t.max_pages)));      // an exam's pages are the booklet's own
      else {
        stopOn("pages-too-many", () => WAIT("5f", `1 to ${MAX.pages}`), on.filter(t => t.max_pages > MAX.pages));
        stopOn("words-too-many", 5, on.filter(t => t.min_words > MAX.words));
        stopOn("images-too-many", "5b", on.filter(t => t.max_images > MAX.images));
        const pics = on.filter(t => takesImage(t.arrives)); if (pics.every(t => !(t.max_images > MAX.images)) && allImages(pics) > MAX.all_images) stopOn("images-too-many-in-all", "5e", pics);
      } }
    if (noPts.length) stop("no-points", [ex], noPts, `No points are given for ${list(noPts)}. Write the points in brackets in the heading or right after the label, such as (5 points).`);
    for (const qn of E.all.filter(n => n.part === null)) {
      const under = units.filter(u => u.q === qn.q && u.part !== null);
      if (!under.length || !E.qpts.has(qn.q) || under.some(u => u.points === null)) continue;   // a missing point is one finding, not three
      const sum = under.reduce((a, u) => a + (u.points || 0), 0);
      if (sum !== E.qpts.get(qn.q)) stop("parts-sum", [ex], [qn.label_as_written], `Question ${qn.label_as_written} states ${show(E.qpts.get(qn.q))} points, but its answer units add up to ${show(sum)}.`);
    }
    for (const pn of E.all.filter(n => n.part !== null && n.sub === null && n.points !== null)) {
      const under = units.filter(u => u.q === pn.q && u.part === pn.part && u.sub !== null);
      if (!under.length || under.some(u => u.points === null)) continue;
      const sum = under.reduce((a, u) => a + (u.points || 0), 0);
      if (sum !== pn.points) stop("parts-sum", [ex], [pn.label_as_written], `Part ${pn.label_as_written} states ${show(pn.points)} points, but its sub-parts add up to ${show(sum)}.`);
    }
    const total = units.reduce((a, u) => a + (u.points || 0), 0);
    result.total = total / 1000;
    const st = texts[ex].match(/total (?:number of )?points (?:is|:)\s*(\d+(?:\.\d+)?)/i);
    if (st && !noPts.length) { result.stated_total = parseFloat(st[1]); if (milli(st[1]) !== total) stop("total-differs", [ex], [], `The exam states a total of ${st[1]} points, but its answer units add up to ${show(total)}.`); }

    // the same answer units, and the same points, in all three files (spec sections 5 and 6)
    for (const [f, M, kind] of [[sol, S, "solutions"], [rub, R, "rubric"]]) {
      if (!f) continue;
      const miss = units.filter(u => !M.has(u.key)).map(u => u.label_as_written);
      const ek = new Set(units.map(u => u.key)), extra = parsed[f].leaves.filter(u => !ek.has(u.key)).map(u => u.label_as_written);
      if (miss.length || extra.length) stop("labels-differ", [f], miss.concat(extra), `The ${kind} file does not have the same answer units as the exam: ${miss.length ? `missing ${list(miss)}` : "none missing"}; ${extra.length ? `extra ${list(extra)}` : "none extra"}.`);
      const diff = units.filter(u => M.has(u.key) && M.get(u.key).points !== null && u.points !== null && M.get(u.key).points !== u.points);
      if (diff.length) stop("points-differ", [f], diff.map(u => u.label_as_written), `The ${kind} file gives different points from the exam for ${list(diff.map(u => `${u.label_as_written} (${show(M.get(u.key).points)}, the exam ${show(u.points)})`))}.`);
    }

    // worked solutions and final answers (spec sections 5, 6 and 7)
    if (sol) {
      const empty = units.filter(u => S.has(u.key) && workedOf(S.get(u.key)).length < 20).map(u => u.label_as_written);
      if (empty.length) stop("no-solution", [sol], empty, `The solutions file has no worked solution for ${list(empty)}. Write one after "Solution:" under each.`);
    }
    const noFinal = units.filter(u => !(S.get(u.key) && finalOf(S.get(u.key))) && !(R.get(u.key) && finalOf(R.get(u.key)))).map(u => u.label_as_written);
    if (noFinal.length && (sol || rub)) stop("no-final-answer", [sol, rub].filter(Boolean), noFinal, `There is no final answer for ${list(noFinal)} in either the solutions or the rubric. Add a "Final answer:" line under each.`);
    if (sol && rub) {
      const norm = s => s.replace(/[\s*$`.]/g, "").toLowerCase();
      const dif = units.filter(u => S.get(u.key) && R.get(u.key) && finalOf(S.get(u.key)) && finalOf(R.get(u.key)) && norm(finalOf(S.get(u.key))) !== norm(finalOf(R.get(u.key)))).map(u => u.label_as_written);
      if (dif.length) report("final-answers-differ", [sol, rub], dif, `The solutions and the rubric word the final answer differently for ${list(dif)}. The rubric's is used for grading; you see both when you approve.`);
    }

    // the rubric's kind (spec section 6)
    if (rub) {
      const rt = texts[rub].toLowerCase(), kinds = new Set();
      for (const m of rt.matchAll(/kind:?\s*\**\s*([ab])\b/g)) kinds.add(m[1]);
      if (/subtract|deductions:/.test(rt)) kinds.add("b");
      if (!kinds.size) stop("no-kind", [rub], [], `The rubric does not state its kind. Write "Kind: A" (items add points) or "Kind: B" (items take points off) at the top.`);
      else if (kinds.size > 1) stop("mixed-kinds", [rub], [], `The rubric mixes kinds A and B. Use one kind for the whole exam.`);
      else result.kind = [...kinds][0].toUpperCase();
      if (kinds.has("b") && !/(never|not) (goes|go|fall|falls) below zero|floor/.test(rt)) stop("kind-b-no-floor", [rub], [], `The rubric is kind B but does not state that a unit's score never goes below zero. Add that sentence at the top.`);
      if (result.kind === "A") {
        const bad = units.filter(u => { const r = R.get(u.key); if (!r || u.points === null) return false; const it = itemsOf(r).filter(i => i.pts > 0); return it.length && it.reduce((a, i) => a + i.pts, 0) !== u.points; });
        if (bad.length) stop("kind-a-sum", [rub], bad.map(u => u.label_as_written), `The rubric's items do not add up to the points for ${list(bad.map(u => `${u.label_as_written} (${show(itemsOf(R.get(u.key)).filter(i => i.pts > 0).reduce((a, i) => a + i.pts, 0))} of ${show(u.points)})`))}.`);
      }
    }

    // figures (spec section 4)
    const exC = content(texts[ex]);
    const figsIn = t => { const o = []; FIG.lastIndex = 0; let m; while ((m = FIG.exec(t))) o.push({ kind: m[1].toUpperCase(), name: m[2] }); return o; };
    const exFigs = [...new Set(figsIn(exC).map(f => f.name))];
    const solRefs = [];
    for (const f of [sol, rub]) if (f) { for (const g of figsIn(content(texts[f]))) solRefs.push({ file: f, ...g }); for (const m of texts[f].matchAll(IMGLINK)) solRefs.push({ file: f, kind: "LINK", name: stem(m[1]) }); }
    const have = new Map(images.map(i => [stem(i), i]));
    result.figures = exFigs.filter(n => !SOLNAME.test(n)).map(n => ({ name: n, file: have.get(n) || null }));
    const missing = exFigs.filter(n => !SOLNAME.test(n) && !have.has(n));
    if (missing.length) stop("figure-no-image", [ex], [], `There is no image for ${list(missing)}. Put ${missing.length === 1 ? "it" : "each"} in the figures folder, named as the exam names it (${missing[0]}.png).`);
    const used = new Set(exFigs.concat(solRefs.map(r => r.name)));
    const unused = images.filter(i => !used.has(stem(i)));
    if (unused.length) stop("image-unused", unused.map(base), [], `${list(unused.map(base))} ${unused.length === 1 ? "is" : "are"} used by neither the exam nor the solutions. Remove ${unused.length === 1 ? "it" : "them"} from the folder, or name ${unused.length === 1 ? "it" : "them"} in a placeholder.`);
    const inExam = exFigs.filter(n => SOLNAME.test(n));
    if (inExam.length) stop("solution-figure-in-exam", [ex], [], `The exam names the solution figure ${list(inExam)}. A solution figure goes in the solutions file only.`);
    const badName = [...new Set(solRefs.filter(r => r.kind.startsWith("SOLUTION") && !SOLNAME.test(r.name)).map(r => `${r.file}|${r.name}`))];
    for (const k of badName) { const [f, n] = k.split("|"); stop("solution-figure-name", [f], [], `${f} names a solution figure ${n}; it should be ${n}_solution (the blank figure in the exam keeps ${n}).`); }
    const noBlank = [...new Set(solRefs.filter(r => SOLNAME.test(r.name) && !exFigs.includes(r.name.replace(SOLNAME, ""))).map(r => r.name))];
    if (noBlank.length) stop("solution-figure-no-blank", [sol || rub], [], `The solution figure ${list(noBlank)} has no blank figure ${list(noBlank.map(n => n.replace(SOLNAME, "")))} in the exam.`);

    // reference material (spec section 4)
    const refs = [...exC.matchAll(/\[REFERENCE:([^\]]*)\]/g)].map(m => m[1].trim());
    // a reference sheet as a PDF (spec 0.6, section 4; interface revision 10, E48): one, named, present; another PDF is not used
    const pdfs = names.filter(n => /\.pdf$/i.test(n)), sheets = [...result.reference.matchAll(/\[REFERENCE SHEET:\s*([^\]]+?)\s*\]/gi)].map(m => m[1].trim());
    result.sheet = null;
    if (sheets.length > 1) stop("reference-sheet-many", [ex], [], `The exam names ${sheets.length} reference-sheet PDFs (${list(sheets)}). GradeLoop prints one: combine the sheets into one PDF, put it in the folder, and name only that one.`);
    else if (sheets.length) { const f = pdfs.find(n => base(n).toLowerCase() === sheets[0].toLowerCase());
      if (!f) stop("reference-sheet-missing", [ex], [], `The exam names the reference sheet ${sheets[0]}, which is not in the folder. Put the PDF in the folder, or correct the name in "[REFERENCE SHEET: ...]".`);
      else result.sheet = f; }
    const named = new Set(sheets.map(x => x.toLowerCase()));
    for (const n of pdfs) if (!named.has(base(n).toLowerCase())) report("file-unused", [n], [], `${n} is a PDF the exam does not name. It is left in the folder and never printed; to print it, name it under "Reference material" as [REFERENCE SHEET: ${base(n)}].`);
    if (refs.length && !result.reference.replace(/\s+/g, "")) stop("reference-missing", [ex], [], `The exam points to reference material (${refs[0].slice(0, 60)}) that is not in the folder. Add it under "Reference material" at the end of the exam, or write "handed out separately: ..."; if students draw on it, make it a figure in its question.`);

    // mathematics that does not typeset (spec section 7)
    for (const f of [ex, sol, rub]) if (f) { const bad = mathErrors(content(texts[f]), K); if (bad.length) stop("math-error", [f], [], `In ${f}, the mathematics ${list(bad.slice(0, 3).map(b => `"${b}"`))} cannot be typeset. Write it in standard LaTeX between dollar signs.`); }

    // what is pointed out without stopping (spec section 7)
    const ask = !exam ? [] : units.filter(u => /write your name|student (?:number|id)\b|signature|sign your name/i.test(u.body.join("\n")) && !(opts.questions && QG().askedAtBringIn(exam, u.body.join("\n")) === "stop")).map(u => u.label_as_written);      // a question the check below stops is said once, there (E157, E166)
    const askTop = exam && /write your name|student (?:number|id)\b|signature|sign your name/i.test(E.sections.instructions.join("\n"));
    if (ask.length || askTop) report("asks-identity", [ex], ask, `The exam asks for a name, a student ID or a signature${ask.length ? ` (${list(ask)})` : " (in the instructions)"}. GradeLoop makes its own front page; consider taking this out.`);
    if (/\bon page \d+|\bsee page \d+|\bpage \d+ of\b/i.test(exC)) report("page-reference", [ex], [], `The exam refers to a page of the original paper (such as "see page 9"). The printed pages will differ; consider naming the question or figure instead.`);
    for (const f of [ex, sol, rub]) if (f && !/END OF FILE\s*$/.test(texts[f])) report("no-end-of-file", [f], [], `${f} does not end with the line END OF FILE, so it may have been cut off. Check its end against your original.`);
    for (const n of md) if (roles[n] === "unused") report("file-unused", [n], [], isUnsure(n) ? `${n}: the Unsure list (kept, not used).` : `${n} is not used as the exam, the solutions or the rubric. It is left in the folder and never printed.`);
    // what the students' app would show otherwise than on paper (the coordinator's 0620): two dollar amounts on one line are
    // read as mathematics, and a table is shown as typed
    if (!exam) {
      const near = re => units.filter(u => [u, ...E.all.filter(x => x.q === u.q && x !== u && !units.includes(x))].some(x => x.body.some(l => re.test(l)))).map(u => u.label_as_written);
      const money = near(/(?<!\$)\$\d[^$\n]*\s\\?\$\d/), table = near(/^\s*\|?\s*:?-{3,}:?\s*\|/);
      if (money.length) report("dollar-amounts", [ex], money, WAIT("5c", list(money)));
      if (table.length) report("table", [ex], table, WAIT("5d", list(table)));
    }
    const deep = [...new Set(units.filter(u => u.l4).map(u => u.q))];
    for (const qn of deep) report("labels-deep", [ex], units.filter(u => u.q === qn && u.l4).map(u => u.label_as_written), `Question ${qn} goes four levels deep. GradeLoop's own labels go to three. Use your own labels as written, or change the question in your files.`);

    // the answer units, as the next screens use them (interface section 3.3)
    // GradeLoop's own labels number the questions 1, 2, 3 in order (E44; interface section 3.1.2)
    const place = new Map(); for (const u of units) if (!place.has(u.q)) place.set(u.q, String(place.size + 1));
    for (const u of units) u.name = place.get(u.q) + u.name.slice(u.q.length);
    result.units = units.map((u, n) => {
      const t = tags.get(u.key) || {}, f0 = formOf(u), so = S.get(u.key), r = R.get(u.key);
      const f = !exam && f0.form === "draw_on_figure" ? { form: "written", choices: [], figure: null } : f0;   // no figure is drawn on in the app
      const how = exam ? {} : { arrives: t.arrives || "typed", arrives_set_by: t.arrives ? "gate" : "default", min_words: t.min_words ?? null, max_images: t.max_images ?? null, ...(t.arrives === "handwritten" ? { max_pages: t.max_pages || 1, shares_page: false } : {}), title: u.part === null ? "" : u.title || "", question_heading: (E.all.find(x => x.q === u.q && x.part === null) || {}).title || "" };
      const stemQ = E.all.find(x => x.q === u.q && x.part === null), stemP = u.sub ? E.all.find(x => x.q === u.q && x.part === u.part && x.sub === null) : null;
      const stemS = u.l4 ? E.all.find(x => x.q === u.q && x.part === u.part && x.sub === u.sub && x.l4 === null) : null;
      return { n, name: u.name, label_generic: u.name, label_as_written: u.label_as_written, question: place.get(u.q), part: u.part, sub: u.sub, level4: u.l4,
        points: u.points === null ? null : u.points / 1000, form: f.form, choices: f.choices, figure: f.figure, ...how,
        text: [stemQ && stemQ !== u ? stemQ.body.join("\n") : "", stemP ? stemP.body.join("\n") : "", u.body.join("\n")].filter(x => x.trim()).join("\n").trim(),
        stem: stemQ && stemQ !== u ? stemQ.body.join("\n").trim() : "", stem_part: stemP ? stemP.body.join("\n").trim() : "", stem_sub: stemS ? stemS.body.join("\n").trim() : "", body: u.body.join("\n"),
        solution: so ? workedOf(so) : "", final_solutions: so ? finalOf(so) : null, final_rubric: r ? finalOf(r) : null,
        items: r ? itemsOf(r).map(i => ({ pts: i.pts / 1000, text: i.text })) : [], common_errors: r ? commonErrors(r) : "" };
    });
    // E166: the one check of a prepared folder's questions, by GradeLoop's rules. An exam's questions, when its check-in has the
    // question check on (opts.questions); its instructions may ask for the name on the front page.
    // E157, E160: a homework or a lab whose question, its opening lines, or the instructions (and any words above the first problem) ask for a name or another detail of QC.MAY_NOT stops here, before the
    // approval (ruling of 26 December 2026, 19:05); Publish reads the folder again with this same function
    if (!exam || opts.questions) { const Q = QG(), words = u => [u.question_heading, u.title, u.text, u.stem_sub].filter(Boolean).join("\n"), says = v => result.units.filter(u => Q.askedAtBringIn(exam, words(u)) === v).map(u => u.label_as_written), bad = says("stop");
      if (bad.length) stop("asks-name", [ex], bad, `${list(bad)}: ${exam ? Q.MAY_NOT_EXAM : Q.MAY_NOT}`);
      for (const l of says("note")) report("mentions-email", [ex], [l], `${list([l])}: ${Q.MENTIONS_EMAIL}`);      // an exam only (E169)
      result.asked = bad;
      if (!exam && Q.mayNotInstruct([result.instructions, ...E.preamble].join("\n"))) stop("asks-name", [ex], [], `Instructions: ${Q.MAY_NOT}`); }
    return finish();

    function finish() {
      result.stops = findings.filter(f => f.kind === "stop").map(f => f.code);
      result.ok = result.stops.length === 0;
      return result;
    }
  }

  // --- the answer units, as the answer-unit screen starts them (interface sections 3.3 and 6; B3) ---------------------
  // The check-in's AI choice (section 6.1): grading.ai_use when the check-in has it; a check-in from before this release
  // has none, and is read from services.ai_grading (all or none), each kind with grading.ai's service and model.
  function aiUse(ci) {
    const g = (ci && ci.grading) || {}, u = g.ai_use;
    if (u && typeof u === "object" && ["all", "some", "none"].includes(u.scope)) return JSON.parse(JSON.stringify(u));
    const on = !!(ci && ci.services && ci.services.ai_grading), ai = g.ai || {};
    const kind = () => on ? { on: true, service: ai.service || null, region: ai.region || null, model: ai.model || null } : { on: false };
    return { scope: on ? "all" : "none", reading: kind(), categorizing: kind(), suggesting: kind() };
  }
  const SPACE = { part: 10, whole: 15 };   // E26: 10 cm a part, 15 cm a question without parts
  // the units from the gate's reading, every value at its default and marked so; kind: the check-in's kind of work
  function unitsFrom(gateResult, ci) {
    const scope = aiUse(ci).scope, arrives = "handwritten";   // an exam's answers are handwritten (A5; the only kind printed in this release)
    // an assignment's units (spec 0.7): typed when the folder has no tag; an image starts as people only (S5). No answer
    // space is printed. min_words, max_images and max_characters are null where the type does not use them.
    if (gateResult.work && gateResult.work !== "exam") return gateResult.units.map(u => ({
      n: u.n, name: u.label_generic, label_generic: u.label_generic, label_as_written: u.label_as_written,
      question: u.question, part: u.part, sub: u.sub, level4: u.level4,
      points: u.points, space_cm: null, space_defaulted: false,
      arrives: u.arrives, arrives_set_by: u.arrives_set_by, min_words: u.min_words, max_images: u.max_images, max_characters: takesText(u.arrives) ? MAX.characters : null,
      ...(u.arrives === "handwritten" ? { max_pages: u.max_pages || 1, shares_page: !!u.shares_page } : {}),
      form: u.form, choices: u.choices || [], figure: null, ai: scope !== "none" && (takesText(u.arrives) || u.arrives === "handwritten"), flags: [] }));
    return gateResult.units.map(u => ({
      n: u.n, name: u.label_generic, label_generic: u.label_generic, label_as_written: u.label_as_written,
      question: u.question, part: u.part, sub: u.sub, level4: u.level4,
      points: u.points, space_cm: u.part !== null ? SPACE.part : SPACE.whole, space_defaulted: true,
      arrives, arrives_set_by: "default", form: u.form, choices: u.choices || [], figure: u.figure || null,
      ai: scope !== "none", flags: [] }));
  }
  // an assignment's unit, by its own fields: an exam's has no max_images
  const isElectronic = u => "max_images" in u;
  const allImages = us => us.reduce((a, u) => a + (takesImage(u.arrives) ? u.max_images || 1 : 0), 0);
  // One change to an assignment's unit. A type brings its own counts (one image; no word count); the tick is the typed
  // piece's: an image is graded by people only in this release and that is not lifted (E139).
  function changeElectronic(u, k, field, value, rec, all) {
    const over = (arrives, max_images) => allImages(all.map(x => x === u ? { arrives, max_images } : x)) > MAX.all_images;   // E143
    const put = (x, kk, v) => { const was = x[kk] ?? null; if (was !== v) { rec(`units[${x.n}].${kk}`, was, v); x[kk] = v; } }, set = (kk, v) => put(u, kk, v);
    if (k === "arrives") {
      if (!["handwritten", "typed", "image", "typed_and_image"].includes(value) || value === u.arrives) return "";
      if (takesImage(value) && over(value, u.max_images || 1)) return WAIT("5e", `at most ${MAX.all_images} in all`);
      const lost = u.ai && takesImage(value) && !takesText(value), after = all[all.indexOf(u) + 1];
      if (after && after.shares_page) put(after, "shares_page", false);      // the group ends where a unit is no longer handwritten
      if (u.shares_page) set("shares_page", false);
      set("arrives", value); u.arrives_set_by = "instructor";
      if (value === "handwritten") { set("max_pages", 1); set("shares_page", false); } else for (const kk of ["max_pages", "shares_page"]) if (kk in u) set(kk, null);
      set("min_words", takesText(value) ? u.min_words : null); set("max_images", takesImage(value) ? u.max_images || 1 : null); u.max_characters = takesText(value) ? MAX.characters : null;
      if (lost) set("ai", false);
      return lost ? "An image answer starts as people only." : "";
    }
    if (k === "min_words" || k === "max_images") {
      if (!(k === "min_words" ? takesText : takesImage)(u.arrives)) return "";
      const blank = value === "" || value === null, v = Number(value), top = k === "min_words" ? MAX.words : MAX.images;
      if (k === "min_words" && blank) { set(k, null); return ""; }
      if (blank || !Number.isInteger(v) || v < 1 || v > top) return WAIT(k === "min_words" ? 5 : "5b", `1 to ${top}`);
      if (k === "max_images" && over(u.arrives, v)) return WAIT("5e", `at most ${MAX.all_images} in all`);
      set(k, v); return "";
    }
    if (k === "max_pages") {
      if (!isHand(u)) return ""; const v = Number(value); if (value === "" || value === null || !Number.isInteger(v) || v < 1 || v > MAX.pages) return WAIT("5f", `1 to ${MAX.pages}`);
      const run = runOf(all, u); for (const x of run) put(x, k, v); return "";      // a group has one maximum
    }
    if (k === "shares_page") {
      const on = value === true || value === "true"; if (!isHand(u)) return ""; if (on && !maySharePage(all, u)) return WAIT("5g", ""); if (on === !!u.shares_page) return "";
      set(k, on); const run = runOf(all, u); if (on) for (const x of run) { put(x, "max_pages", run[0].max_pages); if (run.some(y => !y.ai)) put(x, "ai", false); } return "";
    }
    if (k === "points") { const v = Number(value); if (!isFinite(v) || v <= 0) return "Points must be a number above zero."; set(k, v); return ""; }
    if (k === "ai") { if (value && !aiMay(u)) return WAIT(8, u.name); for (const x of isHand(u) ? runOf(all, u) : [u]) put(x, k, !!value); return ""; }      // a shared page goes whole: its parts have one tick
    if (k === "form" && ["written", "mc"].includes(value)) set(k, value);
    return "";
  }
  // One change on the answer-unit screen, applied to a draft { labels, units, changes }: returns what the screen says, if
  // anything. Every change is recorded with who and when (the version's changes, section 3.3). An assignment's image answer
  // is people only (S5, E139): changing a unit to image takes its tick off; changing it back does not tick it again.
  function applyChange(draft, field, value, by, at) {
    const rec = (f, from, to) => draft.changes.push({ field: f, from, to, by, at });
    if (field === "labels") {
      if (draft.labels === value || !["generic", "as written"].includes(value)) return "";
      rec("labels", draft.labels, value); draft.labels = value;
      for (const u of draft.units) u.name = value === "generic" ? u.label_generic : u.label_as_written;
      return "";
    }
    const m = field.match(/^units\[(\d+)\]\.(points|space_cm|arrives|form|ai|min_words|max_images|max_pages|shares_page)$/); if (!m) return "";
    const u = draft.units[+m[1]], k = m[2]; if (!u) return "";
    let v = value;
    if (isElectronic(u)) return changeElectronic(u, k, field, value, rec, draft.units);
    if (["min_words", "max_images", "max_pages", "shares_page"].includes(k)) return "";
    if (k === "points" || k === "space_cm") { v = Number(value); if (!isFinite(v) || v <= 0) return k === "points" ? "Points must be a number above zero." : "The answer space must be a number of centimetres above zero."; }
    if (k === "arrives" && v !== "handwritten") return "";   // an exam is answered by hand (E135); a version from before 1.5 may still hold another, and can be put right
    if (k === "form" && !["written", "mc", "draw_on_figure"].includes(v)) return "";
    if (k === "ai") v = !!value;
    if (u[k] === v) return "";
    rec(field, u[k], v); u[k] = v;
    if (k === "space_cm") u.space_defaulted = false;
    if (k === "arrives") u.arrives_set_by = "instructor";
    return "";
  }

  // --- the exam record and the shop files (interface sections 3 and 4; B4) ------------------------------------------
  // A unit's words as Print prints them (section 3.1.1): the part's label and its points phrase taken out (N1), each figure
  // placeholder turned into its figure line, a drawn-on figure left out (it prints inside the box, R5).
  // A figure's line, read in one place for the printed page and the student package: it ends at the bracket that ends the line,
  // so a description may hold brackets of its own, as in v[n]. It never runs past an empty line or another figure's line.
  // Root cause of the fault of 24 December 2026 (every release up to 1.4.2): this function stopped at the first bracket.
  const FIGLINE = () => /^[ \t]*\[FIGURE\s+(Q\d+_\d+)\s*:((?:[^\]\n]|\](?![ \t]*$)|\n(?![ \t]*(?:\n|\[FIGURE\b)))*)\][ \t]*$/gim;
  // A part written as a paragraph begins with its label and its points: they are not its words. Only the phrase the gate read as
  // the points comes off (the same rule as in the reading above; points: what it read there, when known). Every other "(n points)"
  // is the instructor's own and stays, as in a split "(2 points) ... (5 points)" (E170, 27 December 2026)
  function ownWords(t, points = null) {
    const l = t.match(/^\s*(?:\*\*)?\([a-h]\)(?:\*\*)?\s*/); if (!l) return t;
    const r = t.slice(l[0].length), one = r.split("\n")[0], m = one.match(new RegExp("^" + PTS.source, "i")) || one.slice(0, 40).match(PTS);
    if (!m || (points !== null && milli(m[1]) !== milli(points))) return r;
    return r.slice(0, m.index).trimEnd() + r.slice(m.index + m[0].length);
  }
  function printWords(t, figs, drawn, points) {
    return ownWords(t, points)
      .replace(FIGLINE(), (m, nm) => nm === drawn ? "" : `![](figures/${base(figs[nm] || nm + ".png")})`)
      .replace(/\n{3,}/g, "\n\n").trim();
  }
  // the author input Print reads (section 3.1.1), from the version and the gate's reading
  function authorInput(rec, g, ci, sheetPages) {
    const ex = (ci && ci.exam) || {}, d = g.details || {}, figs = Object.fromEntries((g.figures || []).filter(f => f.file).map(f => [f.name, f.file]));
    const title = ex.title || d.title || "", course = ex.course || d.course || "", term = ex.term || d.term || "";
    const instr = (g.instructions || "").split("\n").filter(l => !/\bthis exam has \w+ pages\b/i.test(l)).join("\n").trim();
    const L = [`# ${course} ${title}: author input`, "", "## Exam details (required)", "", `exam title: ${title}  `, `course: ${course}  `, `term: ${term}  `, `labels: ${rec.labels}`, "",
      "## Instructions for students (optional)", "", instr, "", "---", "", "## Questions (required)", ""];
    const gu = new Map(g.units.map(u => [u.n, u]));
    const lines = (u, w) => { const o = [`label: ${u.name}`, `points: ${u.points}`];
      // an assignment prints no answer box, so its choices and its figure stay among the question's words, where Grade and AI
      // assistance show them; the box is a small one of one size, for the layout's sake
      o.push(isElectronic(u) ? "answer space: 2.5 cm" : u.form === "mc" && u.choices.length ? `answer: mark one of ${u.choices.join(" ")}` : u.form === "draw_on_figure" && u.figure ? `answer: draw on figure ${u.figure}` : `answer space: ${u.space_cm} cm`);
      return o.concat(["", w, ""]); };
    let lastQ = null, lastP = null, lastS = null;
    for (const u of rec.units) {
      const r = gu.get(u.n), drawn = u.form === "draw_on_figure" && !isElectronic(u) ? u.figure : null;
      if (u.question !== lastQ) {
        lastQ = u.question; lastP = null; lastS = null;
        const qName = rec.labels === "generic" ? u.question : (r.label_as_written.match(/^[^(]+/) || [u.question])[0];
        L.push(`## Question ${u.question}`, `label: ${qName}`, "");
        if (u.part === null) { L.push(...lines(u, printWords(r.body, figs, drawn, r.points)).slice(1)); continue; }
        if (r.stem) L.push(printWords(r.stem, figs, drawn), "");
      }
      // a part with sub-parts (or a sub-part with fourth-level items) is not an answer unit: its own words go before its
      // first unit's words, under that unit's heading (Print reads only the units' headings, section 3.1.1)
      const lead = [u.sub && u.part !== lastP ? r.stem_part : "", u.level4 && `${u.part}|${u.sub}` !== lastS ? r.stem_sub : ""].filter(Boolean).map(t => printWords(t, figs, drawn));
      lastP = u.part; lastS = `${u.part}|${u.sub}`;
      L.push(`### (${u.part})${u.sub ? ` (${u.sub})` : ""}${u.level4 ? ` (${u.level4})` : ""}`, ...lines(u, [...lead, printWords(r.body, figs, drawn, r.points)].join("\n\n")));
    }
    // reference material (revision 10, E48): its text and figures, printed after the questions; the sheet's own line and
    // what is handed out separately are not printed; a reference-sheet PDF in 1.2's form, every page
    const refText = (g.reference || "").split("\n").filter(l => !/\[REFERENCE SHEET:/i.test(l) && !/^\s*(?:[-*]\s*)?(?:\*\*)?handed out separately(?:\*\*)?\s*:/i.test(l)).join("\n");
    if (refText.trim()) L.push("## Reference material (optional)", "", printWords(refText, figs, null), "");
    if (g.sheet && sheetPages) L.push("## Reference sheets (optional)", "", `pages: 1-${sheetPages}`, `file: ${base(g.sheet)}`, "");
    return L.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
  }
  const qid = n => "q" + String(n).padStart(2, "0");
  // one rubric file per unit (section 3.2.1), named by number only for its version (revision 8)
  function rubricFile(u, r, kind, approval, version) {
    const items = (r.items || []).map((it, i) => ({ id: "i" + (i + 1), text: it.text, pts: it.pts }));
    items.push({ id: "none", text: kind === "B" ? "Nothing to take off" : "Nothing worth credit", pts: 0 });
    const answer = r.final_rubric || r.final_solutions || "";
    const o = { question: u.name, points: u.points, mode: kind === "B" ? "subtract" : "add", items, answer, solution: r.solution || "" };
    if (r.final_solutions && r.final_rubric && r.final_solutions !== r.final_rubric) o.answer_solutions = r.final_solutions;
    if (r.common_errors) o.common_errors = r.common_errors;
    Object.assign(o, { status: "approved", approved_by: approval.by, approved_at: approval.at, approved_with: "the whole exam, at once (intake)",
      exam_record: { version }, history: [{ status: "approved", by: approval.by, at: approval.at, version }] });
    return JSON.stringify(o, null, 1) + "\n";
  }
  // GradeLoop's own stamp on a rubric file carried to a version: the unit's name and points, and the version's number
  const stampRubric = (r, u, version) => JSON.stringify({ ...r, question: u.name, points: u.points, exam_record: { version } }, null, 1) + "\n";
  // version k of the exam record and its shop files (sections 3.3, 4.1, 4.2). files: the pre-prepared copy (for figures and
  // its fingerprint); returns { record, shop: { path: text or bytes } }; record.content holds each shop file's SHA-256.
  // rubrics: for a version after the first, each unit's rubric file as it is now ({ qNN: object }): kept, with its label,
  // points and version brought up to date, so an edit made in Grade (and approved there) is carried, never redrawn
  async function makeVersion({ draft, gate: g, ci, files, approval, version = 1, based_on = null, exam_id, made_by, changes, rubrics, prevApproval, sheetPages }) {
    const ai = aiUse(ci), units = draft.units.map(u => ({ n: u.n, name: u.name, label_generic: u.label_generic, label_as_written: u.label_as_written,
      question: u.question, part: u.part, sub: u.sub, level4: u.level4, points: u.points, space_cm: u.space_cm, space_defaulted: u.space_defaulted,
      arrives: u.arrives, arrives_set_by: u.arrives_set_by, form: u.form, choices: u.choices || [], figure: u.figure || null, ...(isElectronic(u) ? { min_words: u.min_words, max_images: u.max_images, max_characters: u.max_characters } : {}), ...(isHand(u) ? { max_pages: u.max_pages || 1, shares_page: !!u.shares_page } : {}), ai: ai.scope === "none" ? false : !!u.ai, flags: u.flags || [] }));
    const rec = { gradeloop_exam_record: "1.0", exam_id, version, based_on, kind: (ci && ci.exam && ci.exam.kind) || "exam" };
    const pf = {}; for (const p of Object.keys(files).sort(byName)) pf[p] = await sha256Hex(files[p]);
    rec.pre_prepared = { fingerprint: await fingerprint(Object.fromEntries(Object.keys(files).sort(byName).map(p => [p, files[p]]))), files: pf };
    Object.assign(rec, { labels: draft.labels, units, total: units.reduce((a, u) => a + Math.round(u.points * 1000), 0) / 1000, stated_total: g.stated_total, ai_use: ai, approval });
    // P5 (E49, C4): the rubric's kind, from the folder (the folder wins), and who solved and who drafted, asked at the check-in
    // (G16; approval.who_from says so) and carried in the approval, so a replay from the recorded approval makes the same record.
    // Typed on the approval screen only for a folder with no check-in; every approval before 1.5 was
    rec.rubric_kind = g.kind || null;
    if (approval && approval.solved_by) rec.solved_by = { name: approval.solved_by, from: approval.who_from || "approval" };
    if (approval && approval.drafted_by) rec.drafted_by = { name: approval.drafted_by, from: approval.who_from || "approval" };
    const shop = {}, gu = new Map(g.units.map(u => [u.n, u]));
    shop["author/author_input.md"] = authorInput(rec, g, ci, sheetPages);
    if (g.sheet && sheetPages) shop["author/" + base(g.sheet)] = files[g.sheet];   // the reference-sheet PDF, byte for byte
    for (const f of g.figures || []) if (f.file) shop["author/figures/" + base(f.file)] = files[f.file];
    for (const u of units) {
      const now = rubrics && rubrics[qid(u.n)];
      shop[`grading/rubric/${qid(u.n)}.json`] = now ? stampRubric(now, u, version) : rubricFile(u, gu.get(u.n), g.kind, approval, version);
    }
    const pa = prevApproval || approval;
    shop["solutions_approval.json"] = JSON.stringify({ approved_by: pa.by, approved_at: pa.at, before_exam: true, questions: units.map(u => u.name), via: "intake", exam_record: { version } }, null, 1) + "\n";
    rec.content = {}; for (const p of Object.keys(shop)) rec.content[p] = await sha256Hex(shop[p]);
    rec.changes = changes || []; rec.made_by = made_by;
    return { record: rec, shop };
  }
  const versionFingerprint = rec => sha256Hex(canonical(rec));

  // --- the zip GradeLoop gives back (interface section 5) ----------------------------------------------------------------
  // A zip GradeLoop wrote is stored (GLW.writeZip); one compressed again elsewhere is read with the browser's own
  // DecompressionStream. Returns { name: bytes }.
  async function readZip(bytes) {
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), out = {};
    let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("This is not a zip file.");
    const count = dv.getUint16(e + 10, true); let c = dv.getUint32(e + 16, true);
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(c, true) !== 0x02014b50) throw new Error("The zip's directory cannot be read.");
      const method = dv.getUint16(c + 10, true), csize = dv.getUint32(c + 20, true), nlen = dv.getUint16(c + 28, true), xlen = dv.getUint16(c + 30, true), klen = dv.getUint16(c + 32, true), off = dv.getUint32(c + 42, true);
      const name = new TextDecoder().decode(u8.subarray(c + 46, c + 46 + nlen)); c += 46 + nlen + xlen + klen;
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), raw = u8.slice(start, start + csize);
      if (name.endsWith("/")) continue;
      if (method === 0) out[name] = raw;
      else if (method === 8) out[name] = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
      else throw new Error(`${name} is packed in a way GradeLoop cannot read.`);
    }
    return out;
  }
  // the rubric in the input spec's form, from the version's rubric files (spec section 6): its edits carried
  function rubricMd(rec, rubrics, kind, title) {
    const L = [`# ${title}: rubric`, "", kind === "B" ? "Rubric kind: B (subtract from the unit's points)." : "Rubric kind: A (add up the items).", ""];
    if (kind === "B") L.push("A unit's score never goes below zero.", "");
    let lastQ = null, lastP = null, lastS = null;
    for (const u of rec.units) {
      const r = rubrics[qid(u.n)] || {}, qTok = (u.label_as_written.match(/^[^(]+/) || [u.question])[0].trim();
      const pts = x => `(${x} point${x === 1 ? "" : "s"})`;
      if (u.question !== lastQ) { lastQ = u.question; lastP = lastS = null; L.push(u.part === null ? `## ${qTok} ${pts(u.points)}` : `## ${qTok}`, ""); }
      if (u.part !== null && u.sub === null) L.push(`### (${u.part}) ${pts(u.points)}`, "");
      if (u.sub !== null) { if (u.part !== lastP) L.push(`### (${u.part})`, ""); if (u.level4 === null) L.push(`#### ${u.sub}. ${pts(u.points)}`, ""); else { if (`${u.part}|${u.sub}` !== lastS) L.push(`#### ${u.sub}.`, ""); L.push(`##### (${u.level4}) ${pts(u.points)}`, ""); } }
      lastP = u.part; lastS = `${u.part}|${u.sub}`;
      L.push(`Final answer: ${r.answer || ""}`, "");
      const items = (r.items || []).filter(i => i.id !== "none");
      if (kind === "B") { L.push("Deductions:"); for (const i of items) L.push(`- \u2212${Math.abs(i.pts)}: ${i.text}`); }
      else for (const i of items) L.push(`- (${i.pts} pt${i.pts === 1 ? "" : "s"}) ${i.text}`);
      L.push("");
      if (r.common_errors) L.push("Common errors to watch for:", r.common_errors, "");
    }
    L.push("END OF FILE", "");
    return L.join("\n");
  }
  // the zip's own checks when it comes back (section 5.4): against its own list, then against this assessment folder.
  // here: { exam_id, given } for the assessment folder it is chosen in (given: the last zip given back), or null for a new one.
  async function zipChecks(files, here) {
    const out = [], m = (() => { try { return JSON.parse(new TextDecoder().decode(files["gradeloop/manifest.json"])); } catch (e) { return null; } })();
    if (!m || m.gradeloop_post_prepared !== 1) return { checks: [{ code: "zip-file-changed", ok: false, files: ["gradeloop/manifest.json"], text: "This zip has no GradeLoop manifest: it is not a zip GradeLoop gave you, or it was changed." }], manifest: null };
    const listed = m.files || {}, have = Object.keys(files).filter(p => p !== "gradeloop/manifest.json");
    const bad = [];
    for (const p of Object.keys(listed)) if (!files[p] || await sha256Hex(files[p]) !== listed[p]) bad.push(p);
    for (const p of have) if (!(p in listed)) bad.push(p);
    if (bad.length) out.push({ code: "zip-file-changed", ok: false, files: bad, text: `A file inside this zip was changed after GradeLoop wrote it: ${list(bad)}.` });
    else if (here && here.exam_id && here.exam_id !== m.exam_id) out.push({ code: "zip-other-exam", ok: false, text: "This zip is for another exam." });
    else if (here && here.exam_id && (!here.given || here.given.version !== m.version || here.given.version_fingerprint !== m.fingerprint))
      out.push({ code: "zip-not-last", ok: false, text: `This is not the last version GradeLoop gave you for this exam: it is version ${m.version}${here.given ? `; the last is version ${here.given.version}` : ""}.` });
    if (!out.length) out.push({ code: "zip-ok", ok: true, text: "This is the exam GradeLoop gave you, unchanged." });
    return { checks: out, manifest: m };
  }

  // --- certification: GradeLoop checks its own files against the exam record spec (interface section 7; B4b) --------
  // files: every file of the version as it is now on disk ({ path: text or bytes }), the record included at
  // record/v<k>/exam_record.json. Every check is listed, passed or not, so a fault is found by its own code whatever else
  // it disturbs. The word "certified" is never shown (input spec, section 7).
  const CERT_OK = "GradeLoop checked its own files: everything is in place.";
  // each check in plain words, for a run read back from record\certifications.json (which keeps codes only)
  const CERT_WORDS = { "unit-missing": "A unit of the exam record is missing from the author input.", "unit-extra": "The author input has a unit the exam record does not.",
    "points-sum": "The points do not add up as the exam record says.", "unit-incomplete": "A unit is missing points, an answer space or form, how its answer arrives, a label or its AI tick.",
    "default-unmarked": "The exam record does not say which answer spaces are GradeLoop's values.", "figure-missing": "The author input names a figure that is not in its figures folder.",
    "content-changed": "A file has changed since GradeLoop wrote it for this version.", "ai-use-incomplete": "The exam record's AI choice is incomplete.",
    "rubric-missing": "A unit has no rubric file.", "items-sum": "A rubric's items do not add up to its unit's points, or it has no kind.", "final-answer-missing": "A rubric file has no final answer.",
    "approval-missing": "A rubric is not approved.", "rubric-mismatch": "A rubric file names another unit or other points than the exam record.", "approval-incomplete": "The approval does not name every unit.",
    "changes-mismatch": "This version does not hold the changes its own record says were made." };
  // the units Print will read from the author input: each "label:" line with the points and the answer that follow it
  function authorUnits(t) {
    const out = [], L = t.replace(/\r\n?/g, "\n").split("\n");
    let qHead = false, cur = null;
    for (const ln of L) {
      if (/^## Question \d+\s*$/.test(ln)) { qHead = true; cur = { label: null, points: null, answer: null, whole: true }; out.push(cur); continue; }
      if (/^### /.test(ln)) { if (cur && cur.whole && cur.points === null) out.pop(); cur = { label: null, points: null, answer: null, whole: false }; out.push(cur); continue; }
      if (/^## /.test(ln)) { if (cur && cur.whole && cur.points === null) out.pop(); cur = null; continue; }
      if (!cur) continue;
      let m;
      if ((m = ln.match(/^label:\s*(.+?)\s*$/)) && cur.label === null) cur.label = m[1];
      else if ((m = ln.match(/^points:\s*([\d.]+)\s*$/))) cur.points = parseFloat(m[1]);
      else if ((m = ln.match(/^(answer space:\s*[\d.]+\s*cm|answer: .+?)\s*$/))) cur.answer = m[1];
    }
    if (cur && cur.whole && cur.points === null) out.pop();
    return out.filter(u => u.points !== null || u.answer !== null || !u.whole);
  }
  // F14: a version's changes and its contents must say the same thing. rec: the version; prev: the one before it (null for
  // version 1, or when it is not at hand: then only what is recorded is compared). rubricAt(p): a rubric file's object when
  // the file is still the one this version wrote, else null. Returns what disagrees, in plain words.
  const FIELD_WORDS = { points: "the points", space_cm: "the answer space", arrives: "how the answer arrives", form: "how the student answers", ai: "whether the AI may read it", min_words: "the number of words asked for", max_images: "the number of images", max_pages: "the most pages", shares_page: "whether it shares a page with the part above it" };
  const valueWords = (k, v) => k === "ai" || k === "shares_page" ? (v ? "yes" : "no") : k === "space_cm" ? `${v} cm` : String(v);
  async function changesOff(rec, prev, rubricAt) {
    const out = [], chg = Array.isArray(rec.changes) ? rec.changes : [], same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const said = new Map(); for (const c of chg) { const s = said.get(c.field); if (s) s.to = c.to; else said.set(c.field, { from: c.from, to: c.to }); }
    const noAi = r => !r || (r.ai_use || {}).scope === "none";   // with no AI in the check-in, every unit is non-AI whatever its tick was
    const one = (field, what, k, now, was, hasWas) => {
      const s = said.get(field);
      if (s && !same(s.to, now)) out.push(`${what}: the record says it was changed to ${valueWords(k, s.to)}, but this version holds ${valueWords(k, now)}`);
      else if (hasWas && s && !same(s.from, was)) out.push(`${what}: the record says it was ${valueWords(k, s.from)} before, but the version before holds ${valueWords(k, was)}`);
      else if (hasWas && !s && !same(now, was)) out.push(`${what}: it changed from ${valueWords(k, was)} to ${valueWords(k, now)}, and the record does not say so`);
    };
    one("labels", "The labels", "labels", rec.labels, prev && prev.labels, !!prev);
    for (const u of rec.units || []) {
      const was = prev && (prev.units || []).find(x => x.n === u.n);
      for (const k of Object.keys(FIELD_WORDS)) if (k !== "ai" || !(noAi(rec) || (prev && noAi(prev)))) one(`units[${u.n}].${k}`, `${u.name}, ${FIELD_WORDS[k]}`, k, u[k], was && was[k], !!was);
      const p = `grading/rubric/${qid(u.n)}.json`, r = was && (prev.content || {})[p] ? rubricAt(p) : null;
      if (r) { const kept = await sha256Hex(stampRubric(r, was, prev.version)) === prev.content[p];
        if (kept && said.has(p)) out.push(`${u.name}, its rubric: the record says it was changed, and it was not`);
        if (!kept && !said.has(p)) out.push(`${u.name}, its rubric: it changed, and the record does not say so`); }
    }
    return out;
  }
  async function certify(files, version) {
    const dec = v => typeof v === "string" ? v : v ? new TextDecoder().decode(v) : null;
    const rec = (() => { try { return JSON.parse(dec(files[`record/v${version}/exam_record.json`])); } catch (e) { return null; } })();
    const checks = [], add = (code, ok, text) => checks.push({ code, ok: !!ok, text: ok ? "" : text });
    if (!rec) { add("unit-missing", false, `GradeLoop could not read version ${version} of the exam record.`); return { ok: false, checks, record: null }; }
    const units = rec.units || [], ai = dec(files["author/author_input.md"]) || "";
    // the print shop's part
    const au = authorUnits(ai), byLabel = new Map(au.map(u => [u.label, u]));
    const miss = units.filter(u => !byLabel.has(u.name)).map(u => u.name), names = new Set(units.map(u => u.name)), extra = au.filter(u => !names.has(u.label)).map(u => u.label || "a unit with no label");
    add("unit-missing", !miss.length, `The author input has no unit for ${list(miss)}.`);
    add("unit-extra", !extra.length, `The author input has ${list(extra)}, which the exam record does not.`);
    const mm = x => Math.round(Number(x) * 1000);
    const offPts = units.filter(u => byLabel.has(u.name) && mm(byLabel.get(u.name).points) !== mm(u.points)).map(u => u.name);
    const tot = units.reduce((a, u) => a + mm(u.points), 0);
    const sumBad = offPts.length || tot !== mm(rec.total) || (rec.stated_total != null && mm(rec.stated_total) !== tot) || au.reduce((a, u) => a + mm(u.points || 0), 0) !== tot;
    add("points-sum", !sumBad, offPts.length ? `The points in the author input differ from the exam record for ${list(offPts)}.` : `The points do not add up to the exam's total (${rec.total}${rec.stated_total != null ? `, stated ${rec.stated_total}` : ""}).`);
    const work = rec.kind && rec.kind !== "exam";
    const pagesOk = u => !isHand(u) ? u.max_pages == null && u.shares_page == null : Number.isInteger(u.max_pages) && u.max_pages >= 1 && u.max_pages <= MAX.pages && typeof u.shares_page === "boolean"
      && (!u.shares_page || (maySharePage(units, u) && units[units.indexOf(u) - 1].max_pages === u.max_pages && !!units[units.indexOf(u) - 1].ai === !!u.ai));
    const whole = u => isElectronic(u) && pagesOk(u) && ["handwritten", "typed", "image", "typed_and_image"].includes(u.arrives) && ["written", "mc"].includes(u.form)
      && (u.min_words === null || (takesText(u.arrives) && u.min_words >= 1 && u.min_words <= MAX.words)) && (takesImage(u.arrives) ? u.max_images >= 1 && u.max_images <= MAX.images : u.max_images === null)
      && u.max_characters === (takesText(u.arrives) ? MAX.characters : null) && !(u.ai && !aiMay(u));
    const inc = units.filter(u => !(u.points > 0) || !u.name || typeof u.ai !== "boolean" || (work ? !whole(u) : isElectronic(u) || !["handwritten", "typed", "image"].includes(u.arrives)
      || !(u.form === "written" ? u.space_cm > 0 : u.form === "mc" ? (u.choices || []).length > 1 : u.form === "draw_on_figure" ? !!u.figure : false))).map(u => u.name || `unit ${u.n}`);
    add("unit-incomplete", !inc.length, `${list(inc)} ${inc.length === 1 ? "is" : "are"} missing points, an answer space or answer form, how the answer arrives, a label or the AI tick.`);
    const unm = units.filter(u => typeof u.space_defaulted !== "boolean").map(u => u.name);
    add("default-unmarked", !unm.length, `The exam record does not say whether the answer space of ${list(unm)} is GradeLoop's value.`);
    const figLines = [...ai.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(m => m[1].trim()), noFig = figLines.filter(f => !files["author/" + f]);
    add("figure-missing", !noFig.length, `The author input names ${list(noFig)}, which is not in the author's figures folder.`);
    const changed = [];
    for (const [p, sha] of Object.entries(rec.content || {})) { const b = files[p]; if (b == null || await sha256Hex(b) !== sha) changed.push(p); }
    add("content-changed", !changed.length, `${list(changed)} ${changed.length === 1 ? "has" : "have"} changed since GradeLoop wrote ${changed.length === 1 ? "it" : "them"} for version ${version}.`);
    const u = rec.ai_use || {}, gap = ["reading", "categorizing", "suggesting"].filter(k => { const x = u[k]; return !x || (x.on ? !(x.service && x.model) : !!(x.service || x.model)); });
    add("ai-use-incomplete", !gap.length, `The exam record's AI choice is incomplete for ${list(gap)}: a kind that is on names its AI provider and model; a kind that is off names none.`);
    // the grading shop's part
    const rub = units.map(x => { try { return [x, JSON.parse(dec(files[`grading/rubric/${qid(x.n)}.json`]))]; } catch (e) { return [x, null]; } });
    const none = rub.filter(([, r]) => !r).map(([x]) => x.name);
    add("rubric-missing", !none.length, `There is no rubric file for ${list(none)}.`);
    const itemsBad = rub.filter(([x, r]) => r && r.mode === "add" && r.items.filter(i => i.id !== "none").reduce((a, i) => a + mm(i.pts), 0) !== mm(x.points)).map(([x]) => x.name);
    const noMode = rub.filter(([, r]) => r && !["add", "subtract"].includes(r.mode)).map(([x]) => x.name);
    add("items-sum", !itemsBad.length && !noMode.length, noMode.length ? `The rubric file of ${list(noMode)} has no kind (add or subtract).` : `The rubric items of ${list(itemsBad)} do not add up to the unit's points.`);
    const noAns = rub.filter(([, r]) => r && !String(r.answer || "").trim()).map(([x]) => x.name);
    add("final-answer-missing", !noAns.length, `The rubric file of ${list(noAns)} has no final answer.`);
    const noAppr = rub.filter(([, r]) => r && r.status !== "approved").map(([x]) => x.name);
    add("approval-missing", !noAppr.length, `The rubric of ${list(noAppr)} is not approved.`);
    const mism = rub.filter(([x, r]) => r && (r.question !== x.name || mm(r.points) !== mm(x.points))).map(([x]) => x.name);
    add("rubric-mismatch", !mism.length, `The rubric file of ${list(mism)} names another unit or other points than the exam record.`);
    const sa = (() => { try { return JSON.parse(dec(files["solutions_approval.json"])); } catch (e) { return null; } })();
    const notNamed = units.filter(x => !(sa && Array.isArray(sa.questions) && sa.questions.includes(x.name))).map(x => x.name);
    add("approval-incomplete", !notNamed.length, sa ? `The approval does not name ${list(notNamed)}.` : "There is no record of the approval (solutions_approval.json).");
    const prev = (() => { try { return JSON.parse(dec(files[`record/v${version - 1}/exam_record.json`])); } catch (e) { return null; } })();
    const off = await changesOff(rec, prev, p => changed.includes(p) ? null : (rub.find(([x]) => `grading/rubric/${qid(x.n)}.json` === p) || [])[1] || null);
    add("changes-mismatch", !off.length, `Version ${version} and its own record of changes disagree. ${off.join(". ")}. Open the answer units, set each one named here as you want it, and GradeLoop makes a new version.`);
    return { ok: checks.every(c => c.ok), checks, record: rec };
  }

  // --- fingerprints (interface sections 4.2 and 4.3) ------------------------------------------------------------
  const enc = s => typeof s === "string" ? new TextEncoder().encode(s) : s;
  async function sha256Hex(data) {
    const c = (root.crypto && root.crypto.subtle) ? root.crypto : (typeof require === "function" ? require("crypto").webcrypto : null);
    const h = await c.subtle.digest("SHA-256", enc(data));
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  // one line per file, "<path> <sha256>", in the map's order (the fixed list's order), hashed together
  async function fingerprint(files) {
    let lines = "";
    for (const p of Object.keys(files)) lines += `${p} ${await sha256Hex(files[p])}\n`;
    return sha256Hex(lines);
  }
  // Which GradeLoop made a record (section 4.3): its version, and the fingerprint of its own shipped files, over the fixed
  // list gl_files.json (itself the first entry), computed when asked. read(path) gives a file's bytes (the page: fetch).
  async function madeBy(read, version) {
    const listBytes = await read("gl_files.json"), files = { "gl_files.json": listBytes };
    for (const p of JSON.parse(new TextDecoder().decode(listBytes))) files[p] = await read(p);
    return { gradeloop: version, fingerprint: await fingerprint(files) };
  }
  // JSON written canonically: keys sorted, no spaces (interface section 4.2)
  function canonical(v) {
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort(byName).map(k => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }

  const GLI = { FIGLINE, readTag, takesText, takesImage, isElectronic, isHand, maySharePage, pageRuns, aiMay, MAX, rewritePoints, mathHTML, readZip, rubricMd, zipChecks, detailsOf, certify, authorUnits, CERT_OK, CERT_WORDS, authorInput, ownWords, rubricFile, stampRubric, makeVersion, versionFingerprint, qid, printWords, gate, parse, role, content, qnum, formOf, aiUse, unitsFrom, applyChange, SPACE, sha256Hex, fingerprint, madeBy, canonical, last: null };
  if (typeof module !== "undefined" && module.exports) module.exports = GLI; else root.GLI = GLI;
})(typeof window !== "undefined" ? window : globalThis);
