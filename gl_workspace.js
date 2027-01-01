// GradeLoop: the assessment folder, remembered once and opened by every page.
//
// One folder per exam holds everything. The instructor chooses it once (in Print, or on any page);
// every subfolder below is made and found by GradeLoop, never chosen by hand:
//
//   <assessment folder>\author, source       Typeset: the exam as written
//   <assessment folder>\print, exam           Print: booklets, print file, the exam's layout (exam\exam.json)
//   <assessment folder>\classlist, scans      the instructor puts the class list (or the learning system's export) and the scanner's PDFs here
//   <assessment folder>\identity, output      Sort and match: who wrote which booklet (names: stays with the instructor)
//   <assessment folder>\grading               Sort and match: answers by booklet number only; rubric, AI readings, results
//   <assessment folder>\gradescope            Sort and match: one PDF per student for Gradescope (names)
//   <assessment folder>\handoff               Grade: packages for assistant graders, and their hand-back files
//   <assessment folder>\return                Return: graded PDFs and the gradebook file
//
// A grader who is not the instructor gets an assistant grader package (a zip, no names) and opens the folder it unzips to.
// The browser keeps only the folder's handle (in IndexedDB), never its files, and asks for permission again in each session.
//
// Opening a PDF: every page opens a PDF through openPdf (GLW.openPdf), never through pdf.js's getDocument itself.
// Why one place (1.2): pdf.js before 4.2.67 may build and run code from a font inside the PDF it opens (advisory
// GHSA-wgrm-67xf-hhpq, CVE-2024-4367). The option that closes that path, isEvalSupported: false, had never been set,
// because each of GradeLoop's calls to getDocument passed its own options, written separately, and none named it.
// 1.2 upgrades pdf.js to 6.5.438, which has no such path and no longer reads the option; the opener still passes it, so
// the path stays closed if an older pdf.js is ever put back. One opener, and one loader for pdf.js itself (pdfjs), for
// every PDF; tests/check_pdf_open.js fails if any page or helper calls getDocument or loads pdf.js itself.
// Invariants 1 and 5: code run from a PDF inside a page could read the assessment folder and connect out; a PDF is data only.
"use strict";
(function () {
  // In the browser this file runs on every page; in Node (the tests) it loads without a page, for its rules only.
  const BROWSER = typeof document !== "undefined";

  // pdf.js 6 is a JavaScript module. pdfjs() loads it once per page, with its one worker, and gives the library; a page
  // that reads PDFs calls it as it loads, so every file is fetched while GradeLoop is serving the folder. pdf.js puts the
  // library at globalThis.pdfjsLib, and that is the one used, so the browser test can record each call there.
  let pdfLoad = null, workerFail = () => {};
  const pdfWorkerFailed = new Promise((_, no) => { workerFail = no; });
  pdfWorkerFailed.catch(() => {});   // a page that never waits on it reports nothing; one that races it sees the failure
  function pdfjs() {
    return pdfLoad ||= (async () => {
      await import(new URL("lib/pdfjs/pdf.min.mjs", document.baseURI).href);
      const lib = globalThis.pdfjsLib, w = new Worker(new URL("lib/pdfjs/pdf.worker.min.mjs", document.baseURI).href, { type: "module" });
      w.addEventListener("error", () => workerFail(new Error("lib/pdfjs/pdf.worker.min.mjs could not be loaded")), { once: true });
      lib.GlobalWorkerOptions.workerPort = w;
      return lib;
    })();
  }
  // pdf.js decodes some scanned images (JBIG2, JPEG 2000) with its WebAssembly parts, kept beside it
  const PDF_WASM = BROWSER ? new URL("lib/pdfjs/wasm/", document.baseURI).href : null;
  // src: getDocument's options, such as { data }; lib: pdf.js, given in Node, loaded by pdfjs() in a page. Gives the document.
  // One at a time: the documents of a page share its one worker, and pdf.js refuses to open a document while another is being
  // closed ("the worker is being destroyed"). So an opening waits for the closing before it, and a closing for the opening.
  let pdfTurn = Promise.resolve();
  const inPdfTurn = fn => { const r = pdfTurn.then(fn); pdfTurn = r.catch(() => {}); return r; };      // one that fails lets the next go on
  async function openPdf(src, lib) { lib = lib || await pdfjs(); return inPdfTurn(() => lib.getDocument({ ...src, wasmUrl: PDF_WASM, isEvalSupported: false }).promise); }
  // a document opened by openPdf is closed here: pdf.js 6 closes a document through its loading task, not the document
  async function closePdf(doc) { await inPdfTurn(() => doc.loadingTask.destroy()); }

  // ------------------------------------------------------------------ the step names: one table, used everywhere
  // The steps of an exam, one name per step, the same on the board, the services' path, Where am I? and the loop
  // (docs\drafts\CHECKIN_ENTRANCE_DESIGN_2026-12-16.md, "Step names"). page: the page the step opens (Submission has none).
  // One set of names for an exam and for an assignment (E192, 29 December 2026); the pages inside a step keep their own titles.
  // needs: "What this step needs from you", on the board.
  const STEPS = [
    { id: "checkin", name: "Check-in", page: "GradeLoop_checkin.html", needs: "Answer the questions this exam needs, then review and sign its agreement." },
    { id: "author", name: "Hand out", page: "GradeLoop_print.html", needs: "GradeLoop lays out your prepared exam with an answer box for every answer; you check the questions and approve the print file." },
    { id: "examday", name: "Submission", page: null, needs: "Print the booklets and give the exam. Afterwards, scan the booklets, and put the scans and the class list in their folders inside the assessment folder." },
    { id: "scan", name: "Take in", page: "GradeLoop_scan_in.html", needs: "The scans and the class list in their folders. You confirm any booklet GradeLoop cannot match to a student." },
    { id: "names", name: "Check for names", page: "GradeLoop_names.html", needs: "Ollama and its model, installed on this computer. You clear any answer it holds back." },
    { id: "reader", name: "AI assistance", page: "GradeLoop_reader.html", needs: "Your AI provider's key, typed when asked and never saved. You see the request in full before anything is sent." },
    { id: "grade", name: "Grade", page: "GradeLoop_grade.html", needs: "An approved rubric for each question. You decide every score; assistant graders get a package of their own." },
    { id: "return", name: "Return", page: "GradeLoop_return.html", needs: "The grades file to import into your learning system, and each student's graded PDF to hand back. Then tick Done." },
  ];
  const STEP = Object.fromEntries(STEPS.map(s => [s.id, s]));
  // Homework or a lab (S.work, E133) goes round the same loop, with the same step names; only what a step needs is said differently. An exam reads STEP as ever.
  const WORK_STEP = { checkin: { needs: "Answer the questions this assignment needs, then review and sign its agreement." },
    author: { needs: "GradeLoop checks your prepared assignment and its answer units; you approve them and publish the student file." }, examday: { needs: "Upload the student file to the assignment in Canvas and let students hand in. Afterwards, download the submissions and the gradebook export from Canvas." } };
  // the intake of an assignment has a page and a sentence of its own, too
  const stepOf = (S, id) => !(S && S.work && (WORK_STEP[id] || id === "scan")) ? STEP[id] : { ...STEP[id], ...WORK_STEP[id], ...(id === "scan" ? { page: PAGES.subs, needs: SUBS_LINE } : {}) };
  // The steps on an exam's path, in order, from its services (checkin.json) and whether Look for names in answers is on.
  // homework or a lab from a prepared folder: published for the GradeLoop Student Submission app, never printed or scanned (E133). One
  // made with Author stays on paper, as in 1.4.2. Before the check-in asks how it comes in, it counts as published.
  const isOnline = c => !!(c && c.exam && c.exam.kind && c.exam.kind !== "exam" && c.exam.source !== "author" && "source" in c.exam);
  // AI off (E167): no AI provider is used for this exam or assignment, whichever answer of the check-in said so (the switch under Grade,
  // the AI provider None, the scope None, or grading elsewhere). The one rule, for the check-in, its agreement and the path. No check-in: not off.
  const aiOff = c => { const s = (c && c.services) || {}, g = (c && c.grading) || {}; return !!c && (!s.ai_grading || (g.grade_in || "gradeloop") !== "gradeloop" || (g.ai || {}).service === "none" || (g.ai_use || {}).scope === "none"); };
  // Answers no check for names was made of: the line for a page that would otherwise say "No names on this page", or "" (coordinator, 27 December
  // 2026, 13:05, 13:25 and 14:32). exam: the grading folder's exam.json; nc: its ai\name_check.json; done: every answer is checked (namesCount).
  const uncheckedLine = (ck, exam, nc, done) => { const p = (ck && ck.privacy) || {}; if (aiOff(ck)) return `Answers were not checked for names: no AI is used for this ${isOnline(ck) ? "assignment" : "exam"}.`;
    if (done) return ""; return !isOnline(ck) && !checkLocked(exam) && ((p.level !== "maximum" && p.names_check === false) || (nc && nc.required === false)) ? "Answers were not checked for names: Look for names in answers was switched off for this exam." : "Answers are not checked for names yet."; };
  // the boxes confirmed blank, from ai\blank.json (or null): no answer of theirs waits for a check
  const blankOf = bj => new Set(bj && bj.confirmed && Array.isArray(bj.boxes) ? bj.boxes.filter(b => !(bj.confirmed.unmarked || []).includes(b)) : []);
  // work: homework or a lab, published: its Hand in step is there whatever Print booklets says. noAi: aiOff's answer; with AI off nothing goes
  // to an AI provider, so neither AI assistance nor Check for names is on the path (E167, way B)
  function stepPath(services, namesCheck, work = false, noAi = false) {
    const s = services || {};
    if (s.format_only) return ["checkin", "author"];
    return STEPS.map(x => x.id).filter(id => id === "checkin" || id === "author" || (id === "examday" && (s.print || work)) || (id === "scan" && s.scan_in)
      || (id === "names" && !noAi && s.scan_in && (namesCheck || work)) || (id === "reader" && !noAi && s.grade && s.ai_grading) || (id === "grade" && s.grade) || (id === "return" && s.return));
  }
  // The step each line of Where am I? belongs to (examStatus's ids). The instructor's part between Print and Scan in is
  // Exam day when Print booklets is on the path, else part of Sort and match.
  const ITEM_STEP = { checkin: "checkin", intake: "author", author: "author", print: "author", inputs: "examday", scan: "scan", match: "scan", held: "scan", gs: "grade", names: "names",
    reader: "reader", rubric: "grade", grade: "grade", return: "return", sent: "return" };
  function itemStep(it, path) {
    if (it.id === "solutions") return it.atGrade ? "grade" : "author";   // put off and scanned in: drawn at Grade (E16)
    const id = ITEM_STEP[it.id] || null;
    return id === "examday" && path && !path.includes("examday") ? "scan" : id;
  }
  // "You are here": the step of the first line still to do whose step is on the path (lines of steps off the path are
  // skipped), or "done". AI assistance on the path (the check-in's Grade with AI suggestions) is a step like the others, until
  // every answer is graded; examStatus says so in the line itself, so the list, the button, "next:" and the loop agree (N8, ruling
  // of 27 December 2026, 08:05). path null (an exam made before the check-in): every line counts, and it stays optional, as in 1.1.
  // The first line still to do that "You are here" stops on (hereStep's walk). When it is the solutions and rubrics, Continue
  // opens Grade, where they are made, not the step's own page (addendum 18, S2 and S4).
  function firstOpen(S, path) {
    for (const it of (S && S.items) || []) { if (it.optional || it.info || it.done || it.task) continue; const st = itemStep(it, path); if (path && !path.includes(st)) continue; return it; }
    return null;
  }
  function solutionsNext(S, path) { const it = firstOpen(S, path); return it && it.id === "solutions" ? { id: "solutions", name: it.title, href: it.href } : null; }
  function hereStep(S, path) {
    let at = null, atItem = null;
    for (const it of (S && S.items) || []) {
      if (it.optional || it.info || it.done || it.task) continue;     // a task (an exam to name) is not where you are (addendum 7, E5)
      const st = itemStep(it, path);
      if (path && !path.includes(st)) continue;
      at = st; atItem = it; break;
    }
    if (!at) return "done";
    if (atItem && atItem.id === "solutions") return at;               // scanned in, not put off and not approved: Grade, where they are made
    return at;
  }
  // The loop, in its middle: the exam's name and "You are here" (the board's answer, hereStep). The name: for an exam
  // with a check-in, its name (GLC.examName, as on the board); otherwise the folder name. Either wraps between words or
  // after an underscore (a <wbr> there; the page lets nothing else break inside a word).
  function loopName(S) {
    return esc(S.title || S.name).replace(/_/g, "_<wbr>");   // a title may hold underscores too: it wraps after them (addendum 17, L3)
  }
  function loopMidHTML(S) {
    const at = hereStep(S, S.path || null);
    return `<b>${loopName(S)}</b><span>${at === "done" ? doneLine(S) : "You are here: " + esc(stepOf(S, at).name)}</span>`;
  }
  // ------------------------------------------------------------------ the loop: one drawing for every page (addendum 5, C3)
  // The door (no exam: Check-in gold, "Start here"), the board (this exam's progress, You are here, the key) and every step
  // page (smaller: this exam's steps lit, the page open marked, a step off the path grey) draw the same loop, from STEPS:
  // the same points, names and order everywhere; each page passes only what differs (mode, the exam's status, its page).
  // No numbers. The track: grey before student work, purple where names are present, pale blue by booklet number only.
  const LOOP_AT = {      // x, y, r; the label's x, y and anchor; the small line under it
    checkin: [88, 64, 28, 142, 22, "middle", ""],   // clear of the Gradescope arrow (addendum 17, L1)
    author: [200, 60, 28, 200, 116, "middle", "one booklet per student"],
    examday: [420, 60, 20, 420, 108, "middle", "students write the exam"],
    scan: [640, 60, 28, 640, 116, "middle", "scans in order, names apart"],
    names: [770, 190, 28, 812, 186, "start", "on this computer"],
    reader: [640, 320, 28, 640, 374, "middle", "reads, then suggests"],
    grade: [420, 320, 28, 420, 374, "middle", "a person decides every score"],
    return: [200, 320, 28, 200, 374, "middle", "graded PDFs, grades file"],
  };   // every label below its point, on every page (addendum 17, L1): above the bottom row, a label met the purple arc
  const LOOP_WORK_SMALL = { author: "one student file for all", examday: "students hand in their files", scan: "names kept apart" };   // an assignment's
  // the step pages' loop has no small lines and no center text (addendum 7, E6): these labels move clear of their points
  const LOOP_STEP_LABEL = { checkin: [88, 20, "middle"], names: [728, 196, "end"] };
  // "You are here" on a step page (Y2, 29 December 2026): the words' x, y and anchor, clear of every label, and the arrow from them to the point
  const LOOP_HERE = { checkin: [2, 71, "end", "M10,64 L46,64"], author: [200, -20, "middle", "M200,-11 L200,17"], examday: [420, -20, "middle", "M420,-11 L420,25"], scan: [640, -20, "middle", "M640,-11 L640,17"], names: [872, 112, "middle", "M856,122 L807,160"],
    reader: [640, 238, "middle", "M640,247 L640,277"], grade: [420, 238, "middle", "M420,247 L420,277"], return: [200, 238, "middle", "M200,247 L200,277"] };
  const LOOP_HOVER = { checkin: "Your answers for this exam, and the agreement you sign, before anything else. No student work yet.",
    author: "Your exam becomes numbered booklets, one per student. Your chat assistant writes out the questions; you check them and approve a proof.",
    examday: "The students write the exam; afterwards the booklets are scanned.",
    scan: "Every scanned page back in its booklet, each booklet matched to its student. Names are kept apart from here on. Or make the files for Gradescope.",
    names: "A small AI model on this computer holds back any answer that shows a name, ID or email, before anything is sent.",
    reader: "An online AI model, with your own key, types out every answer and suggests rubric items. You see the prompt in full and confirm first.",
    grade: "You approve the rubric, then grade, or send assistant graders a package of cut-out answers to their questions only.",
    return: "Names join the grades again: one graded PDF per student, and the grades file for your learning system." };
  const LOOP_WORK_HOVER = {
    author: "Your assignment becomes one student file. Your chat assistant writes out the questions; you check them, approve them, then publish the student file.",
    examday: "Students open the student file in the GradeLoop Student Submission app and each hand in one file through Canvas.",
    scan: "GradeLoop checks each student file, keeps names apart, and lays out the answers by number for grading." };
  const doneLine = S => S && S.work ? "This assignment is finished." : "This exam is finished.";
  function loopSVG(o = {}) {
    const mode = o.mode || "door", S = o.S || null, path = S && S.path ? S.path : null;
    const order = STEPS.map(x => x.id), itemOf = id => S && (S.items || []).find(it => it.id === id), neverRan = id => { const it = itemOf(id), g = itemOf("grade"); const r = itemOf("reader"); return !!((id === "names" || id === "reader") && it && !it.done && g && g.done && !(r && r.begun)); };      // begun: an answer was read or suggested on by the AI, so nothing was skipped
    let at = o.here || (S ? hereStep(S, path) : null); if (S && at === "names" && neverRan("names")) at = hereStep({ ...S, items: S.items.filter(it => it.id !== "names") }, path);      // skipped: the drawing goes on past it
    const idx = path && at ? (at === "done" ? path.length : path.indexOf(at)) : -1;
    const drawn = x => !(S && S.noAi && (x.id === "names" || x.id === "reader"));      // E167: with AI off the loop leaves these two out
    const pts = STEPS.filter(drawn).map(x => stepOf(S, x.id)).map((st, nth, all) => {
      const [x, y, r, lx0, ly0, anchor0, small0] = LOOP_AT[st.id], small = (S && S.work && LOOP_WORK_SMALL[st.id]) || small0, [lx, ly, anchor] = (mode === "step" && LOOP_STEP_LABEL[st.id]) || [lx0, ly0, anchor0], on = !path || path.includes(st.id), i = path ? path.indexOf(st.id) : order.indexOf(st.id);
      // an exam with no check-in has no path: every step on it, in the table's order (as 1.1)
      const j = path ? i : order.indexOf(st.id), k = path ? idx : at === "done" ? order.length : order.indexOf(at);
      // an exam made before the check-in has no check-in to be done: its Check-in point plain (lit), neither done nor to do
      const noCheckin = !path && st.id === "checkin" && S && !(S.items || []).some(it => it.id === "checkin");
      // skipped (30 December 2026): no check-in, or, with every answer graded, Check for names or AI assistance not done. One
      // drawing and one word for them. A step this exam never had (a format-only exam's Grade) is off, not skipped.
      const skipped = noCheckin || neverRan(st.id);
      const state = mode === "door" || noCheckin ? "lit" : !on ? "off" : !S ? "lit" : j < k ? "done" : j === k ? "next" : "later";
      const start = mode === "door" && st.id === "checkin", mine = (mode === "step" || mode === "mini") && st.id === o.page;
      const up = noCheckin && mode !== "mini" ? (mode === "step" ? 22 : 11) : 0, dx = noCheckin && mode === "board" ? 8 : 0;      // two words above the point: clear of it and of the dotted line
      const name = start ? "Start here" : st.name, link = mode !== "door" && on && st.page;
      const inner = `<circle cx="${x}" cy="${y}" r="${r}"/>` +
        `<text class="t" x="${lx + dx}" y="${ly - up}" text-anchor="${anchor}">${esc(name)}</text>`, beside = (state === "done" && !skipped ? `<text class="n" aria-hidden="true" x="${x}" y="${y}">✓</text>` : "") + (skipped && mode !== "mini" ? `<text class="skip" aria-hidden="true" x="${lx + dx}" y="${ly - up + (mode === "step" ? 23 : 21)}" text-anchor="${anchor}">skipped</text>` : small && mode !== "step" ? `<text class="d" aria-hidden="true" x="${lx}" y="${ly + 20}" text-anchor="${anchor}">${esc(small)}</text>` : "") +   // G11: an exam made before the check-in
        (mine ? (mode === "step" ? `<path class="to" d="${LOOP_HERE[st.id][3]}" marker-end="url(#loopHere)"/>` : "") + `<text class="you" aria-hidden="true" x="${LOOP_HERE[st.id][0]}" y="${LOOP_HERE[st.id][1]}" text-anchor="${LOOP_HERE[st.id][2]}">You are here</text>` : "");
      // said when a step is pointed at. A screen reader hears the drawing as one picture (W11), and has every step, as a link, in Where am I?
      const said = `Step ${nth + 1} of ${all.length}, ${name}${mine ? ": you are here" : ""}${skipped ? ": skipped" : state === "off" ? ": not used" : state === "done" ? ": done" : state === "next" ? ": next" : ""}${small && mode !== "step" && !skipped ? ": " + small : ""}`;
      return `<g class="st ${skipped ? "skipped" : state}${start ? " start" : ""}${mine ? " mine" : ""}" ${mode === "mini" ? "" : `id="lp-${st.id}" `}data-step="${st.id}" data-t="${esc(st.name)}" data-d="${esc((S && S.work && LOOP_WORK_HOVER[st.id]) || LOOP_HOVER[st.id])}" >` + (mode === "mini" ? `<title>${esc(st.name)}</title>` : "") +
        (link ? `<g class="lk" data-lp="${st.page}"><title>${esc(said)}</title>${inner}</g>` : inner) + beside + `</g>`;
    }).join("\n  ");
    const mid = mode === "door" ? `<b>Every exam or assignment starts at Check-in</b><span>then follows the loop, one step at a time.</span>`
      : !S ? `<b>The steps of an exam</b><span>Point at a step to see what it does.</span>`
      : mode === "board" ? `<b>${loopName(S)}</b>`   // the board says "You are here" once, in its line under the loop (addendum 17, L2)
      : `<b>${loopName(S)}</b><span>${at === "done" ? doneLine(S) : "You are here: " + esc(stepOf(S, at).name)}</span>`;
    const all = STEPS.filter(drawn), where = mode === "step" ? o.page : at, nw = all.findIndex(x => x.id === where);
    const title = mode === "door" ? `The loop: ${all.length} steps, from ${stepOf(S, all[0].id).name} to ${stepOf(S, all.at(-1).id).name}` : where === "done" ? `The loop: all ${all.length} steps done` : nw < 0 ? `The loop: ${all.length} steps` : `The loop: ${stepOf(S, all[nw].id).name}, step ${nw + 1} of ${all.length}`;
    const box = t => mode === "mini" ? t.replace('viewBox="-150 -44 1110 464"', 'viewBox="36 12 790 366"') : t;   // the panel's small copy: no words, so the track fills it
    return box(`<svg viewBox="-150 -44 1110 464" ${mode === "mini" ? 'aria-hidden="true"' : `role="img" aria-label="${esc(title)}"`} class="loopsvg loop-${mode}"><g aria-hidden="true">
  ${mode === "step" ? `<defs><marker id="loopHere" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker></defs>` : ""}
  <path class="seg none" d="M200,60 L420,60"/>
  <path class="seg names" d="M420,60 L640,60 A130,130 0 0 1 770,190"/>
  <path class="seg nonames" d="M770,190 A130,130 0 0 1 640,320 L200,320"/>
  <path class="seg names" d="M200,320 A130,130 0 0 1 70,190"/>
  <path class="seg next" d="M70,190 A130,130 0 0 1 200,60"/>
  ${mode === "step" || mode === "mini" ? "" : `<defs><marker id="loopArrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--names)"/></marker></defs>
  ${S && S.work ? "" : `<path class="fork" d="M652,33 C656,0 640,-14 600,-14 L170,-14 C60,-14 18,70 34,150 L42,170" marker-end="url(#loopArrow)"/>
  <text class="mark" aria-hidden="true" x="420" y="-22" text-anchor="middle">or grade in Gradescope: upload files, with names; they go back to the students from there</text>`}
  <text class="mark" aria-hidden="true" x="40" y="204" text-anchor="end">${S && S.work ? "graded assignments" : "graded exams"}</text>
  <text class="mark" aria-hidden="true" x="40" y="224" text-anchor="end">back to students</text>`}
  ${pts}
  ${mode === "step" || mode === "mini" ? "" : `<foreignObject x="245" y="138" width="350" height="104"><div xmlns="http://www.w3.org/1999/xhtml" class="midbox">${mid}</div></foreignObject>`}
</g></svg>`) + (mode === "board" ? `<ul class="key"><li><i style="background:var(--names)"></i>names present: on this computer only</li><li><i style="background:var(--nonames)"></i>${S && S.work ? "numbers only, no names" : "booklet numbers only"}: what ${S && S.noAi ? "" : "the AI provider and "}assistant graders see</li><li><i style="background:var(--none)"></i>no student work yet</li><li><span class="pk pk-done"></span>done <span class="pk pk-next"></span>next <span class="pk pk-later"></span>still to do</li></ul>` : "");
  }
  // The exam's name in the loop's middle is never clipped (addendum 17, L3): it wraps at a word or after an underscore
  // (never inside a word, A4); a name still wider than the box is drawn smaller until it fits.
  function fitMid(m) {
    const b = m && m.querySelector("b"); if (!b || !b.getBoundingClientRect) return;
    b.style.fontSize = ""; let px = parseFloat(getComputedStyle(b).fontSize) || 18;
    while (px > 10 && (b.scrollWidth > b.clientWidth + 1 || m.scrollHeight > m.clientHeight + 1)) { px -= 1; b.style.fontSize = px + "px"; }
  }
  // Draws the loop into el (a figure), and says what a step does when it is pointed at
  function drawLoop(el, o = {}) {
    if (!el) return; const html = loopSVG(o); if (el.dataset.drawn === html) return; el.dataset.drawn = html; el.innerHTML = html;
    el.classList.add("loop", "loop-" + (o.mode || "door")); const m = el.querySelector(".midbox"), keep = m ? m.innerHTML : "";
    fitMid(m);
    if (m && BROWSER) {   // fitted again once the fonts are in and whenever the box changes size
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fitMid(m));
      if (typeof ResizeObserver === "function") new ResizeObserver(() => fitMid(m)).observe(m); }
    el.querySelectorAll(".st").forEach(g => { const on = () => { if (m) m.innerHTML = `<b>${esc(g.dataset.t)}</b><span>${esc(g.dataset.d)}</span>`; }, off = () => { if (m) m.innerHTML = keep; };
      g.addEventListener("mouseenter", on); g.addEventListener("mouseleave", off); g.addEventListener("focusin", on); g.addEventListener("focusout", off); });
  }
  // a step of the drawing, pressed with the mouse, opens its page
  if (BROWSER) document.addEventListener("click", e => { const g = e.target.closest && e.target.closest("[data-lp]"); if (g) location.href = g.getAttribute("data-lp"); });
  // The page Continue opens for a step: Submission has none, so its Continue goes on to Take in (coordinator, 12:55).
  const continueStep = id => id === "examday" ? "scan" : id;
  // Where a step's Continue goes, and what it is called (P1, E19, E25, E59). The authoring step's page depends on the
  // exam's route: on a prepared folder it is Bring in your exam until version 1 is certified, then Proof on Print; on the
  // Author route, Print. Every Continue (the board's, Where am I?'s link, each page's #stepNext) reads this one answer.
  // Root cause of P1 in 1.3: the step's page was fixed to Print in STEPS, and nothing read the route or the intake's record.
  function stepTarget(S, at) {
    const id = continueStep(at);
    if (id === "author" && S && S.route === "prepared_folder") {
      const it = ((S && S.items) || []).find(x => x.id === "intake");
      return it && it.done ? { page: "GradeLoop_print.html", name: S.work ? "Publish" : "Proof", screen: S.work ? "publish" : "proof" } : { page: "GradeLoop_intake.html", name: "Bring in your exam", screen: "intake-folder" };
    }
    if (id === "scan" && S && S.work) return { page: PAGES.subs, name: stepOf(S, id).name, screen: "submissions" };
    return { page: STEP[id].page, name: stepOf(S, id).name, screen: CONTINUE_SCREEN[id] || id };
  }
  // the screen a step's page opens on, for data-gl-continue (interface section 0)
  const CONTINUE_SCREEN = { checkin: "checkin", author: "print-folder", scan: "scan", names: "names-check", reader: "reader", grade: "grade", return: "return" };

  // ------------------------------------------------------------------ the door: the folder that holds the exams
  // (design 2a, section 1; coordinator's ruling 6 of 12:55). The browser's own window refuses the system folders; GradeLoop
  // sees only a folder's name, so it also refuses by name the top of a drive and the system folders, the GradeLoop program
  // folder (it holds gl_workspace.js and a start_GradeLoop file), and one exam's folder.
  const DOOR = {
    exam: "This is one assessment folder. Choose GradeLoop's working folder, the one that holds it.",
    program: "This is the GradeLoop program folder. Choose GradeLoop's working folder, not the one GradeLoop runs from.",
    system: "This is a system folder. Choose a folder of your own, for example in Documents.",
    denied: "Your browser did not allow that folder. Choose it again and press Allow.",
  };
  const SYSTEM_FOLDERS = new Set(["windows", "program files", "program files (x86)", "programdata", "appdata", "system32", "system", "library", "applications"]);
  async function examsFolderRefusal(h) {
    const nm = String((h && h.name) || "").trim();
    if (!nm || /^[A-Za-z]:\\?$/.test(nm) || nm === "/" || SYSTEM_FOLDERS.has(nm.toLowerCase())) return DOOR.system;
    const n = await names(h);
    if (has(n, "gl_workspace.js", "file") && n.some(([k, t]) => t === "file" && /^start_gradeloop\./i.test(k))) return DOOR.program;
    if (has(n, "checkin.json", "file") || (await kind(h)).kind === "exam") return DOOR.exam;
    return "";
  }
  // The one way a page asks for a file or a folder. Gives what was chosen (a list for files), or null; and when nothing came
  // back, for whatever reason, the page says so under the button that was pressed. Before 1.5 each page dropped the error
  // (W19): a pick that Chrome refused looked like a button that does nothing. Chrome's own error goes in the console, with no
  // path or name, since Chrome gives the same one for "Cancel" and for a refusal.
  const PICK_FAILED = { file: "The file was not opened. Try a copy of it in your Downloads folder or on the desktop.", folder: "The folder was not opened. Try a copy of it in your Downloads folder or on the desktop." };   // the coordinator's words (E107; 26 December, 11:50)
  async function pick(what, opts) {
    const at = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    document.querySelectorAll("[data-gl-pick-failed]").forEach(e => e.remove());
    try { return await (what === "folder" ? window.showDirectoryPicker(opts) : window.showOpenFilePicker(opts)); }
    catch (e) {
      console.warn(`GradeLoop: the ${what} picker gave ${e && e.name}: ${e && e.message}`);
      const p = document.createElement("p"); p.className = "err"; p.setAttribute("data-gl-pick-failed", (e && e.name) || "error"); p.setAttribute("role", "alert"); p.textContent = PICK_FAILED[what];
      const by = at && at.isConnected && (at.closest(".row, li, p, td") || at);
      if (!by) (document.querySelector("main") || document.body).prepend(p); else if (/^(LI|TD)$/.test(by.tagName)) by.appendChild(p); else by.after(p);
      return null;
    }
  }
  // The door's two buttons. stored: the exams folder the browser still holds from an earlier visit, or null: the door
  // works the same without it (principle 2). pick: the browser's folder window; permit: the browser's Allow.
  // Returns { h } for a folder to hand over, { h, msg } for a refusal, or {} when the person closed the window.
  async function openExamsFolder({ stored = null, pick, permit }) {
    let h = null;
    if (stored && await permit(stored)) h = stored;
    if (!h) { h = await pick(); if (!h) return {}; if (!(await permit(h))) return { h, msg: DOOR.denied }; }
    const msg = await examsFolderRefusal(h);
    return msg ? { h, msg } : { h };
  }
  // The folder that holds the exams, chosen on the door or with Change (E127). A different folder than before: an exam
  // remembered from the old one (the browser's and this tab's, here and on Typeset) is forgotten, unless it lies inside the
  // new one. Another tab's own exam is never touched. The same folder again, or a first folder, forgets nothing. Returns
  // true when the folder is a different one. Root cause of F1: nothing but the remembered folder was ever offered.
  // Where a folder is, as far as a page can know: from the exams folder down (the browser never tells a page the rest of the path)
  async function shownPath(h, ...rest) { let up = [h.name]; const top = await raw.get("exams-parent").catch(() => null);
    if (top) try { const p = await top.resolve(h); if (p) up = [top.name, ...p]; } catch (e) { /* the folder's own name */ } return [...up, ...rest].join("\\"); }
  async function insideFolder(parent, h) { try { return (await parent.resolve(h)) !== null; } catch (e) { return false; } }
  async function setExamsFolder(h) {
    const was = await raw.get("exams-parent"); let same = !was;
    if (was) try { same = await was.isSameEntry(h); } catch (e) { same = false; }
    await DB.set("exams-parent", h);
    if (same) return false;
    for (const k of ["exam-folder", "print-root"]) for (const key of tabId ? [k, own(k)] : [k]) {
      const x = await raw.get(key); if (x && !(await insideFolder(h, x))) await raw.set(key, null);
    }
    return true;
  }
  // The door with a folder remembered, on the first screen and in the check-in: Yes names the folder and opens it again; a
  // third button, before No, opens another one.
  function doorRemembers(h, other) {
    const yes = document.getElementById("bYes"); yes.textContent = `Yes: open ${h.name}`;
    if (document.getElementById("bOther")) return;
    const b = document.createElement("button"); b.id = "bOther"; b.className = "quiet"; b.textContent = "Yes: open a different folder"; b.onclick = other; yes.after(b);
  }

  // The browser's handle store (IndexedDB "gradeloop", store "handles"): folder handles only, never files.
  // Each tab carries its own exam (addendum 6, D3): the assessment folder, Print's folder and Grade's assistant grader package are kept
  // per tab (key@tab, the tab's id in its session storage), and also as the browser's remembered folder (key), which a tab
  // reads only when it is opened fresh with nothing of its own. A tab that opens an exam tells the other tabs; a tab on
  // another exam stays on it and says so in one line.
  const TAB_KEYS = new Set(["exam-folder", "print-root", "grade-package"]);
  const TAB_DAYS = 30;     // a tab's own keys are dropped after this many days
  const tabId = (() => { if (!BROWSER) return ""; try { let t = sessionStorage.getItem("gl-tab");
    if (!t) { t = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); sessionStorage.setItem("gl-tab", t); } return t; } catch (e) { return ""; } })();
  const raw = {
    open: () => new Promise((res, rej) => { const r = indexedDB.open("gradeloop", 1); r.onupgradeneeded = () => r.result.createObjectStore("handles"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }),
    async get(k) { try { const d = await this.open(); return await new Promise(res => { const q = d.transaction("handles").objectStore("handles").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } },
    async set(k, v) { try { const d = await this.open(); await new Promise(res => { const tx = d.transaction("handles", "readwrite"); tx.objectStore("handles").put(v, k); tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* not remembered: chosen again next time */ } },
    async prune() { try { const d = await this.open(), now = Date.now();
      await new Promise(res => { const tx = d.transaction("handles", "readwrite"), st = tx.objectStore("handles"), q = st.getAllKeys();
        q.onsuccess = () => { for (const k of q.result) { const m = /@([0-9a-z]+)-/.exec(String(k)); if (m && now - parseInt(m[1], 36) > TAB_DAYS * 864e5) st.delete(k); } };
        tx.oncomplete = res; tx.onerror = res; }); } catch (e) { /* kept: dropped another time */ } },
  };
  const own = k => k + "@" + tabId;
  const DB = {
    open: raw.open,
    tab: tabId,
    async get(k) {
      if (TAB_KEYS.has(k) && tabId) {
        const mine = await raw.get(own(k)); if (mine !== undefined) return mine;
        const shared = await raw.get(k); await raw.set(own(k), shared === undefined ? null : shared); return shared ?? null;   // a fresh tab: the remembered folder, now this tab's
      }
      return (await raw.get(k)) ?? null;
    },
    async set(k, v) {
      if (TAB_KEYS.has(k) && tabId) await raw.set(own(k), v);
      await raw.set(k, v);
      if (k === "exam-folder" && v && v.name) announce(v);
    },
  };
  // Another tab opened an exam: this tab stays on its own, and says so (addendum 6, D3)
  const channel = BROWSER && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("gradeloop") : null;
  // the check-in's reader, the one owner of the exam's name; read when called, as gl_checkin.js reads this file
  const GLCx = () => (typeof window !== "undefined" && window.GLC) || require("./gl_checkin.js");
  async function examTitle(h) {
    if (!h) return ""; const c = await checkin(h).catch(() => null);
    const t = c && c.exam ? GLCx().examName(GLCx().load(c)) : ""; return t || h.name;   // the one exam name (addendum 17, D1)
  }
  async function announce(h) { if (!channel) return; try { channel.postMessage({ kind: "exam", tab: tabId, h, title: await examTitle(h) }); } catch (e) { /* the other tabs are not told */ } }
  const otherTabLine = (theirs, mine) => `Another tab opened ${theirs}. This tab stays on ${mine}.`;
  if (channel) channel.onmessage = async e => {
    const m = e.data || {}; if (m.kind !== "exam" || m.tab === tabId || !m.h) return;
    const mine = await raw.get(own("exam-folder")); if (!mine) return;
    let same = false; try { same = await mine.isSameEntry(m.h); } catch (x) { same = mine.name === m.h.name; }
    if (same) return;
    let p = document.getElementById("otherTab");
    if (!p) { p = document.createElement("p"); p.id = "otherTab"; p.className = "othertab"; p.setAttribute("role", "status"); const h = document.querySelector("header.top"); if (h) h.after(p); else document.body.prepend(p); }
    p.textContent = otherTabLine(m.title, await examTitle(mine));
  };
  if (BROWSER) raw.prune();
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  async function names(dir) { const n = []; try { for await (const [k, h] of dir.entries()) if (!k.startsWith(".")) n.push([k, h.kind]); } catch (e) {} return n; }
  const has = (n, name, kind) => n.some(([k, t]) => k.toLowerCase() === name && (!kind || t === kind));

  // what a chosen folder is: "exam" (an assessment folder), "package" (an assistant grader package), "grading" (a grading folder on its own),
  // "empty", or "other"; and, for the folders GradeLoop knows, inside which folder the user probably meant to be
  async function kind(dir) {
    const n = await names(dir);
    if (!n.length) return { kind: "empty" };
    if (has(n, "package.json", "file")) return { kind: "package" };
    if (["author", "source", "print", "classlist", "identity"].some(k => has(n, k, "directory"))) return { kind: "exam" };
    if (has(n, "exam", "directory") && (has(n, "bodies", "directory") || has(n, "results", "directory") || has(n, "checkout", "directory")))
      return dir.name.toLowerCase() === "grading" ? { kind: "other", inside: "grading" } : { kind: "grading" };   // the assessment folder's own grading folder: open the assessment folder
    if (has(n, "exam", "directory")) return { kind: "exam" };
    const nm = dir.name.toLowerCase();
    const inside = { grading: "grading", gradescope: "gradescope", handoff: "handoff", returned: "returned", exam: "exam", print: "print", scans: "scans", classlist: "classlist", source: "source", author: "author", output: "output", identity: "identity" }[nm];
    return { kind: "other", inside };
  }
  // in words: what was chosen, and what to choose instead
  function wrongFolder(k, dir, want) {
    const nm = esc(dir.name);
    if (k.inside) return `You chose <code>${nm}</code>, a folder <i>inside</i> an assessment folder. Choose the assessment folder itself, one level up (the one that holds <code>exam</code>, <code>classlist</code> and <code>scans</code>).`;
    if (k.kind === "empty") return `<code>${nm}</code> is empty. ${want === "exam" ? "An empty folder becomes an assessment only in Typeset. Here, choose the assessment folder Print made." : "Choose the assessment folder, or the folder an assistant grader package was unzipped to."}`;
    if (k.kind === "package") return `<code>${nm}</code> is an assistant grader package. Open it on the Grade page; here, choose the assessment folder.`;
    if (k.kind === "grading") return `<code>${nm}</code> is a grading folder made by an earlier version of GradeLoop, outside the assessment folder. Choose the assessment folder.`;
    return `<code>${nm}</code> is not an assessment folder: it holds none of <code>exam</code>, <code>classlist</code>, <code>scans</code>, <code>print</code>. Choose the folder Print made for this exam.`;
  }

  async function permit(h, mode) {
    try { if ((await h.queryPermission({ mode })) === "granted") return true; return (await h.requestPermission({ mode })) === "granted"; } catch (e) { return false; }
  }

  // The folder bar at the top of a page. opts: { key, mode, accept: ["exam", ...], choose: label, hint, onOpen(handle, kind) }
  // It offers "Open <remembered>" when a folder is remembered, and "Choose ..." always.
  async function bar(el, opts) {
    const key = opts.key || "exam-folder", mode = opts.mode || "readwrite", accept = opts.accept || ["exam"];
    let remembered = await DB.get(key);
    if (!remembered && opts.fallbackKey) remembered = await DB.get(opts.fallbackKey);
    const render = (msg, cls) => {
      el.innerHTML = `<div class="glws">
        ${remembered ? `<button class="glws-open" data-open>Open ${esc(remembered.name)}</button>` : ""}
        <button class="glws-choose${remembered ? " quiet" : ""}" data-choose>${esc(remembered ? opts.chooseOther || "Choose another folder" : opts.choose || "Choose the assessment folder")}</button>
        <div class="glws-hint">${opts.hint || ""}</div>
        <div class="glws-msg ${cls || ""}">${msg || ""}</div></div>`;
      const o = el.querySelector("[data-open]"); if (o) o.onclick = () => go(remembered, true);
      el.querySelector("[data-choose]").onclick = async () => { const h = await pick("folder", { mode, id: "gradeloop-" + key }); if (!h) return; go(h, false); };
    };
    async function go(h, wasRemembered) {
      if (!(await permit(h, mode))) return render(`Chrome could not open <code>${esc(h.name)}</code> (moved, renamed, or permission not given). Choose it again.`, "glws-err");
      const k = await kind(h);
      if (!accept.includes(k.kind)) return render(opts.refuse ? opts.refuse(k, h) : wrongFolder(k, h, accept[0]), "glws-err");
      // One assessment folder for every page: choosing an assessment folder anywhere makes it the one every page opens, the Grade page
      // included. Only the Grade page remembers a folder of its own, and only an assistant grader package (or an older grading folder),
      // which is forgotten as soon as an assessment folder is chosen anywhere.
      remembered = h;
      if (k.kind === "exam" || key === "exam-folder") { await DB.set("exam-folder", h); await DB.set("grade-package", null); }
      else await DB.set(key, h);
      projH = h; projKind = k.kind; projDraw();
      // the folder's name, once, and no Change: another folder is opened from the board or the first screen (addendum 7, E4; W9)
      el.innerHTML = `<div class="glws glws-on"><span>${esc(opts.openLabel || "Assessment folder")}: <b>${esc(h.name)}</b></span>${opts.infoFor ? ` <button class="quiet small" data-info aria-expanded="false">What is in it?</button>` : ""}</div>`;
      const ib = el.querySelector("[data-info]"), info = opts.infoFor && document.getElementById(opts.infoFor);   // the start page: what is in the assessment folder, opened beside it
      if (ib && info) { ib.onclick = () => { info.open = !info.open; ib.setAttribute("aria-expanded", info.open); ib.textContent = info.open ? "Hide what is in it" : "What is in it?"; }; }
      try { await opts.onOpen(h, k.kind); if (typeof whereRefresh === "function") whereRefresh(); } catch (e) { render(`Could not open <code>${esc(h.name)}</code>: ${esc(e.message || e)}`, "glws-err"); }
    }
    render();
    // Chrome already allowed this folder in this session: open it straight away, without the button
    // beforeAuto: what the page reads first from that folder (Grade: your name, from the check-in; addendum 2, A8)
    if (remembered && opts.beforeAuto && opts.auto !== false && !/[?&](noauto|package)\b/.test(location.search)) try {
      if ((await remembered.queryPermission({ mode })) === "granted") await opts.beforeAuto(remembered); } catch (e) { /* read nothing */ }
    if (remembered && opts.auto !== false && !/[?&](noauto|package)\b/.test(location.search)) try {
      if ((await remembered.queryPermission({ mode })) === "granted" && (!opts.canAuto || opts.canAuto()) && accept.includes((await kind(remembered)).kind)) go(remembered, true);
    } catch (e) { /* the button stays */ }
    return { open: () => remembered && go(remembered, true), reset: () => render() };
  }
  const CSS = `.glws { display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px; margin:6px 0 14px; }
    .glws-hint { flex-basis:100%; font-size:14px; color:var(--muted, #555); } .glws-hint:empty, .glws-msg:empty { display:none; }
    .glws-msg { flex-basis:100%; } .glws-err { color:var(--bad, #b00020); font-weight:600; } .glws-on span { font-size:15px; }
    .youdo { border-left:5px solid var(--bad); background:rgba(193,2,48,.07); border-radius:6px; padding:8px 12px; margin:10px 0; }
    .youdo::before { content:"You do this"; display:block; font-size:12px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:var(--bad); margin-bottom:2px; }
    .youdo.done { border-left-color:var(--ok); background:rgba(38,96,65,.08); }
    .youdo.done::before { content:"Done ✓"; color:var(--ok); }
    .youdo .youdo-tick { display:block; margin-top:6px; font-size:14px; font-weight:600; }`;
  if (BROWSER) { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }

  // Writes a file in a folder. Windows refuses to replace a file that another program has open (Excel keeps a .csv locked,
  // a PDF viewer a .pdf), and the browser then reports a bare InvalidStateError; this says which file, and what to do.
  async function writeFile(dir, name, data) {
    try { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close(); }
    catch (e) {
      if (e && /InvalidState|NoModificationAllowed|NotReadable/.test(e.name || ""))
        throw new Error(`could not write ${name}: the file is open in another program (Excel, say, or a PDF viewer). Close it there and press the button again.`);
      throw e;
    }
  }
  // subfolders, made when asked
  const sub = (dir, name, create = false) => dir.getDirectoryHandle(name, { create });
  async function isEmptyDir(dir) { return !(await names(dir)).length; }
  async function clear(dir) { for (const [k] of await names(dir)) await dir.removeEntry(k, { recursive: true }); }

  // ------------------------------------------------------------------ a zip file, written as it goes (stored, not compressed:
  // the answer pages are PDFs and images, already compressed). Windows, macOS and Linux open it without any program.
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function writeZip(writable, entries) {        // entries: [{ name: "a/b.pdf", data: Uint8Array | async () => Uint8Array }]
    const central = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate()) & 0xFFFF, tm = (d.getHours() << 11 | d.getMinutes() << 5 | (d.getSeconds() >> 1)) & 0xFFFF;
    for (const e of entries) {
      const data = typeof e.data === "function" ? await e.data() : e.data, name = new TextEncoder().encode(e.name), crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      await writable.write(new Uint8Array(h.buffer)); await writable.write(name); await writable.write(data);
      central.push({ name, crc, size: data.length, off }); off += 30 + name.length + data.length;
      if (off > 0xFFFFFFF0) throw new Error("the package would be larger than 4 GB");
    }
    let cdSize = 0;
    for (const c of central) {
      const h = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x02014b50, true); h.setUint16(4, 20, true); h.setUint16(6, 20, true); h.setUint16(8, 0x0800, true); h.setUint16(10, 0, true); h.setUint16(12, tm, true); h.setUint16(14, dt, true);
      h.setUint32(16, c.crc, true); h.setUint32(20, c.size, true); h.setUint32(24, c.size, true); h.setUint16(28, c.name.length, true);
      h.setUint32(42, c.off, true);
      await writable.write(new Uint8Array(h.buffer)); await writable.write(c.name); cdSize += 46 + c.name.length;
    }
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, central.length, true); e.setUint16(10, central.length, true); e.setUint32(12, cdSize, true); e.setUint32(16, off, true);
    await writable.write(new Uint8Array(e.buffer));
    return { files: central.length, bytes: off + cdSize + 22 };
  }

  // "You do this" boxes: red until done, then green. A box the page checks by itself has data-auto (the page calls GLW.done);
  // any other box gets a tick box, remembered in this browser for that box's text
  const tickKey = el => "gl-youdo:" + (el.dataset.key || el.textContent.replace(/\s+/g, " ").trim().slice(0, 160));
  function done(el, on = true) { if (el) el.classList.toggle("done", !!on); }
  function enhance(root) {
    (root.querySelectorAll ? root : document).querySelectorAll(".youdo:not([data-auto]):not([data-ticked])").forEach(el => {
      el.dataset.ticked = "1"; const k = tickKey(el);
      const lab = document.createElement("label"); lab.className = "youdo-tick"; lab.innerHTML = '<input type="checkbox"> Done';
      const cb = lab.querySelector("input"); let was = false; try { was = localStorage.getItem(k) === "1"; } catch (e) {}
      cb.checked = was; done(el, was);
      cb.onchange = () => { done(el, cb.checked); try { cb.checked ? localStorage.setItem(k, "1") : localStorage.removeItem(k); } catch (e) {} };
      el.appendChild(lab);
    });
  }
  const startEnhance = () => { enhance(document); new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.matches && n.matches(".youdo")) enhance(n.parentNode); else enhance(n); } }).observe(document.body, { childList: true, subtree: true }); };
  if (BROWSER) { if (document.body) startEnhance(); else document.addEventListener("DOMContentLoaded", startEnhance); }


  // ------------------------------------------------------------------ "Where am I?": this exam's punch list, read from the assessment folder
  // One list for the instructor, on every page: what is done (green), the one thing to do next (red), what comes later (grey).
  // Everything is worked out from the files in the assessment folder; nothing is stored for it. Graders working from a package never see it.
  const PAGES = { intake: "GradeLoop_intake.html", print: "GradeLoop_print.html", scan: "GradeLoop_scan_in.html", match: "GradeLoop_match.html", subs: "GradeLoop_submissions.html", names: "GradeLoop_names.html", reader: "GradeLoop_reader.html", grade: "GradeLoop_grade.html", ret: "GradeLoop_return.html" };
  const SUBS_NAME = "Take in student files";   // the assignment intake's name and sentence: the coordinator's words 19 (E107)
  const SUBS_LINE = "Bring in the files students handed in through Canvas. GradeLoop checks each file, keeps names apart, and lays out the answers for grading.";
  // The step each page belongs to (Name kept exams is part of Sort and match)
  const PAGE_STEP = { [PAGES.intake]: "author", [PAGES.print]: "author", [PAGES.scan]: "scan", [PAGES.match]: "scan", [PAGES.subs]: "scan", [PAGES.names]: "names", [PAGES.reader]: "reader", [PAGES.grade]: "grade", [PAGES.ret]: "return" };
  // what kind of data each page holds, in plain words: one place for the badge on every page and the tags in Where am I
  const DATA = { [PAGES.intake]: ["none", "No student work on this page", "the exam only"], [PAGES.print]: ["none", "No student work on this page", "the exam only"],
    [PAGES.scan]: ["names", "This page holds names", "student records: the scans with their front pages, and the class list"],
    [PAGES.match]: ["names", "This page holds names", "student records: front pages and the class list"],
    [PAGES.subs]: ["names", "This page holds names", "student records"],
    [PAGES.names]: ["names", "This page may hold names", "answers by booklet number; a student may have written a name, ID or email inside one, so they are student records until checked"],
    [PAGES.reader]: ["nonames", "No names on this page", "answers by booklet number only"], [PAGES.grade]: ["nonames", "No names on this page", "answers by booklet number only"],
    [PAGES.ret]: ["names", "This page holds names", "student records: this step joins names to grades again"] };
  const DATA_TAG = { [PAGES.scan]: "with names", [PAGES.match]: "with names", [PAGES.subs]: "with names", [PAGES.names]: "may hold names", [PAGES.reader]: "no names", [PAGES.grade]: "no names", [PAGES.ret]: "with names" };
  const FINISHED_WORK = "<b>This assignment is finished:</b> the grades are in your learning system and every graded assignment is back with its student. The assessment folder holds student records: keep the folder where your campus requires, for as long as it requires, then delete it.";
  const FINISHED = "<b>This exam is finished:</b> the grades are in your learning system and every graded exam is back with its student. The assessment folder holds student records: keep it where your campus requires, for as long as it requires, then delete it.";
  async function dirOf(d, ...path) { try { for (const p of path) d = await d.getDirectoryHandle(p); return d; } catch (e) { return null; } }
  async function fileOf(d, ...path) { try { const dir = await dirOf(d, ...path.slice(0, -1)); return dir ? await (await dir.getFileHandle(path.at(-1))).getFile() : null; } catch (e) { return null; } }
  async function textOf(d, ...path) { const f = await fileOf(d, ...path); return f ? f.text() : null; }
  async function jsonOf(d, ...path) { try { const t = await textOf(d, ...path); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function csvRows(text) {
    const rows = []; let row = [], f = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(f); rows.push(row); row = []; f = ""; }
      else f += c; }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.length > 1 || r[0]);
  }
  const qidOf = i => "q" + String(i).padStart(2, "0");
  // a chat assistant solved the question and a chat assistant drafted its items: they must be different, named chats (the grading page's rule)
  function chatClash(r) {
    if (!r || !r.solved || !r.drafted) return false;
    const n = s => String(s || "").trim().toLowerCase(), s = n(r.solved.chat), d = n(r.drafted.chat);
    return !s || !d || s === d;
  }
  // a rubric ready for grading and for AI suggestions: approved, with the instructor's final answer, and no chat clash.
  // The one rule, used by every page.
  // An answer box is often mostly empty. For viewing, blank space below the last line of writing is cut off,
  // keeping 8 mm below the writing; a box with no writing keeps its top 30 mm; nothing is cut if less than 10 mm would go.
  // Writing: a row with more than 3 dark pixels (light pencil counts), 4 mm in from every edge so the box's printed border is not counted.
  // src: a canvas or image at pxPerMm pixels per millimetre. Returns { canvas, cut }: cut is false, true, or "blank" (no writing seen).
  // Used by Grade (the grading cards) and AI assistance (the list of answers before sending), so both pages show the same.
  // The ink rule (E35, C13): writing is any mark darker than grey 170, at least 4 mm in from the box's edge, that is at
  // least 1 mm (4 pixels at 100 dpi) across in one direction or the other; a speck under that size (dust) is not writing.
  // It leans to "not blank": faint writing (grey 160), one thin stroke and a small name in a corner are all writing. The
  // test set's 92 boxes and the Certifier's drawn cases hold it (tests/check_for_names; certify, INK). Returns the box
  // with blank space below the last writing cut off, for viewing; cut is false, true, or "blank" (no writing seen).
  // Root cause in 1.3: a row counted as writing only with more than 3 dark pixels in it, so a thin steep stroke was blank.
  function inkMarks(d, w, h, edge, minPx) {
    const dark = new Uint8Array(w * h);
    for (let y = edge; y < h - edge; y++) for (let x = edge; x < w - edge; x++) { const i = (y * w + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 3 * 170) dark[y * w + x] = 1; }
    let last = -1; const stack = [];
    for (let y = edge; y < h - edge; y++) for (let x = edge; x < w - edge; x++) {
      if (dark[y * w + x] !== 1) continue;
      let x0 = x, x1 = x, y0 = y, y1 = y; dark[y * w + x] = 2; stack.push(y * w + x);
      while (stack.length) { const p = stack.pop(), py = (p / w) | 0, px = p - py * w;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const q = p + dy * w + dx, qy = py + dy, qx = px + dx;
          if (qx >= edge && qx < w - edge && qy >= edge && qy < h - edge && dark[q] === 1) { dark[q] = 2; stack.push(q); } } }
      if (x1 - x0 + 1 >= minPx || y1 - y0 + 1 >= minPx) last = Math.max(last, y1);
    }
    return last;
  }
  // The blank-box decision alone (A1): no mark that counts as writing (inkMarks above). The one rule for every page.
  function inkBlank(src, pxPerMm) {
    const w = src.width, h = src.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(src, 0, 0);
    return inkMarks(cx.getImageData(0, 0, w, h).data, w, h, Math.round(4 * pxPerMm), Math.max(2, Math.round(1.016 * pxPerMm))) < 0;
  }
  // Blank space below the writing cut off, for viewing: 1.3's trimming, unchanged (coordinator A1: nothing but the blank
  // decision changes). cut is false, true, or "blank"; "blank" is now inkBlank's decision, and a box 1.3 called blank
  // that inkBlank finds written is reported as trimmed (true), with 1.3's picture.
  // The pages of an answer that the check for names and AI assistance look at: every page of a handwritten answer in an assignment
  // (E200), otherwise the one place its box names. at: its place among the unit's pieces, as an assistant grader package names it.
  // ex: whose; exam\pages.json, written when the files are taken in, says which pages of that student's answer PDF are this answer's, in
  // order (pdf), also the pages beyond the maximum that the instructor let in (H1); an assignment taken in without it has its layout's
  let OWNP = {};
  // ex: the assessment folder. A pages.json from before 1.6.1 (no photos: 1) does not say which answers have a photo the student kept:
  // that is read now from the students' own files, and kept (E237). Without ex it cannot be read: photosUnknown() is true
  let UNKNOWN = false; const photosUnknown = () => UNKNOWN;
  async function loadPages(examDir, ex) { OWNP = {}; UNKNOWN = false; let j = null; try { j = JSON.parse(await (await (await examDir.getFileHandle("pages.json")).getFile()).text()); OWNP = j.booklets || {}; } catch (e) { /* an exam has none */ }
    const hand = j && j.photos !== 1 ? handUnits(await jsonOf(examDir, "exam.json")) : new Set();      // an assignment with no part written by hand has no such photo
    if (hand.size && Object.keys(OWNP).length) { if (!ex) UNKNOWN = true; else { await markPhotos(ex, OWNP, hand); try { await writeFile(examDir, "pages.json", JSON.stringify({ gradeloop_pages: 1, photos: 1, booklets: OWNP }, null, 1) + "\n"); } catch (e) { /* read again next time */ } } }
    return OWNP; }
  // own: { booklet: { unit: { at } } }, marked in place from the students' files in submissions; only numbers leave this function. A file
  // that cannot be read: nobody can say, so all its handwritten answers stay with the instructor
  const handUnits = exam => new Set(((exam && exam.boxes) || []).filter(b => (b.pieces || []).some(p => p.kind === "page")).map(b => b.unit_id));
  async function markPhotos(ex, own, hand) { if (!hand.size) return; const rec = await jsonOf(ex, "identity", "submissions.json"), fs = rec && Array.isArray(rec.files) ? rec.files : [];
    for (const n of Object.keys(own)) {
      const f = fs.filter(x => x.number === n && (x.outcome === "taken_in" || x.outcome === "let_in")).at(-1); let units = null;
      try { units = await window.GLU.photoUnits(await fileOf(ex, "submissions", ...f.saved.split("/"))); } catch (e) { units = [...hand]; }
      for (const u of Object.keys(own[n])) if (units.includes(u)) own[n][u].photo = true; else delete own[n][u].photo; } }
  const ownPages = (b, ex) => ((OWNP[ex] || {})[b.unit_id]) || null;
  function aiPages(b, ex) { const p = (b.pieces || []).map((x, k) => ({ ...x, at: k + 1 })).filter(x => x.kind === "page"); if (!p.length) return [{ page: b.page, rect_mm: b.rect_mm, at: 1 }];
    const own = ownPages(b, ex); return own ? own.at.map((pdf, k) => ({ kind: "page", k: k + 1, at: k + 1, pdf, page: (p[k] || p[0]).page, rect_mm: b.rect_mm })) : p; }
  // the parts on this student's pages of this answer: as labeled on a page let in, otherwise the page group's
  // an answer with a photo the student kept (E236): the whole photo, not the writing area, so people grade it and no AI provider gets it (E237).
  // own: the booklets of another folder's pages.json (the board reads many); otherwise the exam this page has open
  const keptPhoto = (b, ex, own = OWNP) => !!((own[ex] || {})[b.unit_id] || {}).photo;
  const holdsOf = (b, ex) => (ownPages(b, ex) || {}).holds || b.page_holds || [];
  // A page not handed in is a page with nothing on it at all, every point of it white: it is not looked at and not sent. A page
  // with the faintest mark is. When all are so, the first stands for the answer, as an empty box does.
  function handedIn(pages) { const white = c => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i++) if (d[i] !== 255) return false; return true; };
    if (pages.length < 2) return pages; const some = pages.filter(c => !white(c)); return some.length ? some : pages.slice(0, 1); }
  // an answer's pages as one picture, one below the other: for the eye, and to see whether an answer is blank
  function stacked(pages) { if (pages.length < 2) return pages[0] || null; const c = document.createElement("canvas"); c.width = Math.max(...pages.map(p => p.width)); c.height = pages.reduce((a, p) => a + p.height, 0);
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); let y = 0; for (const p of pages) { x.drawImage(p, 0, y); y += p.height; } return c; }
  // Parts on one page go out together or not at all: the page is sent whole, so an answer kept out, held for a possible name, or
  // graded by people only keeps out the answers of the parts it shares its page with. boxes: the questions; answersOf(i): the answers of question i.
  const pageMates = (boxes, i, ex) => { const h = holdsOf(boxes[i], ex); return h.length ? boxes.map((b, k) => k).filter(k => k === i || h.includes(boxes[k].name)) : [i]; };
  const mateOut = (boxes, answersOf, i, ex) => pageMates(boxes, i, ex).some(k => k !== i && (boxes[k].people_only || (a => !!a && (a.kept_out || (a.held && !a.cleared)))((answersOf(k) || {})[ex])));
  // what the AI is told of a page that holds several parts (E194); "" when it holds one
  const sharedPage = (b, n = 1, ex) => { const h = holdsOf(b, ex); return h.length < 2 ? "" : `${n > 1 ? "These pages hold" : "This page holds"} ${h.slice(0, -1).join(", ")} and ${h.at(-1)}. Read and suggest only for the work marked ${b.name}.`; };
  function trimBlank(src, pxPerMm) {
    const w = src.width, h = src.height, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(src, 0, 0);
    const edge = Math.round(4 * pxPerMm), d = cx.getImageData(0, 0, w, h).data, blank = inkMarks(d, w, h, edge, Math.max(2, Math.round(1.016 * pxPerMm))) < 0;
    let last = -1;
    for (let y = h - edge - 1; y >= edge && last < 0; y--) {
      let dark = 0;
      for (let x = edge; x < w - edge; x++) { const i = (y * w + x) * 4; if (d[i] + d[i + 1] + d[i + 2] < 3 * 190 && ++dark > 3) { last = y; break; } }
    }
    const keep = last < 0 ? Math.min(h, Math.round(30 * pxPerMm)) : Math.min(h, last + Math.round(8 * pxPerMm));
    if (keep >= h - Math.round(10 * pxPerMm)) return { canvas: cv, cut: blank ? "blank" : false };
    const t = document.createElement("canvas"); t.width = w; t.height = keep; t.getContext("2d").drawImage(cv, 0, 0, w, keep, 0, 0, w, keep);
    return { canvas: t, cut: blank ? "blank" : true };
  }
  const rubricReady = r => !!(r && r.status === "approved" && String(r.answer || "").trim() && !chatClash(r));
  // ------------------------------------------------------------------ the solutions stage (addendum 18; rulings register
  // E2, E3, E10). One stage for the whole exam, right after Print file and before Exam day: its questions are exam\exam.json
  // (Print file freezes them), its files grading\rubric\qNN.json (Sort and match keeps them), approved once for the whole
  // exam. An instructor may put it off (solutions_deferred.json in the assessment folder: who and when), up to the AI's suggested
  // scores: those, grading and assistant grader packages wait until the solutions and rubrics are approved (S6).
  // solutionsState is the one reading of it, and solutionsGate the one check that the AI's suggested scores (the AI
  // reader's Suggest), grading and assistant grader packages make (S4, narrowed by S6: reading the handwriting and Check for names
  // evaluate nothing, so they never wait for it).
  async function solutionsState(ex) {
    const exam = await jsonOf(ex, "exam", "exam.json"), boxes = exam && Array.isArray(exam.boxes) ? exam.boxes : [];
    const g = await dirOf(ex, "grading"), questions = [];
    for (let i = 0; i < boxes.length; i++) { const rub = g ? await jsonOf(g, "rubric", qidOf(i) + ".json") : null; questions.push({ q: qidOf(i), name: boxes[i].name || qidOf(i), ok: rubricReady(rub) }); }
    const missing = questions.filter(x => !x.ok).map(x => x.name), deferred = await jsonOf(ex, "solutions_deferred.json");
    return { printed: !!exam, questions, missing, approved: questions.length > 0 && !missing.length, deferred: deferred && deferred.by && deferred.deferred !== false ? deferred : null };
  }
  const SOLUTIONS_NEEDED = "The AI's suggested scores and grading need the approved solutions and rubrics";
  // graded in GradeLoop, by the check-in: the only exams the stage and its gate are for (others work as before)
  const gradedHere = ck => !!(ck && ck.services && ck.services.grade && ((ck.grading && ck.grading.grade_in) || "gradeloop") === "gradeloop");
  const GLSx = () => (typeof window !== "undefined" && window.GLS) || require("./gl_steps.js");   // the task names (gl_steps.js, O1)
  // the gate: { ok, line }. ex: the assessment folder; a page opened on a grading folder alone (an assistant grader package) has no gate here:
  // a package is made only once the stage is approved.
  // An exam made before the check-in (1.1), or one whose check-in grades outside GradeLoop, works as before: no gate.
  async function solutionsGate(ex) {
    if (!ex) return { ok: true, line: "" };
    if (!gradedHere(await jsonOf(ex, "checkin.json"))) return { ok: true, line: "" };
    const st = await solutionsState(ex);
    if (!st.printed || st.approved) return { ok: true, line: "", state: st };
    return { ok: false, state: st, line: `${SOLUTIONS_NEEDED}. Not yet approved: ${st.missing.join(", ")}. Open Grade on this assessment folder: the solutions and rubrics are made there, for the whole exam at once.` };
  }
  // ------------------------------------------------------------------ a held or kept-out answer (W30; E95; walk findings 30 and 21)
  // What is known about one answer, from its record in grading\ai: null when it was never held or kept out. The one reading
  // of it for Grade's note, the page banners and Where am I?. what: "name", "id", "email", "marked" (Read put its own mark,
  // which does not say which of the three), "label" (a label such as "Partner:"), "unread" (the check's reply could not be used) or "you" (kept out by the instructor, nothing found); state: "held" (waiting for the instructor), "out"
  // (kept out) or "cleared" (a false alarm, by the instructor); sent: it went to the AI provider before it was held (Read's
  // typed reading is checked after Read). Root cause of 30 and 21: the banner was fixed for each page, and Where am I? looked
  // only at answers still waiting, so an answer kept out for a name counted as "no names found".
  const FOUND_WORDS = { name: "A name was found here", id: "A number shaped like a student ID was found here", email: "An email address was found here", marked: "The AI marked a name, ID or email here",
    label: "A label for a name was found here", unread: "Check for names could not tell what is in this answer", you: "You kept this answer out" };
  function heldInfo(a) {
    if (!a || !(a.held || a.kept_out || (a.cleared && (a.held_reason || (a.local && (a.local.found || []).length))))) return null;
    const why = [...((a.local && a.local.found) || []), a.held_reason || "", a.kept_out_reason || ""].join("; "), MARKED = /the (?:AI|reader) marked a name, ID or email/g, rest = why.replace(MARKED, "");
    const what = /\ba name\b|class list/.test(rest.replace(/has a label for a name/g, "")) ? "name" : /student ID/.test(rest) ? "id" : /email/.test(rest) ? "email" : rest !== why ? "marked" : /has a label/.test(rest) ? "label" : /no usable reply/.test(why) ? "unread" : "you";
    return { what, state: a.kept_out ? "out" : a.cleared ? "cleared" : "held", sent: typeof a.reading === "string" };
  }
  // E155 (26 December 2026): for a homework or a lab the check for names cannot be switched off: no screen offers it, and a
  // switch found off in name_check.json or in the check-in changes nothing. exam: exam.json.
  const checkLocked = exam => !!(exam && exam.kind && exam.kind !== "exam");
  const typedBox = b => /^typed\b/.test((b && b.answer_type) || "");
  // whether an answer has been through the check: by the local model and, when it is typed, compared with the class list too; or
  // decided by a person. The one rule for Check for names, AI assistance and Where am I?
  const checkedForNames = (b, a) => !!a && !!(a.cleared || (a.local && (!typedBox(b) || a.local.class_list)));
  // why an answer is held, from what was found (a.local.found): what the local model saw, or a rule of GradeLoop's own, in its words
  const sawWords = f => /^(matches the class list|has a label for a name)$/.test(f) ? f : `the check on this computer saw ${f}`;
  // the note beside the answer on Grade; "" for an answer never held, or cleared as a false alarm
  function heldNote(a) {
    const h = heldInfo(a); if (!h || h.state === "cleared") return "";
    return `${FOUND_WORDS[h.what]}; this answer was ${h.sent ? "sent once, to be read, before that" : "never sent"}.`;
  }
  // the banner of a page that shows such answers: [title, line], or null when there is none (the page keeps its own)
  function heldBand(answers) {
    const L = answers.map(heldInfo).filter(h => h && h.state !== "cleared"); if (!L.length) return null;
    const names = L.filter(h => h.what === "name"), sent = names.some(h => h.sent);
    return ["This page may hold names", names.length ? `a student wrote a name inside an answer; that answer was ${sent ? "held back once it was found" : "never sent"}`
      : `${count(L.length, "answer")} held back or kept out: a student may have written a name, ID or email inside`];
  }
  // Where am I?'s words for Check for names once any answer was held; "" when none was. nChecked: the answers checked
  function heldWords(nChecked, infos) {
    const L = infos.filter(Boolean), c = L.filter(h => h.state === "cleared").length, k = L.length - c; if (!L.length) return "";
    return [`${nChecked} checked`, ...(k ? [`${k} held back`] : []), ...(c ? [`${c} cleared by you`] : [])].join("; ");
  }
  // E162 (27 December 2026): a held answer is kept out of the AI from the start, and nothing is left undecided. The instructor may switch
  // it to Clear when what was seen is not a person, and back; who and when are kept with the answer (decisions).
  const keptOut = a => !!a && !!(a.kept_out || (a.held && !a.cleared));
  // How far Check for names is: the one count, for its page, its bar, AI assistance and Where am I? (N5). boxes: the questions; answersOf(i): the
  // answers of question i; blank: the boxes confirmed blank; again: the answers being checked once more, not counted until they are. An answer the instructor kept out counts as checked.
  function namesCount(boxes, exams, answersOf, blank, again) {
    const C = { tot: 0, chk: 0, held: 0, cleared: 0, by: [] };
    boxes.forEach((b, i) => { const q = { name: b.name || qidOf(i), tot: 0, chk: 0, held: 0 }, A = answersOf(i) || {}; C.by.push(q); if (b.people_only) return;
      for (const e of exams) { const id = `${e}/${b.name}`, a = A[e]; if (blank && blank.has(id)) continue; q.tot++;
        if ((checkedForNames(b, a) || (a && a.kept_out)) && !(again && again.has(id))) q.chk++;
        if (keptOut(a)) q.held++; else if ((heldInfo(a) || {}).state === "cleared") C.cleared++; } });
    for (const q of C.by) for (const k of ["tot", "chk", "held"]) C[k] += q[k];
    C.done = C.tot > 0 && C.chk === C.tot; return C;
  }
  // The table of held answers, on Check for names and on AI assistance. rows: [{ i, b, ex, a }]; o: { waiting: answers not yet checked; noun; picture(i, ex): a canvas or image; onSwitch(i, ex, clear) }
  const HELD_LINE = "Each of these is kept out of the AI and graded by you. Switch one to Clear only if what was seen is not a person, for example a variable called name.", CLEARED_LINE = "Cleared: this answer will go to the AI.";
  const waitingLine = n => `Not checked yet: ${count(n, "answer")} ${+n === 1 ? "waits" : "wait"} for Check for names.`;
  function heldTable(el, rows, o) {
    const wait = o.waiting ? `<p class="warn" data-gl-waiting style="margin:0 0 8px">${waitingLine(o.waiting)}</p>` : "";
    if (!rows.length) { el.innerHTML = wait || '<span class="muted">No answer is held back.</span>'; return; }
    el.innerHTML = `${wait}<p data-gl-heldline style="margin:0 0 8px">${HELD_LINE}</p><table><thead><tr><th>Answer</th><th>Why</th><th></th></tr></thead><tbody>${rows.map(({ i, b, ex, a }) => { const out = keptOut(a), id = `${i}|${ex}`;
      return `<tr data-gl-held="${out ? "out" : "cleared"}"><td><b>${esc(b.name)}</b> ${esc(ex)}</td>
      <td>${esc(a.held_reason || a.kept_out_reason || "kept out")}<br><button type="button" class="linkish" data-show="${id}" aria-expanded="false">Show the answer</button><div class="heldshown hide"></div></td>
      <td><div class="heldact"><button type="button" class="small ${out ? "isdone" : "quiet"}" data-out="${id}" aria-pressed="${out}">${out ? "Kept out" : "Keep it out"}</button><span class="muted">The answer never goes to the AI; you grade it yourself on the Grade page.</span></div>
        <div class="heldact"><button type="button" class="small ${out ? "quiet" : "partly"}" data-clear="${id}" aria-pressed="${!out}">${out ? "Clear: a false alarm" : "Cleared"}</button><span class="${out ? "muted" : "partline"}">${out ? "The answer goes to the AI and is graded as usual." : CLEARED_LINE}</span></div></td></tr>`; }).join("")}</tbody></table>
      <p class="muted" style="font-size:14px;margin:8px 0 0">A held answer is not sent, to read or to suggest; it is graded from ${o.noun === "exam" ? "the handwriting" : "the student's answer"}. Anything known about it stays on this computer.</p>`;
    // the answer itself, only when asked for (ruling of 26 December 2026, item 7); it never leaves this page
    el.querySelectorAll("[data-show]").forEach(btn => btn.onclick = async () => { const box = btn.nextElementSibling, open = btn.getAttribute("aria-expanded") === "true"; btn.setAttribute("aria-expanded", String(!open)); box.classList.toggle("hide", open); box.innerHTML = ""; box.tabIndex = open ? -1 : 0; if (open) return;
      const [i, ex] = btn.dataset.show.split("|"), c = await o.picture(+i, ex); if (btn.getAttribute("aria-expanded") !== "true") return; if (c) { c.style.cssText = "max-width:100%;height:auto;border:1px solid var(--line)"; box.replaceChildren(c); } else box.textContent = "The picture of this answer could not be opened."; });
    const on = (sel, key, clear) => el.querySelectorAll(sel).forEach(btn => btn.onclick = () => { if (btn.getAttribute("aria-pressed") === "true") return; const [i, ex] = btn.dataset[key].split("|"); return o.onSwitch(+i, ex, clear); });
    on("[data-out]", "out", false); on("[data-clear]", "clear", true);
  }
  // the rows of that table: every answer ever held or kept out
  const heldRows = (boxes, exams, answersOf) => boxes.flatMap((b, i) => exams.filter(ex => heldInfo((answersOf(i) || {})[ex])).map(ex => ({ i, b, ex, a: answersOf(i)[ex] })));
  // one answer switched. why(): GradeLoop's rules read again; an answer switched to Keep it out is kept out whatever they say
  function decideHeld(a, clear, by, why) {
    a.decisions = [...(a.decisions || []), { what: clear ? "cleared" : "kept_out", by: by || "", at: localISO() }];
    if (clear) { const r = String(a.kept_out_reason || "").replace(/^kept out by the instructor: /, ""); if (!a.held_reason && r) a.held_reason = r; delete a.kept_out; delete a.kept_out_reason; delete a.held; a.cleared = true; return; }
    delete a.cleared; if (why) why(); if (!a.held) { a.kept_out = true; a.kept_out_reason = "kept out by the instructor: " + (a.held_reason || ""); }
  }
  // ------------------------------------------------------------------ who grades (E105, E106): one plan, one reader and one writer
  // <assessment folder>\record\who_grades.json: who grades each question ("" is the instructor), what assistant graders see of the AI's
  // work, who chose and saved it and when, with every earlier plan in history. It is kept outside grading\, which Sort and match
  // makes again. Written by Bring in your exam's Who grades screen only; Grade, Where am I? and the record of use read it here.
  const viewSaid = v => { const t = VIEWS[v] || ""; return t.charAt(0).toLowerCase() + t.slice(1); };      // after a colon, in lower case
  const VIEWS = { both: "The typed reading and the suggested rubric items", reading: "The typed reading only", suggestions: "The suggested rubric items only", neither: "Neither: the handwriting only" };
  const viewFlags = v => ({ reading: v === "both" || v === "reading", suggestions: v === "both" || v === "suggestions" });
  const viewName = f => f.reading && f.suggestions ? "both" : f.reading ? "reading" : f.suggestions ? "suggestions" : "neither";
  const VIEW14 = { reading_and_suggestions: "both", reading: "reading", suggestions: "suggestions", neither: "neither" };
  // a time as people read it here, "2026-12-23T11:02:31-08:00" (the check-in's rule 13); one kept in UTC by 1.4 is put in this form
  const localISO = t => { const d = t ? new Date(t) : new Date(); if (isNaN(d) || (t && !/Z$/.test(t))) return String(t || ""); const o = -d.getTimezoneOffset(), p = n => String(Math.abs(n)).padStart(2, "0");
    return new Date(d.getTime() + o * 60000).toISOString().slice(0, 19) + (o < 0 ? "-" : "+") + p(Math.trunc(o / 60)) + ":" + p(o % 60); };
  const asObj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
  // The questions: the exam record's last version on the prepared route, else the print file's, else the grading folder's
  async function whoQuestions(ex) {
    let k = 0; while (await fileOf(ex, "record", "v" + (k + 1), "exam_record.json")) k++;
    const rec = k ? await jsonOf(ex, "record", "v" + k, "exam_record.json") : null;
    if (rec && Array.isArray(rec.units)) return rec.units.map(u => ({ q: qidOf(u.n), name: u.name, points: u.points }));
    const e = (await jsonOf(ex, "exam", "exam.json")) || (await jsonOf(ex, "grading", "exam", "exam.json"));
    return ((e && e.boxes) || []).map((b, i) => ({ q: qidOf(i), name: b.name || qidOf(i), points: b.points }));
  }
  // { applies: graded in GradeLoop; ai: the AI assists, so what assistant graders see is asked; questions; graders; view (null: not
  //   chosen); chosen_by, chosen_at; saved: a plan is on record for every question; saved_by, saved_at, history; carried: the view
  //   comes from 1.4 }. A 1.4 folder is read, never rewritten: who grades from grading\assign.json (no file: the instructor grades
  // every question), the view from grader_view.json, else from a signed check-in that had assistant graders and so showed the question.
  async function whoGrades(ex) {
    const ck = await jsonOf(ex, "checkin.json"), g = asObj(ck && ck.grading), s = asObj(ck && ck.services);
    const out = { applies: !ck || (!s.format_only && !!s.grade && g.grade_in === "gradeloop"), ai: !ck || (!!s.ai_grading && asObj(g.ai).service !== "none"),
      questions: await whoQuestions(ex), graders: {}, view: null, chosen_by: "", chosen_at: "", saved: false, saved_by: "", saved_at: "", history: [], carried: false };
    const j = await jsonOf(ex, "record", "who_grades.json");
    if (j && j.gradeloop_who_grades) {
      Object.assign(out, { graders: asObj(j.graders), view: VIEWS[j.assistant_graders_see] ? j.assistant_graders_see : null, chosen_by: j.chosen_by || "", chosen_at: j.chosen_at || "", saved_by: j.saved_by || "", saved_at: j.saved_at || "", history: Array.isArray(j.history) ? j.history : [] });
      out.saved = out.questions.length > 0 && out.questions.every(x => typeof out.graders[x.q] === "string"); return out;
    }
    const asg = await jsonOf(ex, "grading", "assign.json"), old = asObj(g.graders);
    if (!ck || g.graders || asg) for (const x of out.questions) out.graders[x.q] = String(asObj(asg)[x.q] || "");
    const gv = await jsonOf(ex, "grading", "exam", "grader_view.json"), sig = asObj(ck && ck.agreement);
    if (gv && gv.set_at) Object.assign(out, { view: viewName({ reading: gv.reading !== false, suggestions: gv.suggestions !== false }), chosen_by: gv.set_by || "", chosen_at: localISO(gv.set_at), carried: true });
    else if (out.ai && VIEW14[g.graders_see] && sig.signed_at && (old.count | 0) - (old.instructor_grades ? 1 : 0) > 0) Object.assign(out, { view: VIEW14[g.graders_see], chosen_by: sig.signed_by || "", chosen_at: sig.signed_at, carried: true });
    return out;
  }
  const assistants = who => [...new Set(Object.values((who && who.graders) || {}).filter(Boolean))];
  async function saveWhoGrades(ex, { graders, view, by }) {
    const was = await whoGrades(ex), at = localISO(), old = await jsonOf(ex, "record", "who_grades.json"), any = Object.values(graders).some(Boolean) && was.ai;
    const same = any && was.view === view && !!was.chosen_at;       // a choice left as it was keeps who made it and when
    const j = { gradeloop_who_grades: 1, graders, assistant_graders_see: any ? view : null, chosen_by: any ? (same ? was.chosen_by : by) : "", chosen_at: any ? (same ? was.chosen_at : at) : "", saved_by: by, saved_at: at,
      history: [...((old && Array.isArray(old.history) && old.history) || []), ...(old ? [{ graders: old.graders, assistant_graders_see: old.assistant_graders_see, chosen_by: old.chosen_by, chosen_at: old.chosen_at, saved_by: old.saved_by, saved_at: old.saved_at }] : [])] };
    await writeFile(await ex.getDirectoryHandle("record", { create: true }), "who_grades.json", JSON.stringify(j, null, 2) + "\n");
    return whoGrades(ex);
  }
  // The packages already made that a plan leaves out of date: other questions, or, while its grades are not in, another view
  function packagesAffected(made, was, graders, view) {
    const qs = (o, n) => Object.keys(o).filter(q => o[q] === n).sort().join(), F = v => JSON.stringify(viewFlags(v));
    return [...new Set((made || []).filter(m => !m.replaced_by && (qs(graders, m.grader) !== [...m.questions].sort().join()
      || (!m.handed_back && was.ai && view && F(view) !== JSON.stringify(viewFlags(m.grader_view ? viewName(m.grader_view) : "both"))))).map(m => m.grader))];
  }

  // Check for names' line in Where am I?, from the one count. namesNow: that count from the page itself while the check runs, ahead of the files
  let namesNow = null;
  function namesItem(C, required) {
    const all = required && C.done, clean = all && !C.held && !C.cleared;      // may hold names until every answer is checked and none was held back
    return { id: "names", step: "3", title: "Check for names", href: PAGES.names, done: !required || C.done, dtag: clean ? "checked: no names found" : "may hold names",
      detail: !required ? "switched off by the instructor: answers may go to the AI provider without it"
        : all && !clean ? [`${C.chk} checked`, ...(C.held ? [`${C.held} held back`] : []), ...(C.cleared ? [`${C.cleared} cleared by you`] : [])].join("; ") : `${C.chk} of ${count(C.tot, "answer")} checked on this computer${C.held ? `, ${C.held} held back` : ""}`,
      sub: required ? C.by.map(q => ({ name: q.name, done: q.chk === q.tot, detail: `${q.chk}/${q.tot} checked${q.held ? `, ${q.held} held back` : ""}` })) : null };
  }
  async function examStatus(ex) {
    const top = await names(ex), hasDir = n => has(top, n, "directory");
    const S = { name: ex.name, items: [] }, add = it => { S.items.push(it); return it; };
    // the check-in (an exam made with it): its path, from the services, and its line, done when the agreement is signed
    // and still matches the answers (on the check-in page, GLC says so from the answers; elsewhere, agreement.html is the
    // file that was signed)
    const ck = await jsonOf(ex, "checkin.json");
    if (ck) {
      const pv = ck.privacy || {}, ag = await textOf(ex, "agreement.html");
      S.path = stepPath(ck.services, pv.level === "maximum" || pv.names_check !== false, isOnline(ck), aiOff(ck)); S.noAi = aiOff(ck);
      try { S.title = GLCx().examName(GLCx().load(ck)); } catch (e) { S.title = ""; }   // the one exam name (addendum 17, D1)
      const G = typeof window !== "undefined" && window.GLC;
      let signed = false;
      if (ck.agreement && ck.agreement.sha256 && ag != null) signed = G ? await G.agreementCurrent(ck, G.sha256) : (await sha256Text(ag)) === ck.agreement.sha256;
      if (ck.services && ck.services.format_only) signed = true;     // Only format an exam: one page, no agreement to sign
      add({ id: "checkin", step: "", title: "Agreement signed", href: "GradeLoop_checkin.html#board", done: signed,
        detail: signed ? "your answers and your signature" : ck.agreement ? "your answers changed since you signed: sign again" : "your answers, then your signature" });
    }
    // 1 Typeset. The route decides the first line (P1): a prepared folder is brought in and certified on Bring in
    // your exam (record\v1 and the last run of the latest version in record\certifications.json, interface 4.3); the
    // Author route writes and checks the exam on Print.
    S.route = ck && ck.exam && ck.exam.source === "prepared_folder" ? "prepared_folder" : ck ? "author" : null;
    const src = await fileOf(ex, "source", "exam_pages.pdf");
    let printFile = null; const pd = await dirOf(ex, "print"); if (pd) for (const [n] of await names(pd)) if (/^print_.*\.pdf$/i.test(n)) printFile = n;
    // F2 (E51, E59): Go back to Proof is recorded in record\steps.json as back_to_proof. With no print_file step after it,
    // the print file on disk is the old one and Proof is next: every Continue names Proof. Root cause of F2: the print
    // line counted a print file on disk as done and never read the steps record, so Continue went on to Sort and match.
    const stepsRec = ((await jsonOf(ex, "record", "steps.json")) || {}).steps || [], stepIds = Array.isArray(stepsRec) ? stepsRec.map(x => x && x.step) : [];
    S.work = !!(ck && ck.exam && ck.exam.kind && ck.exam.kind !== "exam" && S.route === "prepared_folder");   // homework or a lab: published, not printed (E133)
    S.backToProof = stepIds.lastIndexOf("back_to_proof") > stepIds.lastIndexOf(S.work ? "published" : "print_file");
    if (S.work) { const pb = await jsonOf(ex, "exam", "publish.json"); printFile = Array.isArray(pb) && pb.length ? pb.at(-1).file : null; }
    if (S.backToProof) printFile = null;
    if (S.route === "prepared_folder") {
      let k = 0; while (await fileOf(ex, "record", "v" + (k + 1), "exam_record.json")) k++;
      const cf = k ? await jsonOf(ex, "record", "certifications.json") : null, run = cf && Array.isArray(cf.runs) ? cf.runs.filter(r => r.version === k).at(-1) : null, cert = !!(run && run.ok);
      const who = await whoGrades(ex);    // who grades is asked here, right after the approval; an exam already printed is past it (E106)
      add({ id: "intake", step: "1a", title: S.work ? "Assignment brought in and approved" : "Exam brought in and approved", href: PAGES.intake, done: (cert && (who.saved || !who.applies)) || !!printFile,
        detail: cert ? `version ${k} approved and checked` : k ? `version ${k}: GradeLoop's check of its own files has not passed` : S.work ? "Bring in your assignment: the folder, the answer units, one approval" : "Bring in your exam: the folder, the answer units, one approval" });
    } else add({ id: "author", step: "1a", title: "Exam written and checked", href: PAGES.print, done: !!src, detail: src ? "the exam pages are approved" : "Author: your exam, checked page by page" });
    if (S.work) add({ id: "print", step: "1b", title: "Publish", href: PAGES.print, done: !!printFile, detail: printFile ? printFile : "Not published yet" });
    else add({ id: "print", step: "1b", title: "Print file made", href: PAGES.print, done: !!printFile, detail: printFile ? printFile : "Print: one booklet per student" });
    // the solutions stage, before Exam day (E10); put off, it is not where you are until Sort and match is done (E3)
    const SL = await solutionsState(ex), scanned = !!(await jsonOf(ex, "output", "record.json"));
    if ((SL.printed || printFile) && gradedHere(ck)) {   // an exam graded in GradeLoop, made through the check-in
      const off = !!SL.deferred && !SL.approved;
      // put off: never where you are (S6: only the AI's suggested scores and grading wait for it, and Grade's own line,
      // Rubrics and final answers approved, comes before them); once scanned in it is drawn at Grade (E16)
      add({ id: "solutions", step: "1c", href: PAGES.grade, done: SL.approved, optional: off, atGrade: scanned,
        title: GLSx().taskName("solutions"),
        detail: SL.approved ? (SL.questions.length === 1 ? "approved for the 1 question" : `approved for all ${count(SL.questions.length, "question")}`)
          : off ? `put off by ${esc(SL.deferred.by)} on ${String(SL.deferred.at || "").slice(0, 10)}; needed before the AI's suggested scores and grading${scanned ? " (the exam is scanned in)" : ""}`
          : SL.questions.length ? `for the whole exam, before the exam is given; not yet approved: ${SL.missing.map(esc).join(", ")}` : "for the whole exam, before the exam is given" });
    }
    // between the steps: the instructor's own part
    const cl = await dirOf(ex, "classlist"), sc = await dirOf(ex, "scans");
    const clNames = cl ? (await names(cl)).map(([n]) => n) : [], hasList = clNames.some(n => n.toLowerCase() === "classlist.csv"), hasExport = !hasList && clNames.some(n => /\.csv$/i.test(n));
    const nCsv = hasList ? 1 : 0, nPdf = sc ? (await names(sc)).filter(([n]) => /\.pdf$/i.test(n)).length : 0;
    if (S.work) add({ id: "inputs", step: "", you: true, href: PAGES.subs, done: nCsv > 0, title: "You: the class list", detail: "choose the latest gradebook export from Canvas on Take in student files" });
    else add({ id: "inputs", step: "", you: true, href: PAGES.scan, done: nCsv > 0 && nPdf > 0,
      title: nCsv && !nPdf ? "You: scan the booklets" : !nCsv && nPdf ? "You: the class list" : "You: print, give the exam, scan the booklets",
      detail: nCsv && nPdf ? `class list and ${nPdf} scan file${nPdf === 1 ? "" : "s"} in the assessment folder`
        : !nCsv && nPdf ? (hasExport ? "make classlist.csv from your learning system's export: Sort and match does it, with one button" : "put the class list, or your learning system's gradebook export, in <code>classlist</code>")
        : nCsv ? "put the scanner's PDFs in <code>scans</code>"
        : "put the class list (or your learning system's export) in <code>classlist</code>, and the scanner's PDFs in <code>scans</code>" });   // a part of its own, not a continuation of the title (addendum 17, L4)

    // 2 Sort and match
    const rec = await jsonOf(ex, "output", "record.json"), mt = await textOf(ex, "identity", "matches.csv");
    let nMatched = 0, nReview = 0, nBook = 0;
    if (mt) for (const r of csvRows(mt).slice(1)) { nBook++; if (r[3] === "matched") nMatched++; else if (/NEEDS INSTRUCTOR REVIEW/.test(r[3] || "")) nReview++; }
    // the grading folder Sort and match makes holds exam\exam.json; grading\rubric alone is the solutions and rubrics made
    // before the exam (E10), not a grading folder. Root cause: the folder's name alone was read, so an exam with its rubrics
    // approved first had Sort and match done, and graded in GradeLoop, before the instructor chose either (W24)
    const gl = hasDir("grading") && !!(await fileOf(ex, "grading", "exam", "exam.json")), gs = hasDir("gradescope");
    if (S.work) {   // the assignment intake's own record, in identity: how many are in, and how many wait for a decision
      const sb = await jsonOf(ex, "identity", "submissions.json"), fs = sb && Array.isArray(sb.files) ? sb.files : [], n = fs.filter(f => f.outcome === "taken_in" || f.outcome === "let_in").length, held = fs.filter(f => f.outcome === "held").length;
      add({ id: "scan", step: "2", title: SUBS_NAME, href: PAGES.subs, done: gl && n > 0, detail: n || held ? `${n} taken in, ${held} held` : SUBS_LINE });
      if (held) add({ id: "held", step: "2b", task: true, title: SUBS_NAME, href: PAGES.subs, done: false, detail: `${held} held for you` });
    } else add({ id: "scan", step: "2", title: "Sort and match", href: PAGES.scan, done: !!rec && (gl || gs),
      detail: !rec ? "every page back in its booklet, each booklet matched to its student" : !(gl || gs) ? "at the end of Sort and match, choose: in GradeLoop, or the files for Gradescope" : `${count(nMatched + nReview, "exam")}; grading ${gl ? "in GradeLoop" : "in Gradescope"}` });
    if (nReview || (rec && rec.decisions && Object.values(rec.decisions).includes("keep")))
      // a task, not a step (addendum 7, E5): Continue goes on to the next step; the exam to name stays a red line of its own
      add({ id: "match", step: "2b", task: true, title: "Name kept exams", href: PAGES.match, done: !nReview, detail: nReview ? `${nReview} exam${nReview === 1 ? "" : "s"} still to name` : "every kept exam is named" });
    if (gs && !gl) {
      add({ id: "gs", step: "", you: true, title: "You: grade in Gradescope", href: PAGES.scan, done: false, info: true, detail: "upload the files in <code>gradescope</code>; GradeLoop's Check for names, AI assistance, Grade and Return are for grading in GradeLoop" });
      return finish(S);
    }
    // 3 and 4: per question
    const g = await dirOf(ex, "grading"), exam = g ? await jsonOf(g, "exam", "exam.json") : null, boxes = exam && exam.boxes ? exam.boxes : [];
    let exams = [];
    if (g) { const b = await dirOf(g, exam && exam.crops ? exam.crops : "bodies"); if (b) exams = (await names(b)).filter(([n, k]) => exam && exam.crops ? k === "directory" : /\.pdf$/i.test(n)).map(([n]) => n.replace(/\.pdf$/i, "")); }
    const plan = await whoGrades(ex), asg = plan.graders, made = (await jsonOf(ex, "handoff", "packages.json")) || [];
    const own = (g && (await jsonOf(g, "exam", "pages.json")) || {}).booklets || {};
    let lastResult = 0; const Qs = [], answers = [], heldAll = [];   // heldAll: every answer ever held or kept out (heldInfo)
    // G1, G13: Check for names covers neither a unit graded by people only nor a box confirmed blank
    const bj = g ? await jsonOf(g, "ai", "blank.json") : null, blank = blankOf(bj);
    for (let i = 0; i < boxes.length; i++) {
      const q = qidOf(i), rub = await jsonOf(g, "rubric", q + ".json"), clash = chatClash(rub), ok = rubricReady(rub);
      const ai = await jsonOf(g, "ai", q + ".json"), A = (ai && ai.answers) || {};
      heldAll.push(...exams.map(e => heldInfo(A[e])).filter(Boolean));
      answers.push(A);
      // F11 (23:00): the AI assistance step's counts are of the answers it may send: not people only, not blank, not kept out, not held.
      // Root cause of F11: they were counted against every exam, so a question with any blank, held or people-only answer
      // could never be read in full, AI assistance was never done, and every Continue named it again after a full reading.
      const send = boxes[i].people_only ? [] : exams.filter(e => !keptOut(A[e]) && !keptPhoto(boxes[i], e, own) && !blank.has(`${e}/${boxes[i].name}`)), nSend = send.length,
        nRead = typedBox(boxes[i]) ? nSend : send.filter(e => A[e] && typeof A[e].reading === "string").length,      // a typed answer is not read (E47 (4))
         nSugg = send.filter(e => A[e] && Array.isArray(A[e].met)).length;
      const rf = await fileOf(g, "results", q + ".csv"); let nGraded = 0;
      if (rf) { lastResult = Math.max(lastResult, rf.lastModified); const last = {};
        for (const r of csvRows(await rf.text()).slice(1)) if (r[0]) last[r[0]] = (r[7] || "").split(" ").filter(Boolean);
        const ids = new Set(rub && rub.items ? [...rub.items.map(it => it.id), "zero"] : []);      // zero: Grade's "Zero"
        nGraded = exams.filter(e => last[e] && last[e].some(id => ids.has(id))).length; }
      const who = asg[q] || "", pk = who ? made.filter(m => m.grader === who && m.questions.includes(q) && !m.replaced_by).pop() : null;
      const hasAns = !!(rub && String(rub.answer || "").trim()), hasItems = !!(rub && rub.items && rub.items.some(it => it.id !== "none" && String(it.text || "").trim()));
      const state = clash ? "draft the items again, in a different chat assistant" : !rub || !hasAns ? "no final answer yet" : rub.solved && !rub.solved.checked_by ? `final answer from ${rub.solved.chat || "a chat assistant"}: not yet checked` : !hasItems ? "final answer in; items to write or draft" : "items in: check and approve";
      Qs.push({ q, name: boxes[i].name || q, typed: typedBox(boxes[i]), ok, draft: !!rub && !ok, approvedNoAns: !!(rub && rub.status === "approved" && !ok && !clash), state, nSend, nRead, nSugg, nGraded, who, pk });
    }
    const N = exams.length, Qn = Qs.length;
    // 3 Check for names: on unless the instructor switched it off (grading\ai\name_check.json)
    const nc = await jsonOf(g, "ai", "name_check.json"), required = checkLocked(exam) || !(nc && nc.required === false);
    const nC = namesNow || namesCount(boxes, exams, i => answers[i], blank), unread = !!uncheckedLine(ck, exam, nc, nC.done);
    if (!aiOff(ck)) add(namesItem(nC, required));
    // the kinds the check-in turned on (C9): with categorizing and suggesting off, a full reading is the whole step
    const use = ck && ck.grading && ck.grading.ai_use, kOn = k => !use || !use.scope || (use.scope !== "none" && use[k] && use[k].on !== false);
    const readOn = kOn("reading"), suggOn = kOn("categorizing") || kOn("suggesting");
    // the ruling of 00:15 (G12: Suggest optional within the reader): the step is done once every sendable answer is
    // read; Suggest stays offered in the reader's table. With reading off, once every sendable answer is suggested.
    // A typed answer needs no reading (E47 (4)): the step is there for its suggestions, so it is done once they are made.
    const qDone = x => x.typed ? !suggOn || x.nSugg === x.nSend : readOn ? x.nRead === x.nSend : (!suggOn || x.nSugg === x.nSend);
    const allRead = Qn && Qs.every(qDone);
    add({ id: "reader", step: "4", title: "AI assistance", optional: !(S.path && S.path.includes("reader")) || (N * Qn > 0 && Qs.every(x => x.nGraded === N)), href: PAGES.reader, done: !!allRead, begun: Qs.some(x => x.nSugg || (!x.typed && x.nRead)),
      detail: !Qn ? "reads every answer, then suggests rubric items" : Qs.every(x => x.typed) ? `${Qs.filter(x => x.nSugg === x.nSend).length} of ${count(Qn, "question")} suggested`
        : `${Qs.filter(x => !x.typed && x.nRead === x.nSend).length} of ${count(Qs.filter(x => !x.typed).length, "question")} read, ${Qs.filter(x => x.nSugg === x.nSend).length} suggested`,
      sub: Qs.map(x => ({ name: x.name, done: qDone(x), detail: `${x.typed ? "" : `${x.nRead}/${x.nSend} read, `}${x.nSugg}/${x.nSend} suggested${!x.ok && !x.nSugg ? " (suggesting needs the rubric)" : ""}` })) });
    const noRub = Qs.filter(x => !x.ok);
    add({ id: "rubric", step: "5a", title: "Rubrics and final answers approved", href: PAGES.grade, done: Qn > 0 && !noRub.length,
      detail: !Qn ? "one for each question" : noRub.length ? `${Qn - noRub.length} of ${Qn} approved; still to do: ${noRub.map(x => esc(x.name)).join(", ")}` : Qn === 1 ? "approved" : `all ${Qn} approved`,
      sub: Qs.map(x => ({ name: x.name, done: x.ok, detail: x.ok ? "approved ✓" : x.approvedNoAns ? "approved, but no final answer" : x.state })) });
    // one approval, one line (N4): before the scans, the line at the solutions step; at Grade, the one with each question
    { const so = S.items.find(x => x.id === "solutions"), ru = S.items.find(x => x.id === "rubric"); if (so) { (so.atGrade ? so : ru).same = true; ru.title = so.title; } }
    const total = N * Qn, graded = Qs.reduce((s, x) => s + x.nGraded, 0);
    const graders = [...new Set(Qs.filter(x => x.who).map(x => x.who))];
    const out = graders.map(w => { const m = made.filter(m => m.grader === w && !m.replaced_by).pop(); return !m ? `${esc(w)}'s package to make` : !m.handed_back ? `${esc(w)}'s grades to bring in` : ""; }).filter(Boolean);
    add({ id: "grade", step: "5b", title: "Grading", href: PAGES.grade, done: total > 0 && graded === total,
      detail: !total ? "you, or assistant graders by package" : `${graded} of ${count(total, "answer")} graded${out.length ? "; " + out.join("; ") : ""}`,
      sub: Qs.map(x => ({ name: x.name, done: x.nGraded === N, n: x.nGraded, of: N,
        detail: `${x.nGraded}/${N} graded` + (x.who ? `, by ${esc(x.who)}${!x.pk ? " (package not made)" : x.pk.handed_back ? "" : " (package out, not back)"}` : ", by you") + (!x.ok ? "; rubric first" : "") })) });
    // 6 Return
    const rc = await fileOf(ex, "return", "grades.csv"), stale = rc && lastResult > rc.lastModified;
    add({ id: "return", step: "6", title: "Return", href: PAGES.ret, done: !!rc && !stale && total > 0 && graded === total,
      detail: rc ? (stale ? "grades changed since the returns were made: make them again" : graded < total ? "made, with some answers not graded yet" : "graded PDFs and grades.csv made") : "one graded PDF per student, and grades.csv for your learning system" });
    // the instructor's own last part: the grades imported into the learning system and the graded exams given out, ticked Done on
    // the Return page (return\sent_to_lms.json). Made returns again after that tick: the line is red again.
    const sent = await jsonOf(ex, "return", "sent_to_lms.json"), sentOk = !!(sent && rc && Date.parse(sent.at) >= rc.lastModified - 2000);
    add({ id: "sent", step: "", you: true, title: S.work ? "You: grades and graded assignments to your students" : "You: grades and graded exams to your students", href: PAGES.ret, done: sentOk,
      detail: sentOk ? `done ${new Date(sent.at).toLocaleDateString()}${sent.by ? ", by " + esc(sent.by) : ""}${sent.lms ? " (" + esc(sent.lms) + ")" : ""}`
        : sent && rc ? "the returns were made again after you ticked Done: send the new grades, then tick Done again (Return page)"
        : "make the file for your learning system and import it there, give each student their PDF, then tick Done (Return page)" });
    // W30: every line that opens Grade or AI assistance carries the page's own tag, so it follows what those pages show
    if (heldAll.some(h => h.state !== "cleared") || unread) for (const it of S.items) if ((it.href === PAGES.grade && it.id !== "solutions" && it.id !== "rubric") || it.href === PAGES.reader) it.dtag = "may hold names";
    return finish(S);
  }
  async function sha256Text(t) {
    const b = new TextEncoder().encode(t);
    if (typeof crypto !== "undefined" && crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map(x => x.toString(16).padStart(2, "0")).join("");
    return require("crypto").createHash("sha256").update(Buffer.from(b)).digest("hex");
  }
  function finish(S) {
    const nx = S.items.find(it => !it.done && !it.optional && !it.info && !it.task);
    for (const it of S.items) it.state = it.done ? "done" : it === nx ? "next" : it.task ? "task" : it.info ? "info" : it.optional ? "opt" : "later";
    S.next = nx || null; return S;
  }
  // The stages Where am I? lists, in the loop's order (E58, E10, E16): the steps of the exam's path, with Solutions and
  // rubrics as a stage of its own between Typeset and Exam day when the exam is graded in GradeLoop. Root cause
  // of E58 in 1.3: the panel grouped its lines under STEPS only, which has no solutions stage, so the solutions line sat
  // under Typeset. An exam made before the check-in (no path) lists every stage.
  function panelStages(S) {
    const path = S && S.path ? S.path : STEPS.map(x => x.id), out = [];
    for (const id of path) { out.push(id); if (id === "author" && (!S || !S.path || path.includes("grade"))) out.push("solutions"); }
    return out;
  }
  function stageName(id, S) {
    if (id === "solutions") return GLSx().taskName("solutions");
    return stepOf(S, id).name;
  }
  // the stage a line is drawn under: as itemStep, except that the solutions line has a stage of its own until the exam
  // is scanned in (then Grade, E16)
  const panelStage = (it, path) => it.id === "solutions" ? (it.atGrade ? "grade" : "solutions") : itemStep(it, path);
  // the stage the exam is at, for data-gl-here: the board's answer (hereStep), or the solutions stage when its line is
  // the first still to do and the exam is not yet scanned in
  function hereStage(S) {
    const at = hereStep(S, S.path || null), f = firstOpen(S, S.path || null);
    return f && f.id === "solutions" && !f.atGrade ? "solutions" : at;
  }
  function renderStatus(S, here, full) {
    const icon = { done: "✓", next: "●", later: "○", opt: "○", info: "●", task: "●" };
    // every stage, in order, each line under its stage's name (coordinator's ruling 2, 16 December, 12:55; E58)
    const path = S.path || null, stages = panelStages(S), at = (here && hereStep(S, path) !== "done" && PAGE_STEP[here]) || hereStage(S);   // on a step page, that page's stage (ruling of 24 December, 19:05)
    const line = it => {
      const open = it.sub && (full ? it.state === "next" || (here && it.href === here) : it.href === here);
      const sub = open ? `<ul class="glw-sub">${it.sub.map(s => `<li class="${s.done ? "done" : "later"}"><span class="glw-i">${s.done ? "✓" : "○"}</span><b>${esc(s.name)}</b> ${s.detail}</li>`).join("")}</ul>` : "";
      return `<li class="glw-${it.state}${it.href === here ? " glw-here" : ""}"><span class="glw-i">${icon[it.state]}</span><div>
        <a href="${it.href}">${esc(it.title)}</a>${it.optional ? ' <span class="glw-tag">optional</span>' : ""}${it.state === "next" ? ' <span class="glw-tag glw-tag-next">next</span>' : it.state === "task" ? ' <span class="glw-tag glw-tag-next">to do</span>' : ""}${it.href === here && !full ? ' <span class="glw-tag">this page</span>' : ""}${(it.dtag || DATA_TAG[it.href]) ? ` <span class="glw-tag glw-tag-data glw-tag-${/may hold|with names/.test(it.dtag || DATA_TAG[it.href]) ? "names" : "nonames"}">${it.dtag || DATA_TAG[it.href]}</span>` : ""}
        <div class="glw-d">${it.detail}</div>${sub}</div></li>`; };
    const has = st => S.items.some(it => panelStage(it, path) === st);     // on an assignment the solutions stage's heading stands only over its line
    return `<ol class="glw-list">${stages.filter(st => !(S.work && st === "solutions") || has(st)).map(st => `<li class="glw-steph" data-gl-stage="${st}"${st === at ? ' data-gl-here="true"' : ""}>${esc(stageName(st, S))}</li>`
      + S.items.filter(it => !it.same && panelStage(it, path) === st).map(line).join("")).join("")}</ol>`;
  }
  // the button and the panel beside the page
  let whereOff = false, whereTimer = null, whereH = null;
  // The check-in shows Where am I? on every page (finding 10), for the exam it has open, and for none before one is open
  const onCheckin = () => BROWSER && (location.pathname.split("/").pop() || "") === "GradeLoop_checkin.html";
  const here = () => { const f = location.pathname.split("/").pop() || "index.html"; return Object.values(PAGES).includes(f) ? f : null; };
  async function whereFolder() {
    const h = onCheckin() ? whereH : await DB.get("exam-folder"); if (!h) return null;
    try { if ((await h.queryPermission({ mode: "read" })) !== "granted") return { h, closed: true }; } catch (e) {}
    return { h };
  }
  // Docked on the right of every page with an exam open (E94, E145): the small loop, the next step's button and the two
  // links stay in view at its top; the list, with live progress, below. From 1280 px wide it is open and the page makes room
  // for it; narrower, it starts as a tab at the edge and, opened, lies over the page. × folds it; the choice is kept, once for
  // all exams (gl-where, in the browser: open or folded). It holds no student data, and the list is read again every time.
  // the folder of the exam this page has open, or null: none on the first page, on Help and on an assistant grader's package
  const openFolder = async () => { if (whereOff || !(onCheckin() || here()) || here() === "index.html") return null; const w = await whereFolder(); return w && !w.closed ? w.h : null; };
  const DOCK = BROWSER && window.matchMedia ? window.matchMedia("(min-width: 1280px)") : { matches: false };
  let whereOpen = null, whereGo = null;      // whereOpen: pressed open or folded on this page, on a narrow window
  const wherePref = () => { try { return localStorage.getItem("gl-where") === "folded" ? "folded" : "open"; } catch (e) { return "open"; } };
  function whereSet(open) { if (DOCK.matches) { try { localStorage.setItem("gl-where", open ? "open" : "folded"); } catch (e) { /* not kept */ } whereOpen = null; } else whereOpen = open; }
  function whereShow(shown) {      // shown: an exam is open
    const btn = document.getElementById("glwBtn"), pan = document.getElementById("glwPanel"), open = shown && (DOCK.matches ? wherePref() === "open" : !!whereOpen);
    pan.classList.toggle("open", open); pan.inert = !open; btn.classList.toggle("hide", !shown || open); btn.setAttribute("aria-expanded", open ? "true" : "false");
    document.documentElement.classList.toggle("glw-dock", open && DOCK.matches); return open;
  }
  async function whereRefresh() {
    const btn = document.getElementById("glwBtn"), pan = document.getElementById("glwPanel");
    if (!btn || document.readyState === "loading") return;     // the page's other scripts come after this one, and the list needs them
    projDraw();
    const f = whereOff ? null : await whereFolder();
    const open = whereShow(!!f && here() !== PAGES.grade); if (!f) { whereGo = null; return; }      // never on Grade: its right side is the grading status (E181); the steps at the top stay
    const body = pan.querySelector(".glw-body"), put = (el, html) => { if (el.dataset.drawn !== html) { el.dataset.drawn = html; el.innerHTML = html; } };   // drawn again only when it changed: a link in use keeps the focus
    if (f.closed) { btn.classList.remove("glw-dot"); whereGo = null; put(pan.querySelector(".glw-loop"), ""); whereButton();
      if (open) put(body, `<p>The assessment folder <b>${esc(f.h.name)}</b> is not open yet in this browser session. Open it on this page (its <b>Open ${esc(f.h.name)}</b> button), and the list appears here.</p>`);
      return; }
    let S; try { S = await examStatus(f.h); } catch (e) { return; }
    whereDraw(S, open);
  }
  let whereS = null;      // the last list read, drawn again when the page's own count moves on
  // the page's count of Check for names, while the check runs (null: read it from the files again)
  function namesLive(C) { namesNow = C; if (!C || !whereS) return; const it = whereS.items.find(x => x.id === "names"); if (!it) return; Object.assign(it, namesItem(C, true)); finish(whereS); whereDraw(whereS, document.getElementById("glwPanel").classList.contains("open")); }
  function whereDraw(S, open) {
    const btn = document.getElementById("glwBtn"), pan = document.getElementById("glwPanel"), body = pan.querySelector(".glw-body"), put = (el, html) => { if (el.dataset.drawn !== html) { el.dataset.drawn = html; el.innerHTML = html; } };
    whereS = S; if (S.work) sayWork(true);
    if (S.work) { const b = document.querySelector(".gldata-s"); if (b && b.textContent === "the exam only") b.textContent = "the assignment only"; }
    { const a = pan.querySelector('.glw-links a[href$="#board"]'), t = S.work ? "This assignment's board" : "This exam's board"; if (a.textContent !== t) a.textContent = t;
      for (const b of document.querySelectorAll('.glsteps a[href$="#board"]')) if (b.title !== t) b.title = t; }     // the Your board button's tooltip
    stepBar(S);     // the board's steps at the top, this exam's lit (addendum 2, A19)
    btn.classList.toggle("glw-dot", !!S.next); whereGo = targetOf(S); whereButton();
    if (open) {
      pan.querySelector(".glw-head b").textContent = S.name;
      put(pan.querySelector(".glw-loop"), loopSVG({ mode: "mini", S, page: PAGE_STEP[here()] || hereStep(S, S.path || null) }));
      put(body, hereLine(S, here()) + renderStatus(S, here(), false) + `<p class="glw-foot"><a href="help.html" target="_blank" rel="noopener">Help</a></p>`);
    }
  }
  // The panel's button, and the one red button a screen has (E145, 2). The page's own red button first: the panel names it
  // and, pressed, brings it into view, so it reads "Go to: " and is there only while the page's button is out of view: a panel
  // button with the action's own name, beside that button, looked like the action and did nothing (30 December). Only when the page has none and the next step is on another page is the panel's red.
  const inView = el => !!el && !!el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
  const pageRed = sel => [...document.querySelectorAll(sel)].find(e => !e.closest("#glwPanel") && inView(e) && !e.disabled) || null;
  const sayOf = f => { const at = f.closest("label") || f, s = [at, f].map(e => e.nextElementSibling).find(e => e && e.matches(".needline, .whyline") && inView(e)); return s ? s.textContent.trim() : ""; };   // the page's own line beside a red field
  // all of it on the screen, and not under the header, the footer or this panel
  const wholly = el => { const r = el.getBoundingClientRect(), at = y => { const e = document.elementFromPoint(r.left + r.width / 2, y); return !!e && el.contains(e); }; return r.top >= 0 && r.bottom <= innerHeight && at(r.top + 3) && at(r.bottom - 3); };
  function whereButton() {
    const el = document.getElementById("glwGo"); if (!el) return;
    const red = pageRed("button.need"), field = red ? null : pageRed("input.need, select.need, textarea.need, label.need"), n = whereGo, there = here();
    const away = !red && (!onCheckin() || inView(document.getElementById("bContinue"))) && n && n.id !== "done" && n.href.split("#")[0] !== there && !document.body.hasAttribute("data-gl-busy");
    const text = red ? red.textContent.trim().replace(/^(?!Continue: )/, "Go to: ") : away ? "Continue: " + n.name : field ? sayOf(field) || (n && n.id !== "done" ? n.name : "") : "";
    el.classList.toggle("hide", !text); if (text && el.textContent !== text) el.textContent = text; el.classList.toggle("glw-there", !!red && wholly(red));      // hidden, it keeps its last words: a button is never without a name
    el.classList.toggle("quiet", !away); el.classList.toggle("need", !!away); el.dataset.does = away ? "continue" : red ? "red" : field ? "field" : "";
  }
  function whereGoNow() {
    const el = document.getElementById("glwGo"); if (el.dataset.does === "continue") { if (whereGo) location.href = whereGo.href; return; }
    const t = pageRed("button.need") || pageRed("input.need, select.need, textarea.need, label.need"); if (!t) return whereButton();
    if (!DOCK.matches) { whereSet(false); whereShow(true); }      // over the page: out of the way first
    t.scrollIntoView({ block: "center" }); t.focus({ preventScroll: true });
  }
  // "You are here", the same answer as the board's (hereStep), with the line still to do in that step
  // The tasks still open (an exam to name, addendum 7, E5): each its own red line, with the page that does it
  const tasksOf = S => ((S && S.items) || []).filter(it => it.task && !it.done);
  const taskLine = it => `${esc(it.title)}: ${it.detail}. <a href="${it.href}">Open the ${it.id === "match" ? "Match" : esc(it.title)} page</a>`;
  // page: a step page. The loop at its top marks that page's step "You are here", so the panel beside it says the same
  // step, and then the next one (finding 22 of 23 December); on the check-in, and for the board, the exam's own step.
  function hereLine(S, page = null) {
    const at = hereStep(S, S.path || null), mine = page && PAGE_STEP[page];
    if (mine && at !== "done" && mine !== at) return `<p class="glw-nextline">You are here: <a href="${page}">${esc(stageName(mine, S))}</a> <span class="glw-on">(next: ${esc(targetOf(S).name)})</span></p>`;
    if (at === "done") return `<p class="glw-nextline glw-alldone">${S.work ? FINISHED_WORK : FINISHED}</p>`;
    const it = S.items.find(x => !x.done && itemStep(x, S.path || null) === at), nm = stageName(at, S), pg = stepTarget(S, at).page;
    return `<p class="glw-nextline">You are here: <a href="${pg}">${esc(nm)}</a>${it && it.title !== nm ? ` <span class="glw-on">(next: ${esc(it.id === "print" && targetOf(S).name === "Proof" ? "Proof" : it.title)})</span>` : ""}</p>`;      // the name the button has
  }
  function whereInit() {
    if ((!here() && !onCheckin()) || document.getElementById("glwBtn")) return;
    const btn = document.createElement("button"); btn.id = "glwBtn"; btn.className = "hide"; btn.type = "button"; btn.textContent = "Where am I?"; btn.setAttribute("aria-controls", "glwPanel");
    const pan = document.createElement("aside"); pan.id = "glwPanel"; pan.setAttribute("aria-label", "Where am I: this exam's steps");
    pan.innerHTML = `<div class="glw-top"><div class="glw-head"><span>Where am I? <b></b></span><button type="button" class="glw-x" aria-label="Close">×</button></div><p class="glw-links"><a href="GradeLoop_checkin.html#exams">Assessments in GradeLoop</a> <a href="GradeLoop_checkin.html#board">This exam's board</a></p><div class="glw-loop loop"></div><p class="glw-act"><button type="button" id="glwGo" class="hide">Continue</button></p></div><div class="glw-body">Reading the assessment folder…</div>`;
    document.body.append(pan, btn);
    const set = open => { whereSet(open); whereRefresh().then(() => { const t = open ? pan.querySelector(".glw-x") : btn; if (inView(t)) t.focus({ preventScroll: true }); }); };
    btn.onclick = () => set(true); pan.querySelector(".glw-x").onclick = () => set(false); pan.querySelector("#glwGo").onclick = whereGoNow;
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !DOCK.matches && pan.classList.contains("open")) set(false); });
    if (DOCK.addEventListener) DOCK.addEventListener("change", () => { whereOpen = null; whereRefresh(); });
    // the button follows the page's own red button as the page changes, once a frame at most
    let due = false; const soon = () => { if (due) return; due = true; requestAnimationFrame(() => { due = false; whereButton(); }); };
    for (const t of ["scroll", "resize"]) window.addEventListener(t, soon, { passive: true });
    new MutationObserver(ms => { if (ms.some(m => !pan.contains(m.target))) soon(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "disabled", "data-gl-busy"] });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => whereRefresh()); else whereRefresh();
    // on the check-in the two links lead to the page already open: it is opened again at that place
    pan.querySelector(".glw-links").onclick = e => { const a = e.target.closest("a"); if (a && onCheckin()) { e.preventDefault(); history.replaceState(null, "", a.hash); location.reload(); } };
    whereTimer = setInterval(() => { if (document.visibilityState === "visible") whereRefresh(); }, 6000);
  }
  // ---- the project name: the instructor's own name for this exam, on every page and in the files GradeLoop writes.
  // Kept in the assessment folder (project.json), so it travels with the folder; until it is set, a name is suggested from the
  // exam (course, title, term). An assistant grader package carries it in package.json. It must never hold student information.
  let projH = null, projKind = null, projEditing = false;
  const projBase = BROWSER ? document.title : "", titleOf = t => workSeen ? workText(t) : t;
  // Would writing this layout to exam\exam.json take away the one that student work already sits in? True when the folder holds
  // another layout (a file with none, or one that cannot be read, counts as another) and work is in: submissions, matches, Sort and match's record, answers sorted into output, or a PDF in scans (01:45).
  // The one rule for Publish and for a zip chosen again on Bring in (rulings of 27 December 2026, 01:25)
  const LAYOUT_IN_USE = "Students have already handed in work for this version, so the layout cannot change now.";
  async function layoutInUse(root, layout) {
    if (!(await fileOf(root, "exam", "exam.json"))) return false;
    const was = await jsonOf(root, "exam", "exam.json"); if (was && was.layout && was.layout === layout) return false;
    for (const f of [["identity", "submissions.json"], ["identity", "matches.csv"], ["output", "record.json"]]) if (await fileOf(root, ...f)) return true;
    const pdfIn = async d => { for await (const [n, h] of d.entries()) if (h.kind === "directory" ? await pdfIn(h) : /\.pdf$/i.test(n)) return true; return false; };
    for (const n of ["scans", "output"]) { const d = await dirOf(root, n); if (d && await pdfIn(d)) return true; }
    return false;
  }
  async function project(h) {
    if (!h) return { name: "", set: false };
    const p = await jsonOf(h, "project.json"); if (p && String(p.name || "").trim()) return { name: String(p.name).trim(), set: true };
    const pk = await jsonOf(h, "package.json"); if (pk && pk.project) return { name: pk.project, set: true, pkg: true };
    const e = (await jsonOf(h, "exam", "exam.json")) || (await jsonOf(h, "exam.json"));
    if (e) { const t = e.title || e.code, own = window.GLC && e.title && window.GLC.titleWithoutCourse(e.course, e.title) !== String(e.title).trim();      // the course once (E170)
      return { name: [own ? "" : e.course, t].filter(Boolean).join(" ") + (e.term ? ", " + e.term : ""), set: false }; }
    return { name: h.name, set: false };
  }
  async function setProject(h, name) {
    const w = await (await h.getFileHandle("project.json", { create: true })).createWritable();
    await w.write(JSON.stringify({ gradeloop_project: 1, name, changed_at: new Date().toISOString(), note: "GradeLoop shows this name on every page. Never put student information in it." }, null, 1)); await w.close();
  }
  // No Project bar on the door or on any check-in page (design 2a, section 2; finding 3): the check-in names its exam itself
  const NO_PROJECT = ["index.html", "GradeLoop_checkin.html"];
  function projEl() {
    const box = document.querySelector("[data-gl-project]:not(.hide)"); if (!box && NO_PROJECT.includes(location.pathname.split("/").pop() || "index.html")) return null;
    let el = document.getElementById("glwProj"); if (el) return el;
    el = document.createElement("div"); el.id = "glwProj"; el.className = "hide";
    const steps = document.querySelector(".glsteps");
    if (box) box.append(el); else if (steps) steps.insertBefore(el, steps.firstChild); else return null;
    return el;
  }
  async function projDraw() {
    const el = projEl(); if (!el || projEditing) return;
    let h = projH, k = projKind;
    if (!h) { const f = await whereFolder(); if (f && !f.closed) { h = f.h; k = "exam"; } }
    if (!h) { el.classList.add("hide"); document.title = titleOf(projBase); return; }
    // after a check-in the exam is named by it: its title and term, nothing to keep or change here (addendum 2, A9)
    const ck = k === "exam" ? await checkin(h) : null;
    if (ck) { let n = h.name; try { n = GLCx().examName(GLCx().load(ck)) || h.name; } catch (e) { /* unreadable: the folder's name */ }
      if (projEditing) return; el.classList.remove("hide"); el.innerHTML = `<b>${esc(n)}</b>`; document.title = titleOf(n + " | " + projBase); return; }
    let P; try { P = await project(h); } catch (e) { return; }
    if (projEditing) return;
    const canEdit = !!el.closest("[data-gl-project]") && (k === "exam" || k === "empty");      // kept or changed on the board only (W12); a step page shows the name
    el.classList.remove("hide"); document.title = titleOf(P.name ? P.name + " | " + projBase : projBase);
    el.innerHTML = !canEdit ? `<b>${esc(P.name)}</b>` : `<em class="glw-pl">Name on the returns:</em> <b>${esc(P.name)}</b>${P.set ? "" : ' <em class="glw-sug">suggested</em>'}` +
      (canEdit ? (P.set ? "" : ' <button type="button" class="glw-pkeep">Keep</button>') + ' <button type="button" class="glw-pedit">Change</button>' : "");
    const keep = el.querySelector(".glw-pkeep"); if (keep) keep.onclick = async () => { await setProject(h, P.name); projDraw(); };
    const ed = el.querySelector(".glw-pedit"); if (ed) ed.onclick = () => {
      projEditing = true;
      el.innerHTML = `<label><em class="glw-pl">Name on the returns:</em> <input type="text" maxlength="80" value="${esc(P.name)}" aria-label="Name on the returns"></label> <button type="button" class="glw-psave">Save</button> <button type="button" class="glw-pcancel">Cancel</button>
        <small class="glw-pnote">A course and exam name, for example EEC 170 Midterm 2, Fall 2026. Never student information.</small>`;
      const inp = el.querySelector("input"); inp.focus(); inp.select();
      const done = async save => { const v = inp.value.replace(/\s+/g, " ").trim(); if (save && v) await setProject(h, v); projEditing = false; projDraw(); };
      el.querySelector(".glw-psave").onclick = () => done(true); el.querySelector(".glw-pcancel").onclick = () => done(false);
      inp.onkeydown = e => { if (e.key === "Enter") done(true); else if (e.key === "Escape") done(false); };
    };
  }

  // a page says when the panel does not apply (a grader working from a package), or that the folder just changed
  function where(opts = {}) { if ("off" in opts) whereOff = !!opts.off; if ("folder" in opts) whereH = opts.folder || null; whereRefresh(); }
  const WCSS = `.glsteps { align-items:center; }
    #glwBtn { position:fixed; right:0; top:120px; z-index:900; writing-mode:vertical-rl; background:#022851; color:#fff; border:2px solid #fff; border-right:0; border-radius:10px 0 0 10px; padding:14px 7px; font:600 15px/1.2 "Proxima Nova", Arial, sans-serif; box-shadow:-2px 2px 8px rgba(0,0,0,.2); cursor:pointer; }
    #glwBtn.hide { display:none; } #glwBtn:hover { background:#ffd24d; }
    #glwBtn.glw-dot::after { content:""; display:inline-block; width:10px; height:10px; border-radius:50%; background:#C10230; margin-top:8px; }
    #glwPanel { position:fixed; top:0; right:0; bottom:0; width:min(340px, 100vw); z-index:950; background:var(--bg, #fff); color:var(--fg, #1d1d1f); border-left:3px solid var(--accent); box-shadow:-4px 0 16px rgba(0,0,0,.18); transform:translateX(105%); transition:transform .18s ease-out; overflow-x:hidden; overflow-y:auto; overflow-wrap:anywhere; font:15px/1.45 "Proxima Nova", Arial, sans-serif; }
    #glwPanel.open { transform:none; } html.glw-dock #glwPanel { box-shadow:none; transition:none; }
    html.glw-dock { padding-right:340px; } html.glw-dock #zoom { right:340px; }
    .glw-top { position:sticky; top:0; z-index:1; background:var(--bg, #fff); border-bottom:1px solid var(--line); padding:0 14px 8px; } .glw-top p { margin:6px 0 0; }
    .glw-loop svg { max-width:250px; margin:0 auto; } .loop-mini .seg { stroke-width:20; } .loop-mini .st .t, .loop-mini .st .d, .loop-mini .st .you { display:none; } .loop-mini .st.mine circle { stroke:var(--accent); stroke-width:18; }
    #glwGo { width:100%; padding:8px 12px; } #glwGo.glw-there { visibility:hidden; } .glw-links { display:flex; flex-wrap:wrap; gap:6px; } .glw-links a { flex:1 1 40%; box-sizing:border-box; padding:7px 8px; border:1px solid var(--accent); border-radius:8px; color:var(--accent); font-size:14px; font-weight:600; text-align:center; text-decoration:none; } .glw-links a:hover { background:#ffd24d; color:#022851; }
    .glw-head { display:flex; justify-content:space-between; align-items:center; gap:8px; padding:10px 0 4px; font-size:16px; font-weight:600; color:var(--accent); }
    .glw-head b { font-weight:400; color:var(--muted); margin-left:6px; }
    .glw-x { background:none; border:0; font-size:26px; line-height:1; cursor:pointer; color:var(--accent); padding:0 4px; }
    .glw-body { padding:8px 14px 16px; } .glw-body p { margin:8px 0; }
    .glw-nextline { font-weight:700; color:var(--fg); } .glw-nextline .glw-on { font-weight:400; font-size:13.5px; color:var(--muted); } .glw-nextline a { color:var(--accent); } .glw-alldone { color:var(--ok); }
    .glw-list { list-style:none; padding:0; margin:6px 0; } .glw-list > li { display:flex; gap:8px; padding:7px 6px; border-radius:6px; border-left:4px solid transparent; }
    .glw-list > li > div { min-width:0; flex:1; } .glw-list > li + li { margin-top:2px; } .glw-i { width:16px; flex:none; text-align:center; font-weight:700; }
    .glw-list a { color:inherit; font-weight:600; text-decoration:none; } .glw-list a:hover { text-decoration:underline; }
    .glw-steph { display:block !important; padding:8px 6px 2px !important; font-size:12.5px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--accent); }
    .glw-step { display:inline-block; min-width:20px; padding:0 5px; border-radius:9px; background:#022851; color:#fff; font-size:12px; text-align:center; }
    .glw-d { font-size:13.5px; color:var(--muted); } .glw-d code { font-size:12.5px; }
    .glw-done .glw-i, .glw-done a { color:var(--ok); } .glw-done .glw-step { background:#266041; }
    .glw-next, .glw-task { background:rgba(193,2,48,.07); border-left-color:var(--bad) !important; } .glw-next .glw-i, .glw-next a, .glw-task .glw-i, .glw-task a { color:var(--bad); } .glw-next .glw-step { background:#C10230; }
    .glw-later .glw-i, .glw-later > div > a, .glw-opt .glw-i, .glw-opt > div > a { color:var(--later); } .glw-later .glw-step, .glw-opt .glw-step { background:#8a8a8a; }
    .glw-info .glw-i { color:var(--accent); }
    .glw-here { box-shadow:inset 0 0 0 2px var(--fg); }
    .glw-tag { font-size:11px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; color:var(--muted); border:1px solid #bbb; border-radius:8px; padding:0 5px; vertical-align:1px; display:inline-block; white-space:nowrap; }
    .glw-tag-next { color:#fff; background:#C10230; border-color:#C10230; }
    .glw-tag-data { text-transform:none; font-weight:600; letter-spacing:0; }
    .glw-tag-names { color:#4a2370; border-color:#7B1FA2; background:#f3eefa; } .glw-tag-nonames { color:#2f4a63; border-color:#A9C1D6; background:#eef2f6; }
    .glw-sub { list-style:none; padding:4px 0 0; margin:0; font-size:13.5px; } .glw-sub li { padding:1px 0; } .glw-sub .done, .glw-sub .done .glw-i { color:var(--ok) !important; } .glw-sub .later, .glw-sub .later .glw-i { color:var(--muted) !important; } .glw-sub .glw-i { display:inline-block; width:16px; }
    .glw-foot { font-size:13px; color:var(--muted); border-top:1px solid var(--line); padding-top:8px; } .glw-foot a { color:var(--accent); }
    @media print { #glwBtn, #glwPanel { display:none; } html.glw-dock { padding-right:0; } }`;
  if (BROWSER) { const wst = document.createElement("style"); wst.textContent = WCSS; document.head.appendChild(wst); }
  const PCSS = `#glwProj { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; font-size:15px; color:var(--accent); }
    .glsteps #glwProj { flex-basis:100%; margin:0 0 2px; } #glwProj.hide { display:none !important; } #glwProj b { font-weight:700; }
    #glwProj em { font-style:normal; } #glwProj .glw-pl { color:var(--muted); } #glwProj .glw-sug { font-size:12px; color:var(--warn); border:1px solid #d9b38c; border-radius:8px; padding:0 5px; }
    #glwProj button { font:inherit; font-size:13px; padding:2px 10px; border-radius:12px; border:1px solid var(--accent); background:transparent; color:var(--accent); cursor:pointer; }
    #glwProj input { font:inherit; font-size:15px; padding:3px 6px; width:min(340px, 70vw); }
    #glwProj .glw-pnote { flex-basis:100%; font-size:12.5px; color:var(--muted); }
    .home #glwProj { margin:0 0 8px; }`;
  if (BROWSER) { const pst = document.createElement("style"); pst.textContent = PCSS; document.head.appendChild(pst); }
  // every page: 3 Check for names in the step bar, and a plain badge under it saying what kind of data the page holds
  function stepsDecorate() {
    const nav = document.querySelector(".glsteps"); if (!nav || nav.dataset.decorated) return; nav.dataset.decorated = "1";
    if (here()) stepBar(null);      // the steps, before the assessment folder is read: every point lit (as 1.1, an exam with no path)
    const d = DATA[here()]; if (!d) return;
    const b = document.createElement("div"); b.className = "gldata gldata-" + d[0]; b.setAttribute("role", "note");
    b.innerHTML = `<span class="gldata-t">${esc(d[1])}</span><span class="gldata-s">${esc(d[2])}</span>`; nav.after(b);
  }
  // a page whose data changes kind as the work goes on (3 Check for names) says so: kind is "names" or "nonames"
  // ------------------------------------------------------------------ an assignment's words (E107; the coordinator's table of 26 December 2026, 11:50 and 12:05)
  // The pages are written for an exam. Once the open folder is a homework or a lab (sayWork(true)), these phrases, and only
  // these, are shown as the table says, wherever a page draws them; an exam's pages are never touched. What a student or the
  // instructor wrote is not changed (OWN_WORDS), nor what is sent or written to a file.
  const WORK_WORDS = [
    [/\bThis exam's board/g, "This assignment's board"], [/\bBack to the exam's board/g, "Back to the assignment's board"], [/\bThe steps of this exam/g, "The steps of this assignment"],
    [/\bthis exam's steps/g, "this assignment's steps"], [/\b([Bb])ring in your exam/g, "$1ring in your assignment"],
    [/\bRegister the exam first \(Your exam\)/g, "Register the assignment first (Your assignment)"], [/\bRegister the exam/g, "Register the assignment"],
    [/\bTypeset: your exam, the print file, the exam's layout/g, "Publish: your assignment and the file students open"], [/^Typeset$/g, "Publish"], [/\bExam Profile/g, "Assignment details"],
    [/same answer units as the exam/g, "same answer units as the assignment"], [/what the print shop lays out/g, "what students see in the app"], [/\bLabels printed on the exam/g, "Labels students see"],
    [/one approval covers the whole exam/g, "one approval covers the whole assignment"], [/also after the print file is made/g, "also after the assignment is published"],
    [/\bby booklet number/g, "by assignment number"], [/\bcarried booklet numbers only/g, "carried assignment numbers only"],
    [/Check each against the handwriting/g, "Check each against the student's answer"], [/graded from the handwriting/g, "graded from the student's answer"],
    [/Read the handwriting \(OCR\)/g, "Read the answers"], [/^ the handwriting \(OCR\)/g, " the answers"], [/each handwritten answer/g, "each answer"], [/ Blank space below the writing is not shown in the list; each answer is sent whole\./g, " Each answer is sent whole."],
    [/Nothing written in the box/g, "Nothing in the picture"], [/see the whole box/g, "see the whole picture"], [/\bGraded exams:/g, "Graded assignments:"], [/\bwith no exam\b/g, "with no file"], [/(\d) no exam\b/g, "$1 not handed in"],
    [/\bKeep full scans safe for grade challenges/g, "Keep the files students handed in safe for grade challenges"],
    // the check-in and the folder brought in (N18, N21, N22, N27, 27 December 2026)
    [/\bHow does your exam come in\?/g, "How does your assignment come in?"], [/^A prepared folder \(exam, solutions/g, "A prepared folder (assignment, solutions"], [/, into this exam's folder, under/g, ", into this assignment's folder, under"],
    [/\bholds your exam, (its )?solutions/g, "holds your assignment, $1solutions"], [/\bA different folder means a new exam\./g, "A different folder means a new assignment."],
    // the zip GradeLoop gives back (the coordinator's twelve rows, 25 December 2026)
    [/\b([Yy]our|this) exam's zip/g, "$1 assignment's zip"], [/it holds your exam as it now stands, with the print record, so/g, "it holds your assignment as it now stands, with the record of what you published, once you have published it, so"],
    [/It holds your files, GradeLoop's records about this exam and booklet codes;/g, "It holds your files and GradeLoop's records about this assignment;"],
    [/This zip is for another exam\./g, "This zip is for another assignment."], [/\bgave you for this exam\b/g, "gave you for this assignment"], [/This is the exam GradeLoop gave you, unchanged/g, "This is the assignment GradeLoop gave you, unchanged"],
    [/The zip holds your exam, solutions and rubric/g, "The zip holds your assignment, solutions and rubric"], [/GradeLoop's records about this exam:/g, "GradeLoop's records about this assignment:"],
    [/the approval and the print record\./g, "the approval and, once you have published it, the record of what you published."], [/the zip's own exam, solutions and rubric again/g, "the zip's own assignment, solutions and rubric again"],
    [/^The exam$/g, "The assignment"], [/^Your exam$/g, "Your assignment"], [/keeps a copy in this exam's folder/g, "keeps a copy in this assignment's folder"], [/^GradeLoop Typeset$|(?<=\| )GradeLoop Typeset$/g, "GradeLoop: Publish"],
    [/^(Gate .: before) printing,/g, "$1 publishing,"],
    [/\bRequired unless you switch it off there\./g, "Always on for a homework or lab."], [/\(required unless you switch it off there\)/g, "(always on for a homework or lab)"],
  ];
  const workText = t => WORK_WORDS.reduce((s, [a, b]) => s.replace(a, b), t);
  const OWN_WORDS = "script, style, textarea, pre:not(.glt-out), code, .typedans, .reading, [data-gl-own]", WORK_ATTR = ["title", "aria-label", "data-t"];
  let workSeen = null, workOff = [];      // workOff: what was changed, to put an exam's words back when an exam is opened next
  function sayWork(on) {
    if (!BROWSER || !!on === !!workSeen || !document.body) return;
    if (!on) { workSeen.disconnect(); workSeen = null; for (const x of workOff) x.undo(); workOff = []; return; }
    const text = n => { const e = n.parentElement; if (!e || e.closest(OWN_WORDS)) return; const was = n.data, now = workText(was); if (now === was) return; n.data = now; workOff.push({ n, undo: () => { if (n.data === now) n.data = was; } }); };
    const attrs = e => { for (const k of WORK_ATTR) { const was = e.getAttribute(k), now = was && workText(was); if (!now || now === was) continue; e.setAttribute(k, now); workOff.push({ n: e, undo: () => { if (e.getAttribute(k) === now) e.setAttribute(k, was); } }); } };
    const all = r => { if (r.nodeType === 3) return text(r); if (r.nodeType !== 1) return; attrs(r); for (const e of r.querySelectorAll("[title], [aria-label], [data-t]")) attrs(e);
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) text(w.currentNode); };
    { const was = document.title, now = workText(was); if (now !== was) { document.title = now; workOff.push({ n: document.body, undo: () => { document.title = was; } }); } }
    all(document.body);
    workSeen = new MutationObserver(L => { if (workOff.length > 4000) workOff = workOff.filter(x => x.n.isConnected); for (const m of L) { if (m.type === "characterData") text(m.target); else m.addedNodes.forEach(all); } });
    workSeen.observe(document.body, { subtree: true, childList: true, characterData: true });
  }
  function dataBand(kind, title, line) {
    const b = document.querySelector(".gldata"); if (!b) return;
    b.className = "gldata gldata-" + kind; b.innerHTML = `<span class="gldata-t">${esc(title)}</span><span class="gldata-s">${esc(line)}</span>`;
  }
  if (BROWSER) {
  const st2 = document.createElement("style");
  st2.textContent = `.gldata { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 14px; padding:10px 16px; margin:-6px 0 16px; border-radius:8px;
      border:2px solid #9aa5b1; border-left-width:10px; background:#f3f4f6; color:#223; }
    .gldata-t { font-size:20px; font-weight:800; letter-spacing:.02em; text-transform:uppercase; } .gldata-s { font-size:15px; }
    /* colors of their own: red and green already mean "to do" and "done" */
    .gldata-names { border-color:#7B1FA2; background:#f3eefa; color:#4a2370; } .gldata-nonames { border-color:#A9C1D6; background:#eef2f6; color:#2f4a63; }
    @media (prefers-color-scheme: dark) { .gldata { background:#22262b; color:#dde; } .gldata-names { background:#2c2240; color:#d6c2f2; } .gldata-nonames { background:#1f2a35; color:#bcd0e3; } }`;
  document.head.appendChild(st2);
  if (document.body) stepsDecorate(); else document.addEventListener("DOMContentLoaded", stepsDecorate);
  if (document.body) whereInit(); else document.addEventListener("DOMContentLoaded", whereInit);
  if (document.body) projDraw(); else document.addEventListener("DOMContentLoaded", projDraw);


  }
  // ------------------------------------------------------------------ a page that is writing asks before leaving (addendum 6, D2)
  // A writing page marks its runs (GLW.whileWriting: Sort and match's sort and its two makes, Print's print file, Return's
  // returns), and every file being written counts too (createWritable, until closed or aborted). While anything is being
  // written, leaving the page (a link, the header, reload, closing the tab) gets the browser's leave-page question.
  let writing = 0;
  function busy(on) { writing = Math.max(0, writing + (on ? 1 : -1)); }
  const isWriting = () => writing > 0;
  // One writer per exam (addendum 6, D4): a writing page holds a Web Lock named for its assessment folder while it writes. A
  // second tab that tries to write the same exam does not start, and says so; reading it is allowed. Grade's checked-out
  // questions keep their own guard.
  const LOCKED = "This exam is being worked on in another tab. Finish there, or close that tab.";
  const REFUSED = Object.freeze({ refused: true });
  const lockName = dir => "gradeloop-exam:" + (dir && dir.name ? dir.name : "");
  function lockSay(on) {
    if (!BROWSER || !document.body) return; let p = document.getElementById("lockLine");
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.id = "lockLine"; p.className = "lockline"; p.setAttribute("role", "alert"); const h = document.querySelector("header.top"); if (h) h.after(p); else document.body.prepend(p); }
    p.textContent = LOCKED;
  }
  // the lock for this exam, or null when another tab holds it; release() gives it back
  async function lockExam(dir) {
    if (!dir || typeof navigator === "undefined" || !navigator.locks) return () => {};
    let release; const held = new Promise(r => { release = r; });
    const got = await new Promise(res => { navigator.locks.request(lockName(dir), { ifAvailable: true }, lock => { res(!!lock); return lock ? held : undefined; }).catch(() => res(true)); });
    lockSay(!got); return got ? () => release() : null;
  }
  // The API key, for as long as GradeLoop is open (G17): held by the shared worker gl_key.js, in memory only. The worker must
  // outlive a page change, which takes the browser's extendedLifetime. A browser that does not know that option never reads it
  // below: it is given no key to hold, and AI assistance asks for the key on each visit, as before.
  const sessionKey = (() => {
    let port = null, n = 0, gone = () => {}; const waits = new Map();
    if (BROWSER && typeof SharedWorker !== "undefined" && typeof navigator !== "undefined" && navigator.locks) {
      navigator.locks.request("gl-page", { mode: "shared" }, () => new Promise(() => {})).catch(() => {});      // held until this page closes
      let known = false;
      try {
        const w = new SharedWorker("gl_key.js", { name: "gl-key", get extendedLifetime() { known = true; return true; } });
        if (known) { port = w.port; port.onmessage = ({ data: d }) => { if (d.forgotten) return gone(); const f = waits.get(d.n); waits.delete(d.n); if (f) f(d.key); }; } else w.port.close();
      } catch (e) { port = null; }
    }
    const ask = m => !port ? Promise.resolve("") : new Promise(res => { m.n = ++n; waits.set(m.n, res); port.postMessage(m); setTimeout(() => { if (waits.delete(m.n)) res(""); }, 3000); });
    return { kept: () => !!port, get: prov => ask({ do: "get", prov }), set: (prov, key) => ask({ do: "set", prov, key }), forget: () => ask({ do: "forget" }), onForgotten: f => { gone = f; } };
  })();
  async function whileWriting(fn, dir) {
    const release = await lockExam(dir); if (!release) return REFUSED;
    busy(true); try { return await fn(); } finally { busy(false); release(); }
  }
  // ------------------------------------------------------------------ a save that fails is never silent (order of 27 December 2026, 18:30)
  // Every page writes through the browser's file handles, below, so a failure is seen there whatever button or code asked for the
  // save, and is said at the top of the page until that file is saved. A page that says it itself, beside its button (saveFailed,
  // unsaved), takes this line's place. Root cause: each save left it to its caller to say that it had failed, and many did not.
  const saveWhy = e => { const n = (e && e.name) || "", m = String((e && e.message) || e || ""); return n === "QuotaExceededError" ? "the disk is full" : n === "NotAllowedError" ? "the browser may not write there now" : n === "NotFoundError" ? "the folder or a file in it is no longer there"
    : /InvalidState|NoModificationAllowed|NotReadable/.test(n) || /open in another program/.test(m) ? "another program is holding the file" : m.replace(/[.\s]+$/, "") || "no reason given"; };
  const cannotSave = (what, e, then) => `${what}: GradeLoop could not save to the assessment folder (${saveWhy(e)}). Check that the folder can be written, then ${then}.`;
  const failing = new Map();      // the files whose last save failed, by name
  let failWait = 0;
  function failLine() {
    let el = document.getElementById("glSaveFail"); const last = [...failing.values()].at(-1);
    if (!last) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement("p"); el.id = "glSaveFail"; el.className = "err"; el.setAttribute("role", "alert"); const h = document.querySelector("header"); if (h) h.after(el); else document.body.prepend(el); }
    const t = cannotSave("Not saved", last, "do the last step again"); if (el.textContent !== t) el.textContent = t;
  }
  function saveBroke(name, e) { if (!BROWSER || /TypeMismatch|^TypeError/.test((e && e.name) || "")) return; failing.delete(name); failing.set(name, e); clearTimeout(failWait); failWait = setTimeout(failLine, 400); }      // a moment, for the page to say it in its own place
  function saveWorked(name) { if (failing.delete(name) && !failing.size) { clearTimeout(failWait); failLine(); } }
  function saveSaid() { failing.clear(); clearTimeout(failWait); if (BROWSER) failLine(); }
  // The failure said beside the button it belongs to: el is that button (or what it stands in). "" takes the words away.
  function saveFailed(el, what, e, then) {
    let p = el.parentElement.querySelector(":scope > .savefail"); if (!what) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("p"); p.className = "err savefail"; p.setAttribute("role", "alert"); el.after(p); }
    p.textContent = cannotSave(what, e, then); saveSaid();
  }
  // Work that is in the page and not on disk: said, with a button that saves it without doing it again. el: where it stands. save(i): saves one
  // question's file. nouns: ["reading", "readings"]. saved(n): told how many a new try saved.
  function unsaved(el, save) {
    const left = new Map(); let nouns = ["answer", "answers"], saved = () => {}, trying = false;
    const draw = () => { const n = [...left.values()].reduce((a, b) => a + b, 0); el.classList.toggle("hide", !n); if (!n) { el.innerHTML = ""; return; }
      if (!el.firstChild) { el.innerHTML = '<p class="err" role="alert"></p><p><button type="button" data-save-again>Try saving again</button></p>'; el.querySelector("button").onclick = again; }
      el.firstChild.textContent = `${n} ${nouns[n === 1 ? 0 : 1]} ${n === 1 ? "is" : "are"} not saved yet. ${n === 1 ? "It stays" : "They stay"} on this page until you leave it. Press Try saving again. If it fails again, check that the assessment folder can be written (free disk space; a sync program holding the file), then try again.`;
      need(el.querySelector("button"), "need"); };
    async function again() { if (trying) return; trying = true; let n = 0;
      try { for (const [i, k] of [...left]) try { await save(i); left.delete(i); n += k; } catch (e) { /* still in the page, and still said */ } } finally { trying = false; }
      saveSaid(); draw(); if (n) saved(n); }
    // leaving would lose what is said here, so the browser asks first, as it does during a run (order of 27 December 2026, 20:15)
    if (typeof window !== "undefined") window.addEventListener("beforeunload", e => { if (left.size) { e.preventDefault(); e.returnValue = ""; } });
    return { add(i, k) { left.set(i, (left.get(i) || 0) + k); saveSaid(); draw(); }, about(n, f) { nouns = n; saved = f; draw(); }, drop(i) { if (left.delete(i)) draw(); }, forget() { left.clear(); draw(); }, count: () => [...left.values()].reduce((a, b) => a + b, 0) };
  }
  if (BROWSER && typeof window !== "undefined") {
    const FH = window.FileSystemFileHandle && window.FileSystemFileHandle.prototype, DH = window.FileSystemDirectoryHandle && window.FileSystemDirectoryHandle.prototype;
    if (DH && !DH.glSaves) { DH.glSaves = true;      // a file or a folder that cannot be made is a save that failed too
      for (const m of ["getFileHandle", "getDirectoryHandle"]) { const o = DH[m]; DH[m] = async function (n, opt) { try { return await o.call(this, n, opt); } catch (e) { if (opt && opt.create) saveBroke(n, e); throw e; } }; } }
    if (FH && FH.createWritable && !FH.createWritable.glCounted) {
      const orig = FH.createWritable;
      FH.createWritable = async function (...a) {
        busy(true); let w; const name = this.name; try { w = await orig.apply(this, a); } catch (e) { busy(false); saveBroke(name, e); throw e; }
        let open = true; const end = () => { if (open) { open = false; busy(false); } };
        const close = w.close.bind(w), abort = w.abort.bind(w), write = w.write.bind(w);
        w.write = async (...x) => { try { return await write(...x); } catch (e) { end(); saveBroke(name, e); throw e; } };
        w.close = async (...x) => { try { const r = await close(...x); saveWorked(name); return r; } catch (e) { saveBroke(name, e); throw e; } finally { end(); } };
        w.abort = async (...x) => { try { return await abort(...x); } finally { end(); } };
        return w;
      };
      FH.createWritable.glCounted = true;
    }
    window.addEventListener("beforeunload", e => { if (writing > 0) { e.preventDefault(); e.returnValue = ""; } });
  }
  // ------------------------------------------------------------------ red until done, then green; grey says what comes first
  // (work order of 16 December 2026, 22:00, the rule of André Knoesen, 21:37). One helper for the check-in and every step
  // page; the colors are .need, .isdone and [aria-disabled] in gl_style.css. state: "need" (red: required and possible now),
  // "isdone" (green: done), "part" (orange: started, not finished), "grey" (not possible yet: the button stays pressable, and the line beside it says why, at once: N19, 27 December 2026),
  // or "" (plain). A tick box is colored on its label.
  // A picture or a box that is pressed with the mouse, for the keyboard too: it takes the focus, says what it is, and Enter or Space
  // presses it as a click does (WCAG 2.1.1). on: whether it is pressed in now, or undefined for one that only opens something.
  function pressable(el, name, on) {
    el.tabIndex = 0; el.setAttribute("role", "button"); if (name) el.setAttribute("aria-label", name); if (on !== undefined) el.setAttribute("aria-pressed", on ? "true" : "false");
    if (el.dataset.pressable) return el; el.dataset.pressable = "1";
    el.addEventListener("keydown", e => { if (e.target !== el || (e.key !== "Enter" && e.key !== " ")) return; e.preventDefault(); e.stopPropagation(); el.click(); }); return el;
  }
  function need(el, state, why = "") {
    if (!el) return;
    const tick = el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type), t = tick ? (el.closest("label") || el) : el;
    t.classList.toggle("need", state === "need"); t.classList.toggle("isdone", state === "isdone"); t.classList.toggle("partly", state === "part");
    if (isField(el)) {      // a screen reader says "required", also once it is answered (F2 of the screen-reader pass)
      if (state === "need" || state === "isdone") el.setAttribute("aria-required", "true"); else if (!tick && !el.value) el.removeAttribute("aria-required");
      if (state !== "need") missingClear(el);
    }
    const btn = el.tagName === "BUTTON" || el.getAttribute("role") === "button";
    if (btn) {
      if (state === "grey") { el.setAttribute("aria-disabled", "true"); el.dataset.why = why || "Not yet: finish the step above first."; el.disabled = false; whyShow(el); }   // never silent (rule 3)
      else { el.removeAttribute("aria-disabled"); delete el.dataset.why; whyClear(el); if (state === "need") el.disabled = false; }   // green may stay disabled ("Registered")
    }
  }
  const boxClear = b => { if (b._of) describe(b._of, b, false); b.remove(); };
  const isField = el => /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== "radio";
  // ids named by aria-describedby, one put in or taken out; what a page named itself stays
  let made = 0;
  function describe(el, w, on) { if (!w.id) w.id = "glSays" + ++made; const ids = (el.getAttribute("aria-describedby") || "").split(/\s+/).filter(x => x && x !== w.id); if (on) ids.push(w.id); if (ids.length) el.setAttribute("aria-describedby", ids.join(" ")); else el.removeAttribute("aria-describedby"); }
  // a field's name as its label says it, without what stands in the field
  function fieldName(el) { const l = el.labels && el.labels[0], c = l && l.cloneNode(true); if (c) c.querySelectorAll("input, select, textarea, button, .whyline").forEach(x => x.remove()); return ((el.getAttribute("aria-label") || (c && c.textContent) || el.placeholder || "").replace(/\s+/g, " ").trim()).replace(/\s*[.:]$/, ""); }
  // A held button was pressed and this field is still to answer: marked, with a line that says what to do (F2; the coordinator's words)
  function missingSay(el) {
    el.setAttribute("aria-invalid", "true"); const box = el.nextElementSibling; if (box && box.classList.contains("whybox")) boxClear(box);
    if (el._says) return; const w = el._says = document.createElement("span"), n = fieldName(el); w.className = "whyline whymiss"; w.dataset.missing = "1"; w.textContent = n ? `Answer this to go on: ${n}${/[?!]$/.test(n) ? "" : "."}` : "Answer this to go on.";
    (el.closest("label") || el).insertAdjacentElement("afterend", w); describe(el, w, true);
  }
  function missingClear(el) { if (!el._says && !el.hasAttribute("aria-invalid")) return; el.removeAttribute("aria-invalid"); if (el._says) { describe(el, el._says, false); el._says.remove(); el._says = null; } }
  const whyOf = el => { const n = el.nextElementSibling; return n && n.classList.contains("whyline") && !n.dataset.missing ? n : null; };
  // a line the page wrote itself (data-problems) stays in its place, empty; one made here is taken away
  function whyClear(el) { const w = whyOf(el); if (!w) return; describe(el, w, false); if (w.dataset.problems) { if (w.textContent) w.textContent = ""; } else if (w.dataset.made) w.remove(); }
  function whyShow(el) {
    if (typeof document === "undefined") return;
    let w = whyOf(el);
    if (!w) { w = document.createElement("span"); w.className = "whyline"; w.dataset.made = "1"; w.setAttribute("role", "status"); el.insertAdjacentElement("afterend", w); }
    const t = el.dataset.why || "Not yet."; if (w.textContent !== t) w.textContent = t; describe(el, w, true);     // written only when it differs: a redraw never moves what the mouse is on (A6)
    tidySoon();
  }
  // At most one of these lines at a time on the screen (W12, 30 December 2026): the first in the page's order, or the one of the button just
  // pressed. The others stay in the page for a screen reader, which hears each with its button.
  let tidying = false, asked = null;
  function tidySoon() { if (tidying || !BROWSER) return; tidying = true; requestAnimationFrame(() => { tidying = false; tidyWhy(); }); }
  function tidyWhy() {
    const L = [...document.querySelectorAll(".whyline")].filter(w => w.textContent && !w.dataset.missing && !w.classList.contains("whybox") && w.previousElementSibling && w.previousElementSibling.getClientRects().length && !w.closest("aside"));
    const mine = asked && asked.isConnected && L.includes(whyOf(asked)) ? whyOf(asked) : L[0]; for (const w of L) w.classList.toggle("whylater", w !== mine);
  }
  // The button that goes on, held with its reason: the line beside it, and the same line in the box that needs the change. No reason: it is the red one
  function hold(btn, why, box = null) {
    if (!btn) return; need(btn, why ? "grey" : "need", why);
    const at = btn.closest("section") || document.body; let b = at.querySelector(".whybox"); if (!why || !box || (b && b.previousElementSibling !== box && b.parentElement !== box)) { if (b) boxClear(b); b = null; }
    if (!why || !box) return;
    if (box.hasAttribute("aria-invalid")) { if (b) boxClear(b); return; }      // the field says it itself
    if (!b) { b = document.createElement("p"); b.className = "whyline whybox"; if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(box.tagName)) box.insertAdjacentElement("afterend", b); else box.append(b); }
    if (b.textContent !== why) b.textContent = why; b._of = box; describe(box, b, true);      // said with the field, or with the group it is in
  }
  if (BROWSER) document.addEventListener("click", e => {
    const b = e.target && e.target.closest ? e.target.closest('[aria-disabled="true"]') : null; if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); asked = b; whyShow(b);
    // brought into view: the first red field still to fill, with the cursor in it; with none, the line that says why (E94)
    // the field is marked and says what to do; with no field to fill, the button to press first (F2)
    const red = pageRed("input.need, select.need, textarea.need, label.need, [role=group].need") || pageRed("button.need"), first = red && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(red.tagName) ? red.querySelector("input:not(:disabled), select:not(:disabled), button:not(:disabled)") || red : red;
    if (first) { if (isField(first) && !red.matches("[role=group]")) missingSay(first); first.scrollIntoView({ block: "center" }); first.focus({ preventScroll: true }); } else whyOf(b).scrollIntoView({ block: "nearest" });
  }, true);
  // A double press on a button that changes the screen (30 December 2026): its second half lands on whatever the new screen has under the
  // mouse, on "Choose a zip" after "Continue: Your exam's zip". It is no press there, and it does not move the cursor either. A button
  // still on the screen, or drawn again with the same words, is pressed as often as the person presses it. The keyboard is not concerned.
  if (BROWSER) { let first = null; const ACT = "button, a[href], input, select, textarea, summary, label, [role=button]", of = e => e.target && e.target.closest ? e.target.closest(ACT) : null, words = b => (b.textContent || "").trim();
    const second = e => { if (e.detail < 2) { if (e.type === "mousedown") first = { b: of(e), t: of(e) ? words(of(e)) : "" }; return; }
      const b = of(e); if (!b || (first && (!first.b || first.b === b || (first.b.isConnected && first.b.getClientRects().length) || first.t === words(b)))) return;
      e.preventDefault(); e.stopImmediatePropagation(); };
    for (const t of ["mousedown", "click"]) document.addEventListener(t, second, true); }
  // Exactly one red button on a page: the next step (G8, W12, W14, W34). A page's facts can make several buttons possible at
  // once; the first one on the screen stays red and the others wait, drawn plain (.notnow). Kept true as the page changes.
  function oneRed() {
    let red = null;
    for (const b of document.querySelectorAll("button.need")) {
      if (b.closest("#glwPanel")) continue;
      const on = b.getClientRects().length > 0 && !b.disabled, later = on && !!red; if (on && !red) red = b;
      if (b.classList.contains("notnow") !== later) b.classList.toggle("notnow", later);
    }
    for (const b of document.querySelectorAll("button.notnow:not(.need)")) b.classList.remove("notnow");
  }
  if (BROWSER && typeof MutationObserver !== "undefined") { let due = false; const soon = () => { if (due) return; due = true; queueMicrotask(() => { due = false; oneRed(); }); };
    const start = () => { new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden", "disabled", "open", "style"] }); soon(); };
    if (document.body) start(); else document.addEventListener("DOMContentLoaded", start); }
  // The check-in's answers for an assessment folder (design phase 2, rule 1: the one reader): format 2, a format 1 file read as
  // the check-in reads it; null when the folder has no checkin.json (an exam made with 1.1: every page works as in 1.1).
  // Read only: no page writes checkin.json but the check-in (rule 4).
  // asWritten: the file as it stands on disk, for the record of use alone, which says what stood in it (E121).
  async function checkin(dir, asWritten = false) {
    if (!dir || !dir.getFileHandle) return null;
    let t; try { t = await (await (await dir.getFileHandle("checkin.json")).getFile()).text(); } catch (e) { return null; }
    if (asWritten) try { return JSON.parse(t); } catch (e) { return null; }
    try { const G = typeof window !== "undefined" ? window.GLC : null; return G ? G.load(t) : JSON.parse(t); } catch (e) { return null; }
  }
  // Continue: <next step>, with Your board beside it, at the end of every finished step (work order of 22:00; addendum A4).
  // The next step is the one the board and Where am I? name (hereStep on the exam's path); Continue opens its page on this
  // exam (the assessment folder stays remembered), Exam day's on Sort and match (continueStep). Your board: this exam's board
  // (the check-in's), for an exam made before the check-in too (addendum 5, C2).
  const BOARD = "GradeLoop_checkin.html#board";
  const nextStep = async dir => targetOf(await examStatus(dir));
  function targetOf(S) {
    const at = hereStep(S, S.path || null);
    if (at === "done") return { id: "done", name: "", href: BOARD, path: S.path || null };
    const sol = solutionsNext(S, S.path || null); if (sol) return { ...sol, path: S.path || null };
    const t = stepTarget(S, at);
    return { id: at, name: t.name, href: t.page || BOARD, screen: t.screen, path: S.path || null };
  }
  // A step page's own Continue once its step is done (G12, F3): the step after it on the exam's path (every step for an
  // exam made before the check-in, or a grading folder opened on its own), so after Check for names it names the AI
  // reader whenever the reader is on the path. Root cause of F3: Check for names used the board's answer (hereStep),
  // which names any earlier line still open and skips the optional AI assistance, and showed nothing at all when the page
  // was opened on a grading folder (no assessment folder to read).
  // data-gl-busy="1" on <body> while a page works before showing its result (opening a folder, looking for blank boxes,
  // fetching a list), removed when it is done; nested work counts, so the mark goes only when the last piece ends.
  // Root of a regression found while building F7: a first version named this busy(), the name of the write counter
  // above (the leave-page question), and replaced it; this one is pageBusy().
  let busyN = 0;
  function pageBusy(on) {
    busyN = Math.max(0, busyN + (on ? 1 : -1));
    if (typeof document === "undefined" || !document.body) return;
    if (busyN > 0) document.body.setAttribute("data-gl-busy", "1"); else document.body.removeAttribute("data-gl-busy");
  }
  async function whileBusy(fn) { pageBusy(true); try { return await fn(); } finally { pageBusy(false); } }
  // Every step done (30 December 2026): that is a line, and the button is plain, since nothing is left to press; there is no second link
  const allDone = S => `<span class="ok" data-gl-alldone>Done: this ${S && S.work ? "assignment" : "exam"} is finished.</span><br><button type="button" id="stepNext" class="quiet" style="margin-top:8px">Back to your board</button>`;
  const goesOn = n => `<button type="button" id="stepNext">Continue: ${esc(n.name)}</button> <a href="${BOARD}" class="boardlink">Your board</a>`;
  async function continueAfter(el, dir, id) {
    if (!el) return null;
    let S = null; if (dir) { try { S = await examStatus(dir); } catch (e) { S = null; } }
    const path = (S && S.path) || STEPS.map(x => x.id), k = path.indexOf(id), next = k >= 0 ? path[k + 1] : null;
    if (k < 0) return continueBar(el, dir);      // a step off the path has none after it: the board's answer, never "is done" (E167)
    const t = next ? stepTarget(S || {}, next) : null, n = t ? { id: next, name: t.name, href: t.page || BOARD, screen: t.screen } : null;
    el.innerHTML = n ? goesOn(n) : allDone(S);
    const sn = el.querySelector("#stepNext"); if (n) sn.setAttribute("data-gl-continue", n.screen || n.id);
    sn.onclick = () => { location.href = n ? n.href : BOARD; };
    // W24 (E95 (3), amended 23 December 2026, 09:00; walk finding 19): AI assistance is optional, so where the red button goes
    // to it (Check for names), a second one goes past it. Not on AI assistance itself: Continue goes to Grade from there already.
    if (n && n.id === "reader") { sn.insertAdjacentHTML("afterend", ' <button type="button" class="quiet" id="toGradeNoAI">Go straight to Grade (no AI)</button>');
      el.querySelector("#toGradeNoAI").onclick = () => { location.href = PAGES.grade; }; }
    need(sn, n ? "need" : ""); return n;
  }
  async function continueBar(el, dir) {
    if (!el || !dir) return null;
    let S = null, n = null; try { S = await examStatus(dir); n = targetOf(S); } catch (e) { /* unreadable: the board only */ }
    const on = !!n && n.id !== "done";     // every exam has a board, one made before the check-in too (addendum 5, C2)
    el.innerHTML = on ? goesOn(n) : n ? allDone(S) : `<button type="button" id="stepNext">Back to your board</button>`;      // unreadable: the board only, and nothing said to be done
    const sn = el.querySelector("#stepNext"); if (n && n.id !== "done") sn.setAttribute("data-gl-continue", n.screen || n.id);
    sn.onclick = () => { location.href = n && n.id !== "done" ? n.href : BOARD; };
    need(sn, on || !n ? "need" : ""); return n;
  }
  // The due date of an assignment, in words only (ruling of 26 December 2026, item 9): Canvas stays the record of the due date
  // and of who was late. GradeLoop never decides anything by it. "" when it is not set yet.
  function dueText(due) {
    const m = /^(20\d\d)-(\d\d)-(\d\d)$/.exec(String(due || "")), d = m && new Date(+m[1], +m[2] - 1, +m[3]);
    return d && d.getDate() === +m[3] ? d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  }
  const publishedLine = due => `Published. Students can now hand in. ${dueText(due) ? `Due ${dueText(due)}. ` : ""}After the due date in Canvas, download the submissions and come back to Take in student files.`;
  // Fill a page's fields from the check-in (design phase 2, rules 3 and 5): vals is GLS.prefill(page, checkin); each value
  // goes into its own field, marked "From your check-in."; a text field the person already filled keeps its value (force:
  // replace it, for a page that has just made a suggestion of its own). Fills, never presses. Returns the ids filled.
  function fill(vals, ids, opts = {}) {
    const out = [];
    for (const id of ids) {
      const v = vals ? vals[id] : undefined, el = typeof document !== "undefined" ? document.getElementById(id) : null; if (v === undefined || !el) continue;
      if (el.type === "checkbox") el.checked = !!v;
      else if (el.tagName === "SELECT") { if (![...el.options].some(o => o.value === String(v))) continue; el.value = String(v); }
      else { if (String(el.value).trim() && !opts.force) continue; el.value = String(v); }
      fromCheckin(el); out.push(id);
    }
    return out;
  }
  // A page whose step the exam's check-in did not choose says so at the top, and still works (design phase 2, rule 6).
  function notOnRoute(el, c, step, what) {
    // the same line as the steps at the top give (addendum 3, B3): a page off the exam's path says so, and nothing else on it acts
    if (!el || !c) return false; const G = typeof window !== "undefined" ? window.GLC : null;
    const p = G ? G.pathOf(c) : stepPath(c.services, c.privacy && (c.privacy.level === "maximum" || c.privacy.names_check !== false), isOnline(c), aiOff(c));
    const off = !p.includes(step); el.classList.add("hide"); offPath(step, off, isOnline(c)); return off;
  }
  // A pasted reply, kept in the folder as soon as it is read, and shown again on return (addendum A2, André Knoesen's Chrome
  // run of 16 December): <folder>\pasted\<name>.txt. It holds a chat assistant's reply about the exam: no student work.
  const pastedName = n => String(n).replace(/[^A-Za-z0-9_-]+/g, "_") + ".txt";
  async function keepPasted(dir, name, text) { if (!dir) return; try { await writeFile(await dir.getDirectoryHandle("pasted", { create: true }), pastedName(name), text); } catch (e) { /* not kept: pasted again next time */ } }
  async function pastedOf(dir, name) { if (!dir) return null; try { return await (await (await (await dir.getDirectoryHandle("pasted")).getFileHandle(pastedName(name))).getFile()).text(); } catch (e) { return null; } }
  // ------------------------------------------------------------------ the loop at the top of every step page (addendum 2, A19,
  // built on the one loop, addendum 5, C3; ruling R2 of André Knoesen, 16 December 2026, 22:16: the steps and the loop
  // match). The loop, smaller: this exam's steps lit (done, next, later, as on the board), the page open marked "You are
  // here", a lit step opening its page; a step not on the exam's path grey, not a link. An exam with no check-in has no
  // path: every step lit, as 1.1. A page whose step is off the path says so, with a link to update the agreement,
  // and nothing else on it acts.
  const offLine = (step, work = false) => `${esc(STEP[step].name)} is not part of this ${work ? "assignment" : "exam"}'s agreement. <a href="GradeLoop_checkin.html#change">Update the agreement</a>`;
  function offPath(step, off, work) {
    if (!BROWSER || !document.body) return;
    let p = document.getElementById("offLine");
    if (!off) { document.body.classList.remove("offpath"); if (p) p.remove(); for (const el of document.querySelectorAll("[data-offinert]")) { el.inert = false; delete el.dataset.offinert; } return; }
    if (!p) { p = document.createElement("p"); p.id = "offLine"; p.className = "offline"; p.setAttribute("role", "alert"); const at = document.getElementById("glStepBar") || document.querySelector(".glsteps"); if (at) at.after(p); else document.body.prepend(p); }
    p.innerHTML = offLine(step, work); document.body.classList.add("offpath");
    for (const el of document.body.children) if (!["HEADER", "NAV", "FOOTER", "SCRIPT", "ASIDE"].includes(el.tagName) && el.id !== "offLine" && el.id !== "glStepBar" && !el.inert) { el.inert = true; el.dataset.offinert = "1"; }
  }
  function stepBar(S) {
    const nav = BROWSER ? document.querySelector(".glsteps") : null, page = here(); if (!nav || !page) return;
    let bar = document.getElementById("glStepBar");
    if (!bar) { bar = document.createElement("figure"); bar.id = "glStepBar"; bar.setAttribute("role", "presentation"); nav.after(bar); }
    drawLoop(bar, { mode: "step", S, page: PAGE_STEP[page] });
    offPath(PAGE_STEP[page], !!(S && S.path && !S.path.includes(PAGE_STEP[page])), !!(S && S.work));
  }
  // P9: the approver's name, once, from the check-in: read-only, with the way to change it. A page with no check-in name
  // (an exam made before the check-in, E15) keeps its typed field. Returns whether the name was set.
  function nameFromCheckin(el, name) {
    if (!el || !String(name || "").trim()) return false;
    el.value = String(name).trim(); el.readOnly = true; el.setAttribute("data-from", "checkin");
    fromCheckin(el, "From your check-in. Not you? Change it at the check-in."); return true;
  }
  // "From your check-in." in grey beside a field the check-in filled (rule 5); once only.
  function fromCheckin(el, text = "From your check-in.") {
    if (!el) return; const at = el.tagName === "INPUT" && /^(checkbox|radio)$/.test(el.type) ? (el.closest("label") || el) : el;
    const n = at.nextElementSibling; if (n && n.classList.contains("fromci")) { n.textContent = text; return; }
    const s = document.createElement("span"); s.className = "fromci"; s.textContent = text; at.insertAdjacentElement("afterend", s);
  }

  // A count and its noun, singular or plural: "1 answer", "3 answers" (F2 of 18 December: no "(s)" in what GradeLoop shows or writes)
  const count = (n, one, many = one + "s") => `${n} ${+n === 1 ? one : many}`;
  // How far grading has got, question by question, for the first page and the board (G2): green when every answer is graded,
  // orange when some are. "" before there is an answer to grade, and for an exam not graded in GradeLoop.
  function gradeProgress(S) {
    const it = S && (S.items || []).find(x => x.id === "grade"), q = it ? (it.sub || []).filter(x => x.of > 0) : [];
    return q.length ? `<div class="qprog" data-gl-progress>${q.map(x => `<span class="${x.n === x.of ? "done" : x.n ? "part" : ""}">${esc(x.name)}: ${x.n}/${x.of} graded${x.n === x.of ? " \u2713" : ""}</span>`).join("")}</div>` : "";
  }
  const API = { openFolder, openPdf, closePdf, pdfjs, pdfWorkerFailed, loadPages, handUnits, markPhotos, photosUnknown, keptPhoto, holdsOf, pageMates, mateOut, aiPages, handedIn, stacked, sharedPage, shownPath, pressable, saveWhy, saveFailed, saveSaid, unsaved, layoutInUse, LAYOUT_IN_USE, hold, sayWork, workText, dueText, publishedLine, gradeProgress, pick, csvRows, VIEWS, viewSaid, viewFlags, isOnline, aiOff, uncheckedLine, blankOf, whoGrades, saveWhoGrades, assistants, packagesAffected, count, sawWords, checkLocked, typedBox, checkedForNames, heldInfo, heldNote, heldBand, heldWords, keptOut, namesCount, namesLive, heldTable, heldRows, decideHeld, sessionKey, solutionsState, solutionsGate, SOLUTIONS_NEEDED, firstOpen, solutionsNext, tasksOf, taskLine, LOCKED, REFUSED, lockExam, lockName, otherTabLine, examTitle, busy, whileWriting, isWriting, loopSVG, drawLoop, LOOP_AT, offLine, PAGE_STEP, need, checkin, fromCheckin, nameFromCheckin, fill, notOnRoute, keepPasted, pastedOf, nextStep, continueBar, continueAfter, pageBusy, whileBusy, BOARD, loopName, loopMidHTML, NO_PROJECT, DOOR, examsFolderRefusal, openExamsFolder, setExamsFolder, insideFolder, doorRemembers, hereLine, rubricReady, trimBlank, inkBlank, inkMarks, writeFile, done, DB, kind, wrongFolder, permit, bar, sub, isEmptyDir, clear, writeZip, crc32, esc, examStatus, renderStatus, where, project, setProject, dataBand, STEPS, STEP, stepOf, stepPath, itemStep, hereStep, continueStep, stepTarget, panelStages, stageName, hereStage, PAGES };
  if (BROWSER) window.GLW = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
