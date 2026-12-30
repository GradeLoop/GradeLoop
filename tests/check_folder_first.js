// Items 7 and 8 (27 December 2026, way A): a homework's or a lab's prepared folder is chosen at the check-in, once. Its details, the due
// date too, fill the check-in; Bring in opens the same folder; the agreement is signed once. An exam is as before. Invented work only.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(process.env.GL_ROOT || path.join(__dirname, "..")), PORT = 8861, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + String(d).slice(0, 900) + ")")); };
const PREP = path.join(ROOT, "demo", "DEMO101_homework", "prepared"), FILES = {};
for (const f of fs.readdirSync(PREP, { recursive: true })) { const q = path.join(PREP, String(f)); if (fs.statSync(q).isFile()) FILES[String(f).replace(/\\/g, "/")] = fs.readFileSync(q); }
const Q = Object.keys(FILES).find(f => /questions\.md$/.test(f)), withLine = l => FILES[Q].toString("utf8").replace(/\r\n/g, "\n").replace("Term: Winter 2027\n", "Term: Winter 2027\n" + l);
{
  const I = require(path.join(ROOT, "gl_intake.js")), d = l => I.detailsOf({ [Q]: withLine(l), "s.md": "Solution: x\n" }).details;
  check("D1 Due: YYYY-MM-DD is read with title, course and term; without the line the details are as before", d("Due: 2027-01-12\n").due === "2027-01-12" && J(d("")) === J({ title: "Demo Homework 1", course: "DEMO 101", term: "Winter 2027" }), J([d("Due: 2027-01-12\n"), d("")]));
  check("D2 a list mark or bold is read too; what is no such date is not read, and neither is Exam date", d("- **Due:** 2027-01-12\n").due === "2027-01-12" && ["Due: January 12\n", "Due: 2027-02-30\n", "Due: 2027-01-12 at noon\n", "Exam date: 2027-01-12\n"].every(l => !("due" in d(l)) && !("exam date" in d(l))), J(["Due: January 12\n", "Due: 2027-02-30\n", "Exam date: 2027-01-12\n"].map(d)));
  check("D3 no questions file, or two, gives no details", I.detailsOf({ "s.md": "Solution: x\n" }).found === 0 && I.detailsOf({ a: "", "a.md": withLine(""), "b.md": withLine("") }).found === 2 && J(I.detailsOf({ "a.md": withLine(""), "b.md": withLine("") }).details) === "{}");
  const g = I.gate(Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, /\.md$/.test(k) ? (k === Q ? withLine("Due: 2027-01-12\n") : v.toString("utf8")) : new Uint8Array(v)])), { kind: "homework" }), h = I.gate(Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, /\.md$/.test(k) ? v.toString("utf8") : new Uint8Array(v)])), { kind: "homework" });
  check("D4 Bring in's check is the same with the line and without it", J(g.findings) === J(h.findings) && J(g.units) === J(h.units) && g.units.length > 0, J(g.findings));
  const W = "Before you write any file, list every place that asks a student for a name, student ID, email, phone number, address, date of birth or signature, or about their health, family, money or where they live, with a suggested rewording; change nothing until the instructor has ruled on each.", rd = f => fs.readFileSync(path.join(ROOT, "prompts", "stage1", f), "utf8");
  check("D5 the two prompts that write the questions file, and the assignment guide, ask for the list of what is personal before any file is written (1105, item 1b)", rd("GRADELOOP_PROMPT_A_EXAM_v0.17.md").includes("\n" + W + " Put my rulings in the final file (rule 18), not in the exam as written, and do not ask about these lines again under rule 16.\n") && rd("GRADELOOP_PROMPT_S_TO_SPEC_v0.2.md").includes("\n" + W + "\n") && (rd("GRADELOOP_PROMPT_S_TO_SPEC_v0.2.md").match(/signature/g) || []).length === 1 && rd("PREPARING_AN_ASSIGNMENT_FOR_GRADELOOP.md").includes(W));
  { const dir = path.join(ROOT, "prompts", "stage1"), six = fs.readdirSync(dir).filter(f => /^GRADELOOP_PROMPT_[B-G]_/.test(f)).sort(), LINE = 'The work attached may be an exam or an assignment (a homework or a lab). Where these instructions say "exam", they mean either.';
    const text = ["HELP.md", "README.md", "help.html"].map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).concat(fs.readdirSync(dir).filter(f => /\.md$/.test(f)).map(rd)).join("\n"), named = [...new Set(text.match(/GRADELOOP_PROMPT_[A-Z_]+_v\d+\.\d+\.md/g))], list = JSON.parse(fs.readFileSync(path.join(ROOT, "gl_files.json"), "utf8")), ship = JSON.stringify(list);
    check("D6 prompts B to G serve an exam and an assignment, and each says so (E199); nothing tells the reader to read exam as assignment; every prompt named in Help and the guides is there and ships",
      six.length === 6 && six.every(f => rd(f).replace(/\r/g, "").split("\n")[4] === LINE) && !/read ["'\u201c]?exam["'\u201d]? as/i.test(text) && named.length >= 8 && named.every(f => fs.existsSync(path.join(dir, f)) && ship.includes("prompts/stage1/" + f)), JSON.stringify([six, named.filter(f => !fs.existsSync(path.join(dir, f)))])); }
}
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    // the browser's permission: given, or asked for again (window.__ask) as after a restart; and the picker, which counts how often it opens
    await ctx.addInitScript(() => { const asks = () => localStorage.getItem("t99_ask") === "1"; let given = false; FileSystemHandle.prototype.queryPermission = async function () { return asks() && /^prep99/.test(this.name) && !given ? "prompt" : "granted"; }; FileSystemHandle.prototype.requestPermission = async function () { if (localStorage.getItem("t99_deny") === "1") return "denied"; given = true; return "granted"; };
      window.showDirectoryPicker = async () => { localStorage.setItem("t99_picks", String(+(localStorage.getItem("t99_picks") || 0) + 1)); return (await navigator.storage.getDirectory()).getDirectoryHandle(localStorage.getItem("t99_give")); }; });
    const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on("pageerror", e => errs.push(e.message)); await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(500);
    const put = (dir, files) => p.evaluate(async ([dir, files]) => { let r = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true }); for (const [n, x] of files) { const s = n.split("/"); let d = r; for (const y of s.slice(0, -1)) d = await d.getDirectoryHandle(y, { create: true }); const w = await (await d.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(new Uint8Array(x)); await w.close(); } }, [dir, Object.entries(files).map(([k, v]) => [k, [...Buffer.from(v)]])]);
    await put("prep99_due", { ...FILES, [Q]: withLine("Due: 2027-01-12\n") }); await put("prep99_plain", { ...FILES, [Q]: withLine("").replace("Course: DEMO 101\n", "") }); await put("prep99_empty", { "notes.md": "Nothing here.\n" });
    await p.evaluate(async () => GLW.DB.set("exams-parent", await (await navigator.storage.getDirectory()).getDirectoryHandle("exams", { create: true })));
    const store = o => p.evaluate(o => { for (const [k, v] of Object.entries(o)) localStorage.setItem("t99_" + k, v); }, o), picks = () => p.evaluate(() => +(localStorage.getItem("t99_picks") || 0));
    const seen = () => p.evaluate(() => Object.fromEntries(["prepBox", "e_course", "e_term", "e_title", "e_due", "e_folder", "bCreate", "e_solved"].map(i => { const e = document.getElementById(i); return [i, !!(e && e.checkVisibility())]; })));
    const vals = () => p.evaluate(() => ["e_course", "e_term", "e_title", "e_due", "e_folder"].map(i => document.getElementById(i).value)), why = () => p.evaluate(() => document.querySelector("#v-exam [data-next]").nextElementSibling.textContent);
    const reds = () => p.evaluate(() => [...document.querySelectorAll("#v-exam button.need")].filter(e => e.checkVisibility()).map(e => e.id || e.textContent));
    const start = async kind => { await p.goto(B + "GradeLoop_checkin.html?v=" + Math.random() + "#new"); await p.waitForTimeout(600); await p.selectOption("#e_kind", kind); await p.waitForTimeout(150); if (kind !== "exam") await p.evaluate(() => document.getElementById("s_ai_grading").click()); await p.evaluate(() => { C.persona.name = "A. Tester99"; C.persona.chat_assistants = ["Claude"]; go("exam"); }); await p.waitForTimeout(150); };
    const onDisk = nm => p.evaluate(async nm => { try { return JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("exams")).getDirectoryHandle(nm)).getFileHandle("checkin.json")).getFile()).text()); } catch (e) { return null; } }, nm);
    const shot = async t => { if (process.env.GL_SHOTS) await p.screenshot({ path: `${process.env.GL_SHOTS}/${t}.png`, fullPage: true }); };

    // ---- a lab, with every detail and the due date in the file
    await start("lab"); const s0 = await seen(), w0 = await why(), r0 = await reds(); await shot("f1_before");
    check("F1 a lab: the first thing asked is the prepared folder; no course, term, title, due date, folder name or Register before it is read; Next says so", s0.prepBox && !s0.e_course && !s0.e_term && !s0.e_title && !s0.e_due && !s0.e_folder && !s0.bCreate && w0 === "Still to do: Choose your prepared folder" && J(r0) === J(["bPrepared"]), J([s0, w0, r0]));
    await store({ give: "prep99_empty" }); await p.click("#bPrepared"); await p.waitForTimeout(300); const e1 = await p.evaluate(() => document.getElementById("prepMsg").textContent), s1 = await seen();
    check("F2 a folder with no questions file says so, and the page still asks for the folder", /no file with an "Assignment details" section/.test(e1) && !s1.e_course, J([e1, s1]));
    await store({ give: "prep99_due", picks: "0" }); await p.click("#bPrepared"); await p.waitForTimeout(400); const v = await vals(), s2 = await seen(); await shot("f2_after");
    { const n = await p.evaluate(() => { const b = document.getElementById("bPrepared").getBoundingClientRect(), s = document.getElementById("prepName"), r = s.getBoundingClientRect(); return [s.textContent, Math.round(r.left - b.right)]; });
      check("F2b the folder chosen is named beside its button, with \"Folder: \" before it and room between them (E107)", n[0] === "Folder: prep99_due" && n[1] >= 12, JSON.stringify(n)); }
    check("F3 the folder read: course, term, title and due date are filled in, shown to be corrected, and the folder's name is made from them", J(v.slice(0, 4)) === J(["DEMO 101", "Winter 2027", "Demo Homework 1", "2027-01-12"]) && /^DEMO101_/.test(v[4]) && s2.e_course && s2.e_due && s2.bCreate && s2.e_solved, J([v, s2]));
    await p.selectOption("#e_solved", "me"); await p.selectOption("#e_drafted", "me"); await p.click("#bCreate"); await p.waitForTimeout(900); const nm = v[4], c1 = await onDisk(nm), s3 = await seen();
    check("F4 registered: the four are in checkin.json, the due date in exam.due, with no new field; the folder is not asked for again", c1 && J([c1.exam.course, c1.exam.term, c1.exam.title, c1.exam.due]) === J(["DEMO 101", "Winter 2027", "Demo Homework 1", "2027-01-12"]) && !/prep99|prepared-folder/.test(J(c1)) && !s3.prepBox && s3.e_course, J([c1 && c1.exam, s3]));
    await p.evaluate(() => go("agreement")); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById("agree").click()); await p.click("#bSign"); await p.waitForTimeout(1200);
    // ---- Bring in opens the same folder, and the agreement stays signed
    await p.goto(B + "GradeLoop_intake.html"); await p.waitForFunction(() => !document.getElementById("sGate").classList.contains("hide") && !document.getElementById("sGate").hasAttribute("data-gl-busy"), null, { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(500); await shot("f5_bringin");
    const bi = await p.evaluate(async nm => { const h = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("exams")).getDirectoryHandle(nm), n = []; try { for await (const k of (await (await h.getDirectoryHandle("record")).getDirectoryHandle("pre_prepared")).keys()) n.push(k); } catch (e) {} const c = GLC.load(await (await (await h.getFileHandle("checkin.json")).getFile()).text()); return { n: n.sort(), current: await GLC.agreementCurrent(c, GLC.sha256), signed: !!(c.agreement && c.agreement.signed_at), kept: await GLW.DB.get("prepared-folder"), err: document.getElementById("gateList").textContent.slice(0, 200) }; }, nm);
    check("F5 Bring in opens the same folder: chosen once in all, copied whole, the agreement is still the one signed, and the browser no longer keeps a reference to it", (await picks()) === 1 && bi.n.length === new Set(Object.keys(FILES).map(f => f.split("/")[0])).size && bi.current && bi.signed && !bi.kept, J([await picks(), bi]));

    // ---- the course missing, no due date; and the browser asks again at Bring in
    await start("homework"); await store({ give: "prep99_plain", picks: "0" }); await p.click("#bPrepared"); await p.waitForTimeout(400); const v2 = await vals();
    check("F6 what the file does not say is an empty field to fill in; no Due line, no due date", v2[0] === "" && v2[3] === "" && v2[2] === "Demo Homework 1", J(v2));
    await p.fill("#e_course", "DEMO 101"); await p.selectOption("#e_solved", "me"); await p.selectOption("#e_drafted", "me"); const nm2 = await p.inputValue("#e_folder"); await p.click("#bCreate"); await p.waitForTimeout(900); const c2 = await onDisk(nm2);
    check("F7 saved without a due date, as today", c2 && c2.exam.course === "DEMO 101" && !c2.exam.due, J(c2 && c2.exam));
    await store({ ask: "1", deny: "1" }); await p.goto(B + "GradeLoop_intake.html?v=2"); await p.waitForTimeout(1200); const l1 = await p.textContent("#folderPick"), again = async () => { await p.click("#folderPick"); await p.waitForTimeout(700); return p.textContent("#folderPick"); }, l2 = await again();
    check("F8 when the browser asks again: one button, Open and the folder's name; not allowed, the page asks for the folder as before", l1 === "Open prep99_plain" && l2 === "Choose your prepared folder" && (await picks()) === 1, J([l1, l2, await picks()]));
    await store({ deny: "0" }); await p.goto(B + "GradeLoop_intake.html?v=3"); await p.waitForTimeout(1200); await p.click("#folderPick"); await p.waitForFunction(() => !document.getElementById("sGate").classList.contains("hide") && !document.getElementById("sGate").hasAttribute("data-gl-busy"), null, { timeout: 30000 }).catch(() => {});
    check("F9 allowed: it opens, with no second choice", (await picks()) === 1 && await p.evaluate(() => !document.getElementById("sGate").classList.contains("hide")), J(await picks()));
    await store({ ask: "0" });

    // ---- other answers, and an exam
    await start("lab"); await store({ give: "prep99_due" }); await p.click("#bPrepared"); await p.waitForTimeout(300); await p.evaluate(() => startNew()); await p.selectOption("#e_kind", "lab"); await p.evaluate(() => go("exam")); await p.waitForTimeout(150); const s5 = await seen(), v5 = await vals();
    check("F10 a new check-in keeps nothing of the folder chosen before it", s5.prepBox && !s5.e_course && v5[0] === "" && v5[3] === "", J([s5, v5]));
    await start("exam"); await p.selectOption("#e_source", "prepared_folder"); await p.waitForTimeout(150); const s6 = await seen();
    check("F11 an exam is as before: its course, term and title are asked at once, and its folder at Bring in", !s6.prepBox && s6.e_course && s6.e_term && s6.e_title && s6.bCreate && !s6.e_due, J(s6));
    check("F12 no error on any page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e.message); }
  await b.close(); srv.close(); console.log(ok === n ? `PASS: ${n} checks` : `FAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
