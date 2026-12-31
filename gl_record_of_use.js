// GradeLoop: the record of use, and the bug-report summary made from it.
//
// Step: 4 AI assistance, and Finishing an exam (6 Return). Invariants: 1, 2 and 7. The record of use is the instructor's
// readable account of what GradeLoop sent, when, and to which service, and of every sign-off. It is built on demand,
// from what GradeLoop already records in the assessment folder, into record_of_use.html in the assessment folder, and it stays on
// the instructor's computer. GradeLoop reports to the instructor, and to no one else: it sends the record nowhere.
//
// The bug-report summary is the one part meant to leave the computer, copied by the instructor into a bug report.
// It is built ONLY from the fields named in SUMMARY_FIELDS below: GradeLoop's version, the browser, and per run the
// step, settings, counts, timings and error messages (with numbers and email addresses masked). Everything else the
// record knows (answers, AI replies, names, booklet numbers, the assessment folder's name and paths) is left out because it
// is not on the list, not because it was looked for. To add a field to the summary, add it to SUMMARY_FIELDS.
//
// What the record is built from, in the assessment folder:
//   grading\ai\log\*.jsonl         the AI assistance step's call log: a "run" line per run, one line per call, an "error" line
//                                  per failed call (logs from 1.0.0 have the calls only: their held-back count says so)
//   author\content_approval.json   Author's content approval;  exam\approval.json  Print's approval
//   exam\question_check.json       the question check's sign-off (from 1.1)
//   checkin.json                   the check-in: when it was saved and by whom, the privacy level, each protection that
//                                  is off, the agreement signed (the summary carries these without any name)
//
// Runs in the browser (window.GLR) and in Node (module.exports), unchanged; no outside library.
"use strict";
(function (root) {
  // The only fields the bug-report summary may hold. "about" is GradeLoop and the browser; "run" is each AI assistance run.
  const SUMMARY_FIELDS = {
    about: ["gradeloop_version", "browser", "page", "screen", "made_at", "runs"],
    run: ["step", "service", "model", "name_check", "runs_per_answer", "started_at", "duration_seconds",
          "answers_sent", "calls", "calls_failed", "held_back", "kept_out", "error_messages"],
    checkin: ["checkin_saved_at", "privacy_level", "protections_off", "agreement_signed_at"],
  };

  // The check-in's four protections (checkin.json, privacy), and the one rule for which are on: Maximum turns every
  // protection on, and a homework or lab keeps the question check and Check for names on. gl_checkin.js uses the same rule, from here. The protection for pages the local model was unsure of
  // (hold_unsure) is gone: no code carried it out (André Knoesen, 20:47); a check-in that still carries it is read and the key ignored.
  // So is ai_keeps_nothing (E110): GradeLoop tells what an AI provider keeps and polices nothing; a stored value is read by nothing.
  const PROTECTIONS = [
    ["check_questions", "Check the questions"], ["names_check", "Look for names in answers"],
    ["one_class_list", "One copy of the class list"],
    ["keep_scans", "Keep full scans safe for grade challenges"],
  ];
  // a homework or a lab has no scans: that protection has its own name there, on the pages (gl_workspace.js, the table of words) and in the record (27 December 2026, 06:40)
  const nameFor = exam => ([k, l]) => k === "keep_scans" && exam && exam.kind && exam.kind !== "exam" ? "Keep the files students handed in safe for grade challenges" : l;
  const LOCKED = ["check_questions", "names_check"], work = exam => !!exam && (root.GLW || require("./gl_workspace.js")).isOnline({ exam });
  function protectionsOn(privacy, exam) {
    const p = privacy || {}, on = {}, locked = work(exam) ? LOCKED : [];
    for (const [k] of PROTECTIONS) on[k] = p.level === "maximum" || locked.includes(k) || p[k] !== false;
    return on;
  }
  // A time GradeLoop keeps as "2026-12-15T19:02:31-08:00", written for people: "Tuesday 15 December 2026, 7:02 PM", in
  // the time zone it was written in (the check-in's rule 13; the signed agreement's words rest on it). A time kept in UTC, "...Z", is shown
  // in this computer's time zone, not with its hours as they stand (order of 27 December 2026, 16:42). Anything else is returned as it is.
  function humanDate(t) {
    const z = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(t || "")) ? new Date(t) : null, p = n => String(n).padStart(2, "0");
    if (z && !isNaN(z)) t = `${z.getFullYear()}-${p(z.getMonth() + 1)}-${p(z.getDate())}T${p(z.getHours())}:${p(z.getMinutes())}`;
    const m = String(t || "").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/); if (!m) return String(t || "");
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])), h = +m[4];
    return `${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getUTCDay()]} ${+m[3]} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][+m[2] - 1]} ${m[1]}, ${h % 12 || 12}:${m[5]} ${h < 12 ? "AM" : "PM"}`;
  }
  // The record's check-in fields, from the check-in as the pages read it (GLW.checkin; null when the exam has none). What was on is
  // protectionsOn's answer, the one the pages use: a check-in that says Maximum has all four on, and a homework or lab has the
  // question check and Check for names on, whatever is stored for them (E121, E155, E157). The level is Maximum when all four are on,
  // and Custom when one is off. file: checkin.json as it stands on disk; a protection switched off there and on here is named in
  // kept_on, for the record only (the summary's list of fields is closed).
  // AI off (E167), and no AI run in the record: Check for names was not made, and is not counted among the protections on.
  function checkinFacts(c, file = c, ran = false) {
    if (!c || typeof c !== "object") return null;
    const p = c.privacy || {}, on = protectionsOn(p, c.exam), a = c.agreement || null, fmt = !!(c.services && c.services.format_only), noNames = !!c.services && !ran && (root.GLW || require("./gl_workspace.js")).aiOff(c), made = PROTECTIONS.filter(([k]) => k !== "names_check" || !noNames), off = made.filter(([k]) => !on[k]).map(nameFor(c.exam)), said = (file && file.privacy) || {};
    return { checkin_saved_at: c.saved_at || "", checkin_saved_by: c.saved_by || "",
      privacy_level: fmt || !PROTECTIONS.some(([k]) => k in p) ? "" : off.length ? "custom" : "maximum", protections_off: fmt ? [] : off,
      names_not_made: !fmt && noNames, kept_on: fmt ? [] : made.filter(([k]) => on[k] && said[k] === false).map(nameFor(c.exam)),
      agreement_signed_at: a ? a.signed_at || "" : "", agreement_signed_by: a ? a.signed_by || "" : "" };
  }

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const parseLines = text => String(text || "").split("\n").map(l => l.trim()).filter(Boolean)
    .map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);

  // An error message, for the summary: booklet numbers, every run of three or more digits, and email addresses masked.
  function mask(message, booklets) {
    let m = String(message || "");
    for (const b of [...booklets].sort((x, y) => String(y).length - String(x).length)) if (b) m = m.split(String(b)).join("[booklet]");
    return m.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]").replace(/\d{3,}/g, "[number]").slice(0, 200);
  }

  // Everything the record knows, as facts. logs: [{ name, text }]; the approvals as parsed JSON (or null).
  function facts({ logs = [], contentApproval = null, approval = null, questionCheck = null, bringIn = null, solutionsApproval = null, checkin = null, checkinFile = checkin, bedrockChecklist = null, whoGrades = null, examCode = "", version = "", browser = "", madeAt = "" }) {
    const runs = logs.slice().sort((a, b) => a.name.localeCompare(b.name)).map(log => {
      const lines = parseLines(log.text), head = lines.find(l => l.type === "run") || null;
      const calls = lines.filter(l => !l.type), errors = lines.filter(l => l.type === "error");
      const times = lines.map(l => l.time).filter(Boolean).sort();
      const first = head || calls[0] || errors[0] || {};
      const byQuestion = {};
      for (const c of calls) (byQuestion[c.question] ||= new Set()).add(String(c.exam_number));
      const booklets = new Set([...calls, ...errors].map(c => String(c.exam_number)).filter(x => x && x !== "undefined"));
      return {
        // on the summary list
        step: first.step || (log.name.match(/_(read|suggest)\.jsonl$/) || [])[1] || "unknown",
        service: first.service || "", model: first.model || "", name_check: first.name_check || "",
        runs_per_answer: head ? head.runs : Math.max(1, ...calls.map(c => +c.run || 1)),
        started_at: times[0] || "", duration_seconds: times.length > 1 ? Math.round((Date.parse(times[times.length - 1]) - Date.parse(times[0])) / 1000) : 0,
        answers_sent: Object.values(byQuestion).reduce((n, s) => n + s.size, 0), calls: calls.length, calls_failed: errors.length,
        held_back: head ? head.held_back : "not recorded (a log from GradeLoop 1.0.0)", kept_out: head ? head.kept_out : "not recorded (a log from GradeLoop 1.0.0)",
        error_messages: [...new Set(errors.map(e => (e.status ? `HTTP ${e.status}: ` : "") + mask(e.error, booklets)))],
        // the record's own: never in the summary
        log_file: log.name, endpoint: first.endpoint || "",
        booklets_by_question: Object.fromEntries(Object.entries(byQuestion).map(([q, s]) => [q, [...s].sort()])),
        errors: errors.map(e => ({ question: e.question, exam_number: e.exam_number, status: e.status || null, error: e.error })),
        text_sent: calls.map(c => c.text_sent).filter(Boolean), replies: calls.map(c => c.reply).filter(Boolean),
      };
    });
    const signoffs = [];
    if (contentApproval) signoffs.push({ what: "Author: content approved", by: contentApproval.approved_by, at: contentApproval.approved_at, detail: `${contentApproval.pages || "?"} pages, ${contentApproval.answer_boxes || "?"} answer boxes` });
    if (bringIn && bringIn.questions && bringIn.questions.ok) signoffs.push({ what: "Questions checked at Bring in", by: bringIn.questions.checked_by, at: bringIn.questions.checked_at, detail: "by GradeLoop's rules; no question asks for personal information" });      // E166
    if (questionCheck) signoffs.push({ what: "Questions checked and signed off", by: questionCheck.signed_by, at: questionCheck.signed_at,
      detail: (questionCheck.questions || []).filter(q => q.decision !== "no flag").map(q => `${q.label}: ${q.decision || "no decision"}`).join("; ") || "no question flagged" });
    if (approval) signoffs.push({ what: "Print: print file approved", by: approval.approved_by, at: approval.approved_at, detail: `${approval.booklets || "?"} booklets, ${approval.print_file || ""}` });
    // the solutions and rubrics, approved once for the whole exam (addendum 18; rulings register E2)
    if (solutionsApproval) signoffs.push({ what: "Grade: solutions and rubrics approved, the whole exam at once", by: solutionsApproval.approved_by, at: solutionsApproval.approved_at,
      detail: `${(solutionsApproval.questions || []).length} questions${solutionsApproval.before_exam ? ", before the exam was given" : ", after the exam was scanned in"}` });
    for (const x of (solutionsApproval && solutionsApproval.after_edits) || [])     // E14: a question edited after it, approved again or not
      signoffs.push({ what: `Grade: ${x.question}'s rubric ${x.status === "approved" ? "approved again, after an edit" : "edited, no longer approved"}`, by: x.by, at: x.at, detail: "" });
    // an assessment folder where 1.4's AI assistance recorded the instructor's confirmation of the Bedrock setup keeps its line (E110); nothing writes one now
    const bedrock = bedrockChecklist && Array.isArray(bedrockChecklist.points) && bedrockChecklist.points.length === 5
      ? `Bedrock setup confirmed by ${bedrockChecklist.by}, ${humanDate(bedrockChecklist.at)}: five points.` : "";
    // what assistant graders see, as chosen under Who grades (E106); nothing when no plan is on record, or nobody was asked
    const w = whoGrades, V = w && w.saved && w.applies ? root.GLW || require("./gl_workspace.js") : null;
    const graderView = !V ? "" : !V.assistants(w).length ? "Assistant graders: none." : w.view ? `What assistant graders see: ${V.viewSaid(w.view)}, chosen by ${w.chosen_by} on ${humanDate(w.chosen_at)}.` : "";
    return { about: { gradeloop_version: version, browser, made_at: madeAt, runs: runs.length, exam_code: examCode }, runs, signoffs, bedrock, graderView, checkin: checkinFacts(checkin, checkinFile, runs.length > 0) };
  }

  // The bug-report summary: only SUMMARY_FIELDS, in order, one "field: value" per line.
  function bugSummary(f) {
    const value = v => Array.isArray(v) ? (v.length ? v.join(" | ") : "none") : String(v ?? "");
    const lines = ["GradeLoop bug-report summary (no answers, no AI replies, no names, no booklet numbers)"];
    for (const k of SUMMARY_FIELDS.about) if (k in f.about) lines.push(`${k}: ${value(f.about[k])}`);
    f.runs.forEach((r, i) => { lines.push(`run ${i + 1}`); for (const k of SUMMARY_FIELDS.run) lines.push(`  ${k}: ${value(r[k])}`); });
    if (f.checkin) { lines.push("check-in"); for (const k of SUMMARY_FIELDS.checkin) lines.push(`  ${k}: ${value(f.checkin[k])}`); }
    return lines.join("\n");
  }

  // record_of_use.html: a page with no script and no outside link, readable in any browser, offline.
  function recordHTML(f) {
    const runRows = f.runs.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.started_at.replace("T", " ").replace(/\.\d+Z$|Z$/, " UTC"))}</td><td>${esc(r.step === "read" ? "Read (OCR)" : r.step === "suggest" ? "Suggest (AI assistance)" : r.step)}</td>
      <td>${esc(r.service)}<br><span class="m">${esc(r.model)}</span></td><td>${r.answers_sent}</td><td>${r.calls}</td><td>${esc(r.held_back)}</td><td>${r.calls_failed}</td></tr>
      <tr><td></td><td colspan="7"><span class="m">Answers sent, by question and booklet number:</span> ${Object.entries(r.booklets_by_question).map(([q, b]) => `<b>${esc(q)}</b>: ${b.map(esc).join(", ")}`).join("; ") || "none"}
      ${r.errors.length ? `<br><span class="m">Errors:</span> ${r.errors.map(e => `${esc(e.question)} ${esc(e.exam_number)}: ${esc(e.error)}`).join("; ")}` : ""}
      <br><span class="m">Check for names: ${esc(r.name_check || "not recorded")}; answers kept out by you: ${esc(r.kept_out)}; call log: grading\\ai\\log\\${esc(r.log_file)}</span></td></tr>`).join("");
    const signRows = f.signoffs.map(s => `<tr><td>${esc(s.what)}</td><td>${esc(s.by)}</td><td>${esc(String(s.at || "").replace("T", " ").replace(/\.\d+Z$|Z$/, " UTC"))}</td><td>${esc(s.detail)}</td></tr>`).join("");
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>GradeLoop record of use${f.about.exam_code ? ": " + esc(f.about.exam_code) : ""}</title>
<style>body{font:15px/1.5 Arial,sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#1d1d1f}h1{font-size:21px}h2{font-size:17px;margin-top:26px}
table{border-collapse:collapse;width:100%;font-size:14px}th,td{border-bottom:1px solid #ddd;padding:5px 7px;text-align:left;vertical-align:top}.m{color:#555}
.note{background:#f5f6f8;border-left:4px solid #022851;padding:8px 12px}pre{background:#f5f6f8;padding:10px;white-space:pre-wrap;font-size:13px}</style></head><body>
<h1>GradeLoop record of use${f.about.exam_code ? ": " + esc(f.about.exam_code) : ""}</h1>
<p class="note">This record is yours. GradeLoop reports to you, and to no one else: the record stays on this computer, in the assessment folder, and GradeLoop sends it nowhere. It holds booklet numbers, so keep it with the assessment folder. Made ${esc(String(f.about.made_at).replace("T", " ").replace(/\.\d+Z$|Z$/, " UTC"))} by GradeLoop ${esc(f.about.gradeloop_version)}, from the files GradeLoop keeps in the assessment folder.</p>
<h2>What GradeLoop sent to an AI provider</h2>
${f.runs.length ? `<table><thead><tr><th>Run</th><th>Started</th><th>Step</th><th>AI provider and model</th><th>Answers sent</th><th>Calls</th><th>Held back by Check for names</th><th>Failed calls</th></tr></thead><tbody>${runRows}</tbody></table>`
  : "<p>Nothing: AI assistance has not sent anything from this assessment folder.</p>"}
${f.bedrock ? `<p id="bedrockLine">${esc(f.bedrock)}</p>` : ""}
${f.graderView ? `<p id="graderViewLine">${esc(f.graderView)}</p>` : ""}
<p class="m">Each call carried the prompt, the question as printed, and one answer (for a handwritten homework or lab, the writing area of each of its pages) with no name, ID or booklet number on it or sent with it. The booklet numbers above are from GradeLoop's own log on this computer.</p>
${f.checkin ? `<h2>Check-in</h2>
<table><tbody><tr><td>Check-in saved</td><td>${esc(humanDate(f.checkin.checkin_saved_at))}${f.checkin.checkin_saved_by ? ", by " + esc(f.checkin.checkin_saved_by) : ""}</td></tr>
<tr><td>Privacy level</td><td>${esc(f.checkin.privacy_level || "not set (format only)")}</td></tr>
<tr><td>Protections off</td><td>${f.checkin.protections_off.length ? f.checkin.protections_off.map(esc).join("; ") : f.checkin.names_not_made ? "None." : "None. Every protection is on."}${f.checkin.names_not_made ? "<br>Check for names: not made, because no AI provider is used." : ""}${f.checkin.kept_on.length ? `<br>The check-in's file had these switched off; GradeLoop kept them on: ${f.checkin.kept_on.map(esc).join("; ")}.` : ""}</td></tr>
<tr><td>Agreement signed</td><td>${f.checkin.agreement_signed_at ? esc(humanDate(f.checkin.agreement_signed_at)) + (f.checkin.agreement_signed_by ? ", by " + esc(f.checkin.agreement_signed_by) : "") : "not signed"}</td></tr></tbody></table>` : ""}
<h2>Sign-offs</h2>
${f.signoffs.length ? `<table><thead><tr><th>What</th><th>By</th><th>When</th><th>Detail</th></tr></thead><tbody>${signRows}</tbody></table>` : "<p>None recorded yet.</p>"}
<h2>For a bug report</h2>
<p class="m">The text below holds no answers, no AI replies, no names and no booklet numbers. It is what <b>Report a problem</b> copies; paste it into a bug report if you wish.</p>
<pre>${esc(bugSummary(f))}</pre>
</body></html>
`;
  }

  // ------------------------------------------------------------------ in the browser: the buttons, and the files
  async function readAll(examFolder) {
    const json = async (dir, name) => { try { return JSON.parse(await (await (await dir.getFileHandle(name)).getFile()).text()); } catch (e) { return null; } };
    const sub = async (dir, ...names) => { try { for (const n of names) dir = await dir.getDirectoryHandle(n); return dir; } catch (e) { return null; } };
    const logs = [], logDir = await sub(examFolder, "grading", "ai", "log");
    if (logDir) for await (const [n, h] of logDir.entries()) if (h.kind === "file" && /\.jsonl$/i.test(n)) logs.push({ name: n, text: await (await h.getFile()).text() });
    const author = await sub(examFolder, "author"), exam = await sub(examFolder, "exam");
    const ex = exam && await json(exam, "exam.json");
    // the check-in through GLW.checkin, the one reader (design phase 2, rule 1; addendum 13, L4), never the file itself
    return { logs, checkin: await root.GLW.checkin(examFolder), checkinFile: await root.GLW.checkin(examFolder, true), contentApproval: author && await json(author, "content_approval.json"), approval: exam && await json(exam, "approval.json"),
      questionCheck: exam && await json(exam, "question_check.json"), solutionsApproval: await json(examFolder, "solutions_approval.json"), examCode: ex && ex.code || "",
      whoGrades: await root.GLW.whoGrades(examFolder), bringIn: await (async () => { const r = await sub(examFolder, "record"); return r && await json(r, "gate.json"); })(),
      bedrockChecklist: await (async () => { const d = await sub(examFolder, "grading", "ai"); return d && await json(d, "bedrock_checklist.json"); })(),
      intake: !!(await sub(examFolder, "record", "pre_prepared")), givenBack: await (async () => { const r = await sub(examFolder, "record"); return r && await json(r, "given_back.json"); })() };
  }
  const pageVersion = () => (root.GL_VERSION ? `${root.GL_VERSION.version} (${root.GL_VERSION.date})` : "unknown");   // gl_version.js, the one place

  async function build(dir, more = {}) {
    const all = dir ? await readAll(dir) : {}, f = facts({ ...all, version: pageVersion(), browser: navigator.userAgent, madeAt: new Date().toISOString() });
    Object.assign(f.about, more); return { f };
  }
  // write(dir): record_of_use.html, written by GradeLoop itself each time the returns are made and when the exam is ticked
  // as finished, over the one before (E208). Nothing is asked and nothing opens.
  async function write(dir, log = () => {}) {
    const { f } = await build(dir), w = await (await dir.getFileHandle("record_of_use.html", { create: true })).createWritable(); await w.write(recordHTML(f)); await w.close();
    log("record of use written: record_of_use.html"); return f;
  }

  // Report a problem, on every page (E209, E219): asked in the page, never in a browser dialog, on two screens. The first says that
  // reports are public; the second gives the steps on GitHub, and only its last button copies the summary (SUMMARY_FIELDS, with the
  // page and its screen, both fixed words of GradeLoop) and opens the issue page, to which nothing is sent. Cancel puts the page back.
  // The person pastes. The control is the last item of the footer, at its right end, on every page.
  const ISSUES = "https://github.com/GradeLoop/GradeLoop/issues/new";
  function screenNow() {
    const seen = [...document.querySelectorAll("[data-gl-screen]")].filter(x => x.getClientRects().length && !x.closest("#glwPanel")).map(x => x.getAttribute("data-gl-screen"));
    return { page: location.pathname.split("/").pop() || "index.html", screen: [...new Set(seen)].join(", ") || "none" };
  }
  function report() {
    const at = document.querySelector("footer"); if (!at || document.getElementById("glReport")) return;
    const b = document.createElement("button"); b.type = "button"; b.id = "glReport"; b.className = "quiet"; b.textContent = "Report a problem"; b.setAttribute("aria-expanded", "false");
    const words = document.createElement("span"); words.append(...at.childNodes); at.append(words, b); at.classList.add("withreport");
    const line = document.createElement("div"); line.id = "glReportSaid"; line.setAttribute("role", "status"); at.after(line);      // there from the start, so that a screen reader reads what is put in it
    let box = null;
    const close = () => { if (box) box.remove(); box = null; b.setAttribute("aria-expanded", "false"); b.focus({ preventScroll: true }); };
    document.addEventListener("click", () => { line.textContent = ""; }, true);      // read, then gone with the next press
    b.onclick = () => {
      if (box) return close();
      const now = screenNow();      // read before the question is drawn
      box = document.createElement("div"); box.id = "glReportBox"; box.setAttribute("role", "alertdialog"); box.setAttribute("aria-labelledby", "glReportAsk"); box.setAttribute("aria-describedby", "glReportWhat glReportSafe");
      box.tabIndex = -1; box.innerHTML = `<p><b id="glReportAsk">Report a problem to GradeLoop?</b> <span id="glReportWhat">Reports go on GradeLoop's public GitHub page, where anyone can read them.</span></p>
        <p><button type="button" id="glReportYes">Yes, report a problem</button> <button type="button" class="quiet" id="glReportNo">Cancel</button></p>`;
      box.onkeydown = e => { if (e.key === "Escape") { e.preventDefault(); close(); } };
      at.after(box); b.setAttribute("aria-expanded", "true");
      box.querySelector("#glReportNo").onclick = close;
      box.querySelector("#glReportYes").onclick = () => {
        box.innerHTML = `<p><b id="glReportAsk">On GitHub:</b></p>
          <ol id="glReportWhat"><li>Sign in. A free GitHub account is needed.</li><li>Paste the summary with Ctrl+V (Cmd+V on a Mac), and say in words what you did, what you expected and what you saw.</li><li>Name no student, and attach nothing from a real exam.</li></ol>
          <p id="glReportSafe">A security or privacy problem? Do not post it. Use <a href="https://github.com/GradeLoop/GradeLoop/security/advisories/new" target="_blank" rel="noopener noreferrer">Report a vulnerability</a> on GradeLoop's GitHub Security tab, which only the maintainer sees.</p>
          <p><button type="button" id="glReportGo">Copy the summary and open GitHub</button> <button type="button" class="quiet" id="glReportNo">Cancel</button></p>`;
        box.querySelector("#glReportNo").onclick = close; box.querySelector("#glReportGo").onclick = e => { if (e.detail < 2) go(); };      // the second half of a double press on Yes is not a press here, and gl_workspace.js keeps the cursor where it is
        box.focus();      // on the steps, not on the button: they are read out, and Enter pressed twice opens nothing
      };
      const go = async () => {
        let dir = null, r; try { dir = root.GLW && root.GLW.openFolder ? await root.GLW.openFolder() : null; r = await build(dir, now); } catch (e) { r = await build(null, now); }
        const t = bugSummary(r.f); let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { ok = false; }
        window.open(ISSUES, "_blank", "noopener,noreferrer");
        if (ok) { close(); line.textContent = "Summary copied. GradeLoop's issue page opens in a new tab: paste it, and describe the problem in words. Attach nothing from a real exam."; return; }
        box.innerHTML = `<p id="glReportRefused" tabindex="-1"><b>The browser did not allow copying.</b> Copy this summary into GradeLoop's issue page, which opens in a new tab, and describe the problem in words. Attach nothing from a real exam.</p>
          <textarea readonly rows="8" aria-label="The summary for your bug report"></textarea><p><button type="button" class="quiet" id="glReportNo">Close</button></p>`;
        box.querySelector("textarea").value = t; box.querySelector("#glReportNo").onclick = close; box.querySelector("#glReportRefused").focus();
      };
      box.querySelector("#glReportYes").focus();
    };
  }

  const GLR = { SUMMARY_FIELDS, PROTECTIONS, protectionsOn, checkinFacts, humanDate, mask, facts, bugSummary, recordHTML, readAll, write, report };
  if (typeof document !== "undefined") { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", report); else report(); }
  if (typeof module !== "undefined" && module.exports) module.exports = GLR; else root.GLR = GLR;
})(typeof window !== "undefined" ? window : globalThis);
