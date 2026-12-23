// A change to a certified exam is never lost, never mixed and never recorded wrongly, however soon the next button is pressed
// (F14), and a version whose check never ran can be gone on with (F15).
//
//   node tests/check_version_changes.js     (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print, the intake route (docs/INTAKE_INTERFACE.md, sections 4.1, 4.2 and 7). Invented exam folders in the
// browser's private storage (tests/intake_fixture.js, its rubric made kind B and its stated total taken out, so that a points
// change can pass the check), removed at the end. The buttons are pressed in the same instant as the change: no wait.
// Serves this folder on http://127.0.0.1:8819, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const { folder } = require("./intake_fixture.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8819, B = `http://127.0.0.1:${PORT}/`;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + String(d).slice(0, 900) + ")")); };
const files = folder();
files["ZZ999_exam.md"] = files["ZZ999_exam.md"].replace(" The total number of points is 30.", "");
files["ZZ999_rubric.md"] = files["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Rubric kind: B (subtract from the unit's points).\n\nA unit's score never goes below zero.")
  .replace(/((?:^- \(\d+ pts?\) .*\n)+)/gm, m => "Deductions:\n" + m.replace(/^- \((\d+) pts?\) (.*)$/gm, "- \u2212$1: missing: $2"));
const B64 = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Buffer.from(v).toString("base64")]));

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  const errs = [], away = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => {
      window.__pick = [];
      window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      const H = globalThis.FileSystemHandle && FileSystemHandle.prototype;
      if (H) { H.queryPermission = async () => "granted"; H.requestPermission = async () => "granted"; }
      // window.__hold(name): "never" (the page is closed before this write), "fail", or a delay in ms
      if (!globalThis.FileSystemFileHandle) return;   // a blank page has no file system
      const o = FileSystemFileHandle.prototype.createWritable;
      FileSystemFileHandle.prototype.createWritable = async function (...a) { const h = window.__hold && window.__hold(this.name);
        if (h === "never") { window.__held = this.name; await new Promise(() => {}); } if (h === "fail") throw new DOMException("held for the test", "QuotaExceededError");
        if (h) await new Promise(r => setTimeout(r, h)); return o.apply(this, a); };
    });
    // the folder bar's own opening of a folder, so that another exam can be opened in the same instant as a change
    await ctx.addInitScript(() => { let g; Object.defineProperty(window, "GLW", { configurable: true, get: () => g, set: v => { g = v; const bar = v.bar; v.bar = (el, o) => { window.__openOther = async nm => o.onOpen(await (await navigator.storage.getDirectory()).getDirectoryHandle(nm), "exam"); return bar(el, o); }; } }); });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000);
    p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    await p.route(u => !u.href.startsWith(B), r => { away.push(r.request().url()); r.abort(); });
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await p.evaluate(fn, arg)) return true; } catch (e) { /* the page is moving on */ } await p.waitForTimeout(100); } return false; };
    const screen = s => until(s => document.querySelector(`section[data-gl-screen="intake-${s}"]:not(.hide)`), s);
    const text = async (ex, rel) => p.evaluate(async ([ex, rel]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(ex); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x);
      return await (await (await d.getFileHandle(q.at(-1))).getFile()).text(); } catch (e) { return null; } }, [ex, rel]);
    const json = async (ex, rel) => { const t = await text(ex, rel); return t ? JSON.parse(t) : null; };
    const versions = async ex => { const out = []; for (let k = 1; ; k++) { const v = await json(ex, `record/v${k}/exam_record.json`); if (!v) return out; out.push(v); } };
    const lastRun = async ex => ((await json(ex, "record/certifications.json")) || { runs: [] }).runs.at(-1) || {};
    const still = async ex => { let was = ""; for (let i = 0; i < 100; i++) { const now = (await text(ex, "record/steps.json")) + (await text(ex, "record/certifications.json")) + (await versions(ex)).length; if (now === was) return; was = now; await p.waitForTimeout(1200); } };
    const open = async ex => { await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(500); await p.evaluate(e => { window.__pick.push(e); }, ex); await p.click("[data-choose]"); };
    const make = ex => p.evaluate(async ([ex, B64]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, path, data) => { const q = path.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      for (const nm of [ex, ex + "_prep"]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(ex, { create: true }); for (const s of ["author", "scans", "classlist"]) await d.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; Object.assign(c.exam, { source: "prepared_folder", kind: "exam", course: "ZZ 999", title: "Quiz", term: "Fall 2026", folder_name: ex }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 }); c.privacy.level = "custom"; c.privacy.check_questions = false; await put(d, "checkin.json", GLC.serialize(c, { now: new Date() }));
      const pr = await o.getDirectoryHandle(ex + "_prep", { create: true }); for (const [k, v] of Object.entries(B64)) await put(pr, k, Uint8Array.from(atob(v), ch => ch.charCodeAt(0))); }, [ex, B64]);
    // an exam certified as version 1, on its answer units
    const certified = async ex => {
      await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(400); await make(ex); await open(ex); await screen("folder");
      await p.evaluate(e => { window.__pick.push(e); }, ex + "_prep"); await p.click("#folderPick"); await p.waitForSelector("#gateContinue:not(.hide)"); await p.click("#gateContinue"); await screen("units");
      await p.click("#unitsContinue"); await screen("approve"); await p.fill("#solvedBy", "A. Tester99"); await p.fill("#draftedBy", "A. Tester99"); await p.click("#intakeApprove");
      await p.waitForSelector("#toWho:not(.hide)"); await still(ex); await p.click("#toUnits"); await screen("units"); };
    // a change as the page sees one, and the next button in the same instant
    const press = (chg, then) => p.evaluate(([chg, then]) => { for (const [u, f, v] of chg) { const e = document.querySelector(`tr[data-unit="${u}"] [data-f="${f}"]`); if (e.type === "checkbox") e.checked = v; else e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); }
      if (then) document.querySelector(then).click(); }, [chg, then]);
    const agrees = vs => vs.slice(1).every((v, i) => v.changes.length && v.changes.every(c => { const m = c.field.match(/^units\[(\d+)\]\.(\w+)$/); return m && v.units[+m[1]][m[2]] === c.to && vs[i].units[+m[1]][m[2]] === c.from; }));
    const brief = (vs, run) => JSON.stringify([vs.map(v => [v.version, v.units.map(u => [u.points, u.space_cm, u.arrives, u.ai]), v.changes.map(c => [c.field, c.from, c.to])]), run.version, run.ok, (run.checks || []).filter(c => !c.ok).map(c => c.code)]);

    let vs, run;
    // each part stands alone: one that cannot be driven to its end is a failure of its own, and the next still runs
    const part = async fn => { try { await fn(); } catch (e) { check("this part ran to its end", false, (e.message || String(e)).split("\n")[0]); } };
    // --- F14: each field, changed on a certified version 1, Continue at once
    await part(async () => {
    for (const [f, v, want, nm] of [["ai", false, false, "the AI tick, on to off"], ["points", "5", 5, "the points, 4 to 5"], ["arrives", "typed", "typed", "how the answer arrives, handwritten to typed"], ["space_cm", "7", 7, "the answer space, 10 to 7 cm"]]) {
      const ex = "vc99_" + f; await certified(ex); await press([[0, f, v]], "#unitsContinue"); await screen("approve"); await still(ex);
      const vs = await versions(ex), run = await lastRun(ex);
      check(`F14 ${nm}, then Continue with no wait: version 2 holds the new value, its changes agree, it passes its check, and no other version is made`,
        vs.length === 2 && vs[1].units[0][f] === want && vs[0].units[0][f] !== want && agrees(vs) && run.version === 2 && run.ok, brief(vs, run));
      if (f === "ai") check("F14 after Continue, the solutions and rubrics screen shows version 2's own check, and the answer units show the tick off",
        await p.isVisible("#toWho") && await p.evaluate(() => GLI.last.version.version) === 2 && (await p.click("#toUnits"), await screen("units")) && !(await p.isChecked('tr[data-unit="0"] [data-f="ai"]')));
    }
    });

    // --- two and more changes in the same instant
    await part(async () => {
    const E2 = "vc99_two"; await certified(E2); await press([[0, "ai", false], [1, "space_cm", "8"], [2, "arrives", "image"]], "#unitsContinue"); await screen("approve"); await still(E2);
    vs = await versions(E2); run = await lastRun(E2);
    check("F14 three changes in the same instant, then Continue: a version for each, each holding only its own change and the ones before it; the last holds all, an image unit's AI tick off with it",
      vs.length === 4 && agrees(vs) && !vs[3].units[0].ai && vs[3].units[1].space_cm === 8 && vs[3].units[2].arrives === "image" && !vs[3].units[2].ai && vs[1].units[1].space_cm === 10 && run.version === 4 && run.ok, brief(vs, run));
    });

    // --- the page's own Continue, to the next step
    await part(async () => {
    const E3 = "vc99_next"; await certified(E3); await p.waitForSelector("#stepNext"); await press([[0, "ai", false]], "#stepNext");
    await until(() => !/GradeLoop_intake/.test(location.pathname)); await p.waitForTimeout(500); vs = await versions(E3); run = await lastRun(E3);
    check("F14 a change, then the page's Continue at once: the page goes on to the next step only when version 2 holds the change and has passed its check", !/GradeLoop_intake/.test(p.url()) && vs.length === 2 && !vs[1].units[0].ai && run.version === 2 && run.ok, p.url() + " " + brief(vs, run));
    });

    // --- the second case: Continue while the new version is half written, and the page closed there
    await part(async () => {
    const E4 = "vc99_half"; await certified(E4);
    await p.evaluate(() => { window.__hold = nm => /^q\d+\.json$/.test(nm) ? 500 : 0; }); await press([[0, "ai", false]], null);
    await until(async ex => { try { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(ex)).getDirectoryHandle("grading")).getDirectoryHandle("rubric"); return JSON.parse(await (await (await d.getFileHandle("q00.json")).getFile()).text()).exam_record.version === 2; } catch (e) { return false; } }, E4);
    await p.evaluate(() => document.querySelector("#unitsContinue").click()); await screen("approve"); await still(E4); vs = await versions(E4); run = await lastRun(E4);
    check("F14 second case, Continue while the new version is half written: no version records a rubric change that did not happen; version 2 holds the change and passes",
      vs.length === 2 && !vs[1].units[0].ai && !vs.some(v => v.changes.some(c => /rubric/.test(c.field))) && run.version === 2 && run.ok, brief(vs, run));
    await p.click("#toUnits"); await screen("units"); await p.evaluate(() => { window.__hold = nm => nm === "q01.json" ? "never" : 0; }); await press([[1, "space_cm", "9"]], null);
    await until(() => window.__held === "q01.json"); await open(E4); await screen("approve"); await still(E4); vs = await versions(E4);
    check("F14 second case, the page closed while a version is half written, then the exam opened again: no version is made, so none records a rubric change", vs.length === 2, brief(vs, await lastRun(E4)));
    });

    // --- a change that cannot be kept is said, and Continue does not pass over it
    await part(async () => {
    const E5 = "vc99_fail"; await certified(E5); const e5 = errs.length;
    await p.evaluate(() => { window.__hold = nm => nm === "exam_record.json" ? "fail" : 0; }); await press([[0, "ai", false]], "#unitsContinue");
    await until(() => /did not keep your last change/.test(document.getElementById("unitsSaid").textContent)); await p.waitForTimeout(500);
    check("F14 a change whose version cannot be written: the page says it was not kept, stays on the answer units after Continue, and shows the tick as the record has it",
      /did not keep your last change/.test(await p.textContent("#unitsSaid")) && await p.isVisible("#unitsBody") && await p.isChecked('tr[data-unit="0"] [data-f="ai"]') && (await versions(E5)).length === 1 && errs.length === e5, (await p.textContent("#unitsSaid")) + errs.slice(e5));
    await p.evaluate(() => { window.__hold = null; }); await press([[0, "ai", false]], "#unitsContinue"); await screen("approve"); await still(E5); vs = await versions(E5); run = await lastRun(E5);
    check("F14 the same change made again once the folder can be written: version 2 holds it and passes", vs.length === 2 && !vs[1].units[0].ai && run.version === 2 && run.ok, brief(vs, run));

    await p.click("#toUnits"); await screen("units"); await p.evaluate(() => { window.__held = null; window.__hold = nm => nm === "exam_record.json" ? "never" : 0; }); await press([[1, "ai", false]], null);
    await until(() => window.__held === "exam_record.json"); const cut = await text(E5, "record/v3/exam_record.json"); await open(E5); const opened = await screen("approve"); await still(E5); vs = await versions(E5);
    check("F15 the page closed while the version's record itself is being written (an empty file is left): the exam opens again at version 2, and version 3's empty record is gone", cut === "" && opened && vs.length === 2 && await text(E5, "record/v3/exam_record.json") === null, JSON.stringify([cut, opened]) + brief(vs, await lastRun(E5)));
    await p.click("#toUnits"); await screen("units"); await press([[1, "ai", false]], "#unitsContinue"); await screen("approve"); await still(E5); vs = await versions(E5); run = await lastRun(E5);
    check("F15 a change then makes version 3, which passes", vs.length === 3 && !vs[2].units[1].ai && run.version === 3 && run.ok, brief(vs, run));
    });

    // --- a value being typed while an earlier change is made into a version
    await part(async () => {
    const E6 = "vc99_type"; await certified(E6); await press([[0, "ai", false]], null);
    await p.click('tr[data-unit="1"] [data-f="space_cm"]'); await p.keyboard.press("Control+A"); await p.keyboard.type("12");
    await until(() => /Version 2 made and checked/.test(document.getElementById("unitsSaid").textContent)); await p.waitForTimeout(300);
    const typed = await p.inputValue('tr[data-unit="1"] [data-f="space_cm"]'); await p.keyboard.press("Tab"); await p.waitForTimeout(100); await still(E6); vs = await versions(E6);
    check("F14 a value being typed while version 2 is made is not wiped, and becomes version 3", typed === "12" && vs.length === 3 && vs[2].units[1].space_cm === 12 && agrees(vs), typed + " " + brief(vs, await lastRun(E6)));
    });

    // --- another exam folder opened while a change is being made into a version
    await part(async () => {
    const E7 = "vc99_other", E8 = "vc99_first"; await certified(E7); const o7 = JSON.stringify(await versions(E7)); await certified(E8);
    await p.evaluate(async ex => { const f = document.querySelector('tr[data-unit="0"] [data-f="ai"]'); f.checked = false; f.dispatchEvent(new Event("change", { bubbles: true })); await window.__openOther(ex); }, E7);
    await still(E8); await still(E7); vs = await versions(E8);
    check("F14 a change is written to its own exam folder: version 2 there, and nothing in another folder", vs.length === 2 && !vs[1].units[0].ai && JSON.stringify(await versions(E7)) === o7, brief(vs, await lastRun(E8)));
    });

    // --- GradeLoop's own check, on planted copies of a good version 2
    await part(async () => {
    const planted = await p.evaluate(async ex => {
      const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(ex), all = {};
      const walk = async (d, pre) => { for await (const [nm, e] of d.entries()) if (e.kind === "directory") await walk(e, pre + nm + "/"); else all[pre + nm] = new Uint8Array(await (await e.getFile()).arrayBuffer()); }; await walk(root, "");
      const R = "record/v2/exam_record.json", dec = x => JSON.parse(new TextDecoder().decode(x));
      const run = async fn => { const f = { ...all }, r = dec(f[R]); fn(r, f); f[R] = JSON.stringify(r); const c = await GLI.certify(f, 2); return [c.checks.filter(x => !x.ok).map(x => x.code).join(","), c.checks.filter(x => !x.ok).map(x => x.text).join(" ")]; };
      return { good: await run(() => {}), old: await run(r => { r.units[0].ai = true; }), silent: await run(r => { r.units[1].arrives = "typed"; }), none: await run(r => { r.changes = []; }), from: await run(r => { r.changes[0].from = false; }),
        rubric: await run(r => { r.changes.push({ field: "grading/rubric/q00.json", from: "x", to: "y", by: "A. Tester99", at: "2026-12-22T19:00:00Z" }); }), alone: await run((r, f) => { r.units[0].ai = true; delete f["record/v1/exam_record.json"]; }) }; }, "vc99_ai");
    check("F14 the version check passes a good version 2, and fails, as changes-mismatch alone, one that holds the old value while its changes say the new (with version 1 at hand or not), one with a change its record does not name, one with its changes left out, one with a wrong value before, and one that records a rubric change that did not happen",
      planted.good[0] === "" && ["old", "silent", "none", "from", "rubric", "alone"].every(k => planted[k][0] === "changes-mismatch"), JSON.stringify(planted));
    check("F14 its words name the unit and what disagrees", /1\(a\), whether the AI may read it: the record says it was changed to no, but this version holds yes/.test(planted.old[1]) && /1\(a\), its rubric: the record says it was changed, and it was not/.test(planted.rubric[1]), planted.old[1] + planted.rubric[1]);
    });

    // --- F15: the page closed after a version is written and before it is checked
    await part(async () => {
    const closeUnchecked = async (ex, k) => { await p.evaluate(() => { window.__held = null; window.__hold = nm => nm === "certifications.json" ? "never" : 0; }); await press([[0, "space_cm", k === 2 ? "7" : "6"]], null); await until(() => window.__held === "certifications.json"); await open(ex); await screen("approve"); await p.waitForTimeout(1500); };
    const E9 = "vc99_unchecked"; await certified(E9); await closeUnchecked(E9, 2);
    const shown = await p.evaluate(() => ({ say: document.getElementById("certSay").textContent, main: [...document.querySelectorAll('section[data-gl-screen="intake-approve"] [data-gl-primary]')].filter(e => e.getClientRects().length).map(e => e.id + ":" + e.textContent).join(","), zip: !document.getElementById("toZip").classList.contains("hide") }));
    check("F15 a version written and not checked, the exam opened again: the page says version 2 was not checked; the main button is Check it now; Change the answer units is there; the zip is not offered; nothing was checked unasked",
      /Version 2 was made, but GradeLoop has not checked it/.test(shown.say) && shown.main === "certAgain:Check it now" && !shown.zip && await p.isVisible("#toUnits") && (await lastRun(E9)).version === 1, JSON.stringify(shown));
    if (await p.isVisible("#certAgain")) { await p.click("#certAgain"); await p.waitForSelector("#toWho:not(.hide)"); await still(E9); }
    run = await lastRun(E9); check("F15 Check it now: version 2 is checked and passes, and the zip is offered; the button reads Check again", run.version === 2 && run.ok && await p.isVisible("#toWho") && await p.textContent("#certAgain") === "Check again", JSON.stringify(run));
    if (await p.isVisible("#toUnits")) { await p.click("#toUnits"); await screen("units"); await closeUnchecked(E9, 3); }
    if (await p.isVisible("#toUnits")) { await p.click("#toUnits"); await screen("units"); await press([[1, "ai", false]], "#unitsContinue"); await screen("approve"); await still(E9); }
    vs = await versions(E9); run = await lastRun(E9);
    check("F15 the other way on, Change the answer units: the next version is made from the unchecked one, holds both changes, and passes", vs.length === 4 && vs[3].units[0].space_cm === 6 && !vs[3].units[1].ai && agrees(vs) && run.version === 4 && run.ok, brief(vs, run));
    });

    await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), all = []; for await (const nm of o.keys()) if (nm.startsWith("vc99_")) all.push(nm); for (const nm of all) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} });
    check("no page error, and nothing sent off this computer", !errs.length && !away.length, [...errs, ...away].join(" | "));
  } catch (e) { check("the run finished", false, e.stack || e.message); }
  finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"} (${ok} of ${n} checks)`); process.exit(ok === n ? 0 : 1);
})();
