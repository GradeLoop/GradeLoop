// A save the browser refuses, on the check-in and on Bring in (orders 1830 and 1852 of 27 December 2026): the page says so beside
// the button, nothing counts as done that was not saved, a save that stops part-way is taken back, and the same button works again.
//   node tests/check_saves_refused.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// Invented work in the browser's private storage; no student. One named file at a time is refused, as on a full disk. Serves this
// folder on http://127.0.0.1:8863, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(process.env.GL_ROOT || path.join(__dirname, "..")), PORT = 8863, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + String(d).slice(0, 1200) + ")")); };
const H = "(a) (5 points)", kit = word => ({
  "hw1_questions.md": `# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# ${word} details\n\nTitle: Work 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n` + [1, 2].map(k => `## Problem ${k}: A stage\n\nA stage is biased at $I_C = 1$ mA.\n\n### ${H}${word === "Exam" ? "" : " [typed]"}\n\nFind the gain.\n\n`).join("") + "END OF FILE\n",
  "hw1_solutions.md": [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("") + "END OF FILE\n",
  "hw1_rubric.md": "Kind: A\n\n" + [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nFinal answer: yes\n\n- (5 pt) the right answer\n\n`).join("") + "END OF FILE\n" });

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    // window.__no: the names of the files that cannot be written, as a pattern; below everything the page adds of its own
    await ctx.addInitScript(() => { window.__pick = []; window.__no = null; const f = FileSystemFileHandle.prototype.createWritable;
      FileSystemFileHandle.prototype.createWritable = async function (...a) { if (window.__no && new RegExp(window.__no).test(this.name)) throw new DOMException("no space", "QuotaExceededError"); return f.apply(this, a); };
      const rm = FileSystemDirectoryHandle.prototype.removeEntry; FileSystemDirectoryHandle.prototype.removeEntry = async function (k, ...a) { if (window.__stay && k === window.__stay) throw new DOMException("in use", "NoModificationAllowedError"); return rm.call(this, k, ...a); };
      window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on("pageerror", e => errs.push(e.message)); await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const no = x => p.evaluate(x => { window.__no = x; }, x), idle = async () => { await p.waitForTimeout(500); await until(() => !document.querySelector("[data-gl-busy]") && !document.body.hasAttribute("data-gl-busy") && (typeof turns === "undefined" || !turns), null, 60000)      /* turns: Bring in's work in hand; Approve marks no part of the page busy until its check begins */; await p.waitForTimeout(500); };
    // what the page says of a refused save, on the screen, in the coordinator's sentence; the word of the work
    const says = (what, again) => p.evaluate(([what, again]) => { const t = document.body.innerText.replace(/\s+/g, " "), i = t.indexOf(`${what}: GradeLoop could not save to the assessment folder (`); return i >= 0 && t.slice(i, i + 400).includes(`). Check that the folder can be written, then ${again}.`); }, [what, again]);
    const quiet = () => p.evaluate(() => !/could not save|could not be saved/.test(document.body.innerText));
    const red = () => p.evaluate(() => [...document.querySelectorAll("button.need")].filter(e => e.checkVisibility() && !e.closest("#glwPanel")).map(e => e.textContent.trim()));
    // every file of a folder with its content; at: a folder, as a path
    const tree = at => p.evaluate(async at => { let d = await navigator.storage.getDirectory(); try { for (const x of at.split("/")) d = await d.getDirectoryHandle(x); } catch (e) { return null; } const o = {}, walk = async (d, pre) => { for await (const [k, h] of d.entries()) if (h.kind === "directory") await walk(h, pre + k + "/"); else o[pre + k] = await (await h.getFile()).text(); }; await walk(d, ""); return o; }, at);
    const same = (a, b) => J(Object.entries(a).sort()) === J(Object.entries(b).sort()), diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);

    // ---------------------------------------------------------------- Bring in
    const make = (nm, FILES, kind) => p.evaluate(async ([nm, FILES, kind]) => { const o = await navigator.storage.getDirectory(), put = async (d, k, t) => { const w = await (await d.getFileHandle(k, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle(nm, { create: true }), c = GLC.blank(); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true }); c.persona.name = "A. Tester99"; c.exam.kind = kind; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.course = "ZZ 999"; c.exam.title = "Work 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true; GLC.settle(c); c.exam.folder_name = nm;
      const sg = { signed_by: "A. Tester99", signed_at: "2026-12-27T19:00:00.000Z" }, html = GLC.agreementHTML(GLC.load(GLC.serialize(c)), sg); c.agreement = { ...sg, sha256: await GLC.sha256(html) }; await put(ex, "agreement.html", html); await put(ex, "checkin.json", JSON.stringify(c, null, 2));
      const pr = await o.getDirectoryHandle(nm + "_prep", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [nm, FILES, kind]);
    const toApprove = async (nm, kind) => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + nm); await p.waitForTimeout(600); await make(nm, kit(kind === "exam" ? "Exam" : "Assignment"), kind); await p.evaluate(k => window.__pick.push(k, k + "_prep"), nm);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
      await p.click("#gateContinue"); await until(() => document.querySelector("#sUnits:not(.hide)")); await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await idle(); };
    const APP = "press Approve the solutions and rubrics again", certs = t => JSON.parse(t["record/certifications.json"] || '{"runs":[]}').runs.length, stepsOf = t => JSON.parse(t["record/steps.json"]).steps.map(x => x.step);

    await toApprove("sr99_hw", "homework"); const t0 = await tree("sr99_hw");
    // the first file, one in the middle, the record itself, and the steps after it: where Approve can stop
    for (const [i, f] of [["1", "^author_input\\.md$"], ["2", "^solutions_approval\\.json$"], ["3", "^exam_record\\.json$"], ["4", "^steps\\.json$"]]) {
      await no(f); await p.click("#intakeApprove"); await idle(); const t = await tree("sr99_hw"), w = await says("Nothing was approved", APP), r = await red(); await no(null);
      check(`A${i} Approve, ${f.replace(/[\\^$]/g, "")} refused: said beside the button, nothing approved, the folder as it was, the button still red`, w && same(t0, t) && J(r) === J(["Approve the solutions and rubrics"]), J([w, diff(t0, t), r]));
    }
    // ---- approved, but its check not recorded
    await no("^certifications\\.json$"); await p.click("#intakeApprove"); await idle(); const t1 = await tree("sr99_hw"), w1 = await says("The check was not recorded", "press Check again"), s1 = await p.textContent("#certSay"), r1 = await red(); await no(null);
    check("C1 approved, its check refused: the approval stands and is recorded once; the check is said not recorded, never Checking; no way on to Who grades yet", w1 && !!t1["record/v1/exam_record.json"] && J(stepsOf(t1).slice(-2)) === J(["approval", "version"]) && !certs(t1) && !/Checking/.test(s1) && !r1.includes("Continue: Who grades") && await p.isHidden("#toWho"), J([w1, stepsOf(t1), certs(t1), s1, r1]));
    await p.click("#certAgain"); await idle(); const t2 = await tree("sr99_hw"), r2 = await red();
    check("C2 Check again then works: recorded, the message gone, Continue: Who grades red", certs(t2) === 1 && stepsOf(t2).at(-1) === "certification" && await quiet() && J(r2) === J(["Continue: Who grades"]), J([certs(t2), stepsOf(t2), r2]));
    for (const [i, f] of [["3", "^certifications\\.json$"], ["4", "^steps\\.json$"]]) {
      await no(f); await p.click("#certAgain"); await idle(); const t = await tree("sr99_hw"), w = await says("The check was not recorded", "press Check again"), s = await p.textContent("#certSay"), r = await red(); await no(null);
      check(`C${i} Check again, ${f.replace(/[\\^$]/g, "")} refused: said, the last recorded check shown, the record as it was`, w && same(t2, t) && /everything is in place/.test(s) && J(r) === J(["Continue: Who grades"]), J([w, diff(t2, t), s, r]));
    }
    await p.click("#certAgain"); await idle();
    // ---- Who grades
    await p.click("#toWho"); await until(() => document.querySelector("#sWho:not(.hide)")); await idle(); await no("^who_grades\\.json$"); await p.click("#whoSave"); await idle();
    const w3 = await says("Who grades was not saved", "press Save who grades again"), r3 = await red(), sd = await p.textContent("#whoSaid"); await no(null); await p.click("#whoSave"); await idle(); const t3 = await tree("sr99_hw");
    check("W1 Save who grades refused: said, not shown as saved, the button still red; pressed again, saved and the message gone", w3 && J(r3) === J(["Save who grades"]) && !/Saved by/.test(sd) && !!t3["record/who_grades.json"] && /^Saved by/.test(await p.textContent("#whoSaid")) && await quiet(), J([w3, r3, sd]));
    // ---- a change after the approval: the version is made, its check is not recorded
    await p.click("#zipUnits", { timeout: 800 }).catch(() => p.evaluate(() => document.getElementById("toUnits").onclick())); await until(() => document.querySelector("#sUnits:not(.hide)")); await idle(); await no("^certifications\\.json$");
    await p.evaluate(() => { const s = document.querySelector('tr[data-unit="1"] select[data-f]'); s.value = [...s.options].map(o => o.value).find(v => v && v !== s.value); s.dispatchEvent(new Event("change", { bubbles: true })); }); await idle(); const u1 = await p.textContent("#unitsSaid"), t4 = await tree("sr99_hw"); await no(null);
    check("V1 a change makes version 2 and its check is refused: the page says so, and never that everything is in place", !!t4["record/v2/exam_record.json"] && /^Version 2 made; its check was not recorded\./.test(u1) && !/everything is in place/.test(u1), u1);

    // ---- an exam: the word for its folder
    await toApprove("sr99_ex", "exam"); await no("^exam_record\\.json$"); await p.click("#intakeApprove"); await idle(); const wx = await says("Nothing was approved", APP, "exam"); await no(null); await p.click("#intakeApprove"); await idle();
    check("A5 on an exam it says assessment folder; pressed again, approved", wx && !!(await tree("sr99_ex"))["record/v1/exam_record.json"] && await quiet(), J([wx, await red()]));

    // ---- stopped part-way, and version 1's record cannot be taken away again: approved is what the folder says, so all of it stays, and the steps follow with the next save
    await toApprove("sr99_st", "homework"); await no("^steps\\.json$"); await p.evaluate(() => { window.__stay = "v1"; }); await p.click("#intakeApprove"); await idle(); const t6 = await tree("sr99_st"), no6 = await p.evaluate(() => /Nothing was approved/.test(document.body.innerText)), said6 = await quiet(); await no(null); await p.evaluate(() => { window.__stay = null; });
    const need = ["solutions_approval.json", "author/author_input.md", "grading/rubric/q00.json", "grading/rubric/q01.json", "record/v1/exam_record.json"], gone = need.filter(k => !t6[k]);
    await p.click("#certAgain"); await idle(); const t7 = await tree("sr99_st"), r7 = await red();
    check("A6 Approve refused at the steps, and version 1 cannot be removed: every file of it stays, the page never says nothing was approved, and says a save failed; Check again then passes and the steps are complete", !gone.length && !no6 && !said6 && J(stepsOf(t7).slice(-3)) === J(["approval", "version", "certification"]) && certs(t7) === 1 && JSON.parse(t7["record/certifications.json"]).runs[0].ok && J(r7) === J(["Continue: Who grades"]) && await quiet(), J([gone, no6, said6, stepsOf(t7), certs(t7), r7]));

    // ---- the same, but the page is closed before anything more is saved: opened again, the steps are made from version 1's own record, once
    await toApprove("sr99_cl", "homework"); await no("^(steps|certifications)\\.json$"); await p.evaluate(() => { window.__stay = "v1"; }); await p.click("#intakeApprove"); await idle(); const c0 = stepsOf(await tree("sr99_cl"));
    const reopen = async () => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + Math.random()); await p.waitForTimeout(600); await p.evaluate(() => window.__pick.push("sr99_cl")); await p.click("[data-choose]"); await until(() => document.querySelector("#sApprove:not(.hide)")); await idle(); return tree("sr99_cl"); };
    const c1 = await reopen(), c2 = await reopen(), q1 = JSON.parse(c1["record/steps.json"]).steps, rv = JSON.parse(c1["record/v1/exam_record.json"]), ap = q1.find(x => x.step === "approval") || {}, vs = q1.find(x => x.step === "version") || {}, fp = await p.evaluate(r => GLI.versionFingerprint(r), rv);
    check("A7 the page closed before the steps were saved: opened again, both are there once, with the name and the time of the approval; opened once more, nothing is written", J(c0) === J(["gate"]) && J(stepsOf(c1)) === J(["gate", "approval", "version"]) && ap.by === "A. Tester99" && ap.at === rv.approval.at && ap.version === 1 && ap.result === "approved" && vs.at === rv.approval.at && vs.result === fp && J(ap.made_by) === J(rv.made_by) && same(c1, c2), J([c0, stepsOf(c1), ap, vs, diff(c1, c2)]));

    // ---------------------------------------------------------------- the check-in
    await p.evaluate(async () => GLW.DB.set("exams-parent", await (await navigator.storage.getDirectory()).getDirectoryHandle("exams99", { create: true })));
    await p.goto(B + "GradeLoop_checkin.html?v=1#new"); await p.waitForTimeout(700); await p.selectOption("#e_kind", "exam"); await p.evaluate(() => { C.persona.name = "A. Tester99"; C.persona.chat_assistants = ["Claude", "ChatGPT"]; go("exam"); }); await p.waitForTimeout(200);
    for (const [i, v] of [["e_course", "ZZ 999"], ["e_term", "Winter 2027"], ["e_title", "Midterm 1"], ["e_folder", "ZZ999_mt1"]]) await p.evaluate(([i, v]) => { const e = document.getElementById(i); e.value = v; for (const t of ["input", "change"]) e.dispatchEvent(new Event(t, { bubbles: true })); }, [i, v]);
    await no("^checkin\\.json$"); await p.click("#bCreate"); await idle(); const m1 = await p.textContent("#eCreateMsg"), e1 = await tree("exams99/ZZ999_mt1"); await no(null); await p.click("#bCreate"); await idle(); const e2 = await tree("exams99/ZZ999_mt1"), m2 = await p.textContent("#eCreateMsg");
    check("R1 Register refused: said, and no half-made folder is left; the same name then works", !!m1.trim() && e1 === null && !!e2 && !!e2["checkin.json"] && !m2.trim(), J([m1, e1 && Object.keys(e1), e2 && Object.keys(e2), m2]));
    // ---- the answers of a page
    await no("^checkin\\.json$"); const ok1 = await p.evaluate(() => save()), w5 = await says("Your answers were not saved", "try again", "exam"); await no(null);
    check("N1 a page's answers refused: said, and the page does not go on", ok1 === false && w5 && (await p.evaluate(() => save())) === true, J([ok1, w5]));
    // ---- the agreement
    const sign = async () => { await p.evaluate(() => go("agreement")); await p.waitForTimeout(500); await p.evaluate(() => { const a = document.getElementById("agree"); if (!a.checked) a.click(); }); await p.evaluate(() => document.getElementById("bSign").onclick()); await idle(); }, label = async () => (await p.textContent("#bSign")).trim(), mem = () => p.evaluate(() => C.agreement && C.agreement.signed_at || null), view = () => p.evaluate(() => view);
    const e3 = await tree("exams99/ZZ999_mt1");
    for (const [i, f] of [["1", "^agreement\\.html$"], ["2", "^checkin\\.json$"]]) {
      await no(f); await sign(); const w = await says("Nothing was signed", `press ${await label()} again`, "exam"), t = await tree("exams99/ZZ999_mt1"), a = await mem(), v = await view(); await no(null);
      check(`G${i} Sign, ${f.replace(/[\\^$]/g, "")} refused: said beside the button, not signed on the page nor in the folder`, w && same(e3, t) && a === null && v === "agreement", J([w, diff(e3, t), a, v]));
    }
    await sign(); const e4 = await tree("exams99/ZZ999_mt1"), a4 = await mem(); check("G3 signed again, with saving allowed: signed in both, and the message gone", !!e4["agreement.html"] && !!a4 && JSON.parse(e4["checkin.json"]).agreement.signed_at === a4 && await quiet(), J([a4, Object.keys(e4), await view()]));
    // ---- signed, an answer changed, and signing again refused: the earlier agreement is still the one kept
    await p.evaluate(async () => { C.persona.name = "B. Tester99"; await save(); }); const e5 = await tree("exams99/ZZ999_mt1"); await no("^checkin\\.json$"); await sign(); const w6 = await says("Nothing was signed", `press ${await label()} again`, "exam"), e6 = await tree("exams99/ZZ999_mt1"), a6 = await mem(); await no(null);
    check("G4 signing again after a change refused: the earlier agreement is back in its place, and the page names no new one", w6 && e6["agreement.html"] === e5["agreement.html"] && e6["checkin.json"] === e5["checkin.json"] && a6 === a4, J([w6, diff(e5, e6), a4, a6]));
    check("E1 no uncaught error on any page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e.stack); }
  await b.close(); srv.close();
  console.log(ok === n ? `PASS: ${n} checks` : `FAIL: ${ok} of ${n} checks`); process.exitCode = ok === n ? 0 : 1;
})();
