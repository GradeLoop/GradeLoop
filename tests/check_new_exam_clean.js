// N34 (27 December 2026): a new check-in holds nothing of the check-in this window had open before, also when that one was still being
// saved, signed or opened. Slow writes are made here by holding back each file's close. Invented work only.
// GL_ROOT=<another build's folder> runs the same checks on that build.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(process.env.GL_ROOT || path.join(__dirname, "..")), PORT = 8858, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext(); await ctx.addInitScript(() => { FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(500);
    await p.evaluate(async () => { const o = await (await navigator.storage.getDirectory()).getDirectoryHandle("exams", { create: true }); await GLW.DB.set("exams-parent", o);
      for (const [name, title] of [["zz99_first", "First Final"], ["zz99_second", "Second Final"]]) { const c = GLC.blank(); Object.assign(c.exam, { kind: "exam", source: "prepared_folder", course: "ZZ 999", title, term: "Winter 2027", folder_name: name, solved_by: { who: "me" }, drafted_by: { who: "me" } }); Object.assign(c.exam.printing, { students: 5, extra_copies: 1 }); c.persona.name = "A. Tester99"; c.persona.chat_assistants = ["Claude", "Gemini"];
        const h = await o.getDirectoryHandle(name, { create: true }), w = await (await h.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(GLC.serialize(c)); await w.close(); } });
    // the window has just finished another check-in; doing: what it is still doing when Check in an assessment starts, with Start from None
    const run = async doing => {
      await p.goto(B + "GradeLoop_checkin.html?v=" + Math.random() + "#exams"); await p.waitForTimeout(500);
      return p.evaluate(async doing => {
        const o = await (await navigator.storage.getDirectory()).getDirectoryHandle("exams"), at = async n => ({ name: n, h: await o.getDirectoryHandle(n) }), wait = t => new Promise(r => setTimeout(r, t)), W = FileSystemWritableFileStream.prototype, close = W.close;
        await openExam(await at("zz99_first")); let now; const writing = new Promise(r => now = r);
        W.close = async function () { now(); await wait(700); return close.call(this); };
        if (doing === "save") { C.exam.term = "Spring 2027"; save(); await writing; }
        if (doing === "sign") { document.getElementById("agree").checked = true; document.getElementById("bSign").onclick(); await writing; }
        if (doing === "open") openExam(await at("zz99_second"));
        if (doing === "other") { C.exam.term = "Fall 2027"; save(); openExam(await at("zz99_second")); await wait(2500); W.close = close; const f = async n => JSON.parse(await (await (await (await at(n)).h.getFileHandle("checkin.json")).getFile()).text()).exam; const a = await f("zz99_first"), z = await f("zz99_second"); return [C.exam.title, C.exam.term, dir.name, a.title, a.term, z.title, z.term]; }
        startNew(); await wait(2500); const v0 = view; W.close = close;
        const s = document.getElementById("startFrom"); s.value = ""; await applyStartFrom(); C.exam.kind = "exam"; fill(); go("exam"); await wait(200);
        const disk = JSON.parse(await (await (await (await at("zz99_first")).h.getFileHandle("checkin.json")).getFile()).text());
        return { C: [C.exam.course, C.exam.title, C.exam.term, C.exam.folder_name, C.exam.printing.students, !!C.agreement], shown: ["e_course", "e_title", "e_term", "e_folder"].map(i => document.getElementById(i).value), dir: dir && dir.name, mode, v0, disk: [disk.exam.title, disk.exam.term, !!disk.agreement] };
      }, doing); };
    const clean = r => J(r.C) === J(["", "", "", "", null, false]) && J(r.shown) === J(["", "", "", ""]) && r.dir === null && r.mode === "new" && r.v0 === "services";
    let r = await run("nothing"); check("C1 a new exam, Start from None, after another check-in in this window: no course, title, term or folder", clean(r), J(r));
    r = await run("save"); check("C2 the same while the other check-in is still being saved; its save is finished in its own folder", clean(r) && J(r.disk) === J(["First Final", "Spring 2027", false]), J(r));
    r = await run("sign"); check("C3 the same while the other agreement is still being signed; it is signed in its own folder", clean(r) && r.disk[2] === true, J(r));
    r = await run("open"); check("C4 the same while another exam is still being opened", clean(r), J(r));
    r = await run("other"); check("C5 another exam opened during a save: each folder keeps its own answers, and the page shows the one opened", J(r) === J(["Second Final", "Winter 2027", "zz99_second", "First Final", "Fall 2027", "Second Final", "Winter 2027"]), J(r));
    // N35: an earlier exam with "One copy of the class list" off is chosen, then Start fresh, with the page's own Next
    await p.goto(B + "GradeLoop_checkin.html?v=" + Math.random() + "#exams"); await p.waitForTimeout(500);
    r = await p.evaluate(async () => {
      const o = await (await navigator.storage.getDirectory()).getDirectoryHandle("exams"), wait = t => new Promise(r => setTimeout(r, t)), $ = i => document.getElementById(i), c = GLC.blank();
      Object.assign(c.exam, { kind: "exam", source: "author", course: "ZZ 999", title: "Third Final", term: "Winter 2027", folder_name: "zz99_third" }); c.persona.name = "A. Tester99"; c.persona.chat_assistants = ["Claude"];
      c.privacy.level = "custom"; c.privacy.one_class_list = false; c.privacy.keep_scans = false; Object.assign(c.exam.page2, { scratch_page: false });
      const h = await o.getDirectoryHandle("zz99_third", { create: true }), w = await (await h.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(GLC.serialize(c)); await w.close();
      const set = (i, v) => { $(i).value = v; $(i).dispatchEvent(new Event("input", { bubbles: true })); $(i).dispatchEvent(new Event("change", { bubbles: true })); };
      const next = async () => { document.querySelector("#v-services [data-next]").click(); await wait(500); return { view, text: JSON.stringify(C), level: C.privacy.level, all: GLC.blank().privacy && Object.values(C.privacy).every(x => x === "maximum" || x === true), from: C.started_from && C.started_from.exam_folder, file: !!examFile }; };
      const begin = async () => { await listExams(); startNew(); set("e_kind", "exam"); await wait(100); };
      await begin(); const never = await next();
      await begin(); set("startFrom", String(earlier.findIndex(x => x.name === "zz99_third"))); const took = await next();
      examFile = new File(["x"], "old.pdf"); ui.fileChosen = true;
      go("services"); set("startFrom", ""); const fresh = await next();
      return { never, took, fresh, same: never.text === fresh.text }; });
    check("N35a the earlier exam's answers are taken when it is chosen (so the next check means something)", r.took.view !== "services" && r.took.level === "custom" && r.took.from === "zz99_third", J([r.took.view, r.took.level, r.took.from]));
    check("N35b then Start fresh: student privacy at Maximum, every protection on, no started_from, no exam file", r.fresh.view !== "services" && r.fresh.level === "maximum" && r.fresh.all && r.fresh.from === null && !r.fresh.file, J([r.fresh.view, r.fresh.level, r.fresh.all, r.fresh.from, r.fresh.file]));
    check("N35c every answer is the same as in a check-in that never chose an earlier exam", r.same, r.never.text + " | " + r.fresh.text);
    check("C6 no error on the page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e.message.slice(0, 600)); }
  await b.close(); srv.close(); console.log(ok === n ? `PASS: ${n} checks` : `FAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
