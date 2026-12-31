// Bring in's last screens after André Knoesen's recorded run of 27 December 2026 (R9, R11, R13): one next step, in red, named the
// same in the text, the button, the steps line and Where am I?; and Unsure.md, which the fast route hands back, stops nothing.
//   node tests/check_bring_in_next.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// An invented homework and an invented exam, in the browser's private storage; no student. Serves this folder on
// http://127.0.0.1:8839, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8839, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
// an invented homework of two problems; ask: the words of the second
const H = "(a) (5 points)", kit = (ask, instr = "") => ({
  "hw1_questions.md": `# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n${instr ? `# Instructions\n\n${instr}\n\n` : ""}## Problem 1: A stage\n\nA stage is biased at $I_C = 1$ mA.\n\n### ${H} [typed]\n\nFind the gain.\n\n## Problem 2: A report\n\nYou measured the stage in the lab.\n\n### ${H} [typed]\n\n${ask}\n\nEND OF FILE\n`,
  "hw1_solutions.md": [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("") + "END OF FILE\n",
  "hw1_rubric.md": "Kind: A\n\n" + [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nFinal answer: yes\n\n- (5 pt) the right answer\n\n`).join("") + "END OF FILE\n" });

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("canceled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    const make = (kind, FILES) => p.evaluate(async ([FILES, kind, KIND]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle(kind, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "homework"; 
      if (KIND) { c.exam.kind = KIND.kind; c.privacy.check_questions = KIND.check; } c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true;
      GLC.settle(c); c.exam.folder_name = kind;
      { const sg = { signed_by: "A. Tester99", signed_at: "2026-12-27T19:00:00.000Z" }, html = GLC.agreementHTML(GLC.load(GLC.serialize(c)), sg); c.agreement = { ...(c.agreement || {}), ...sg, sha256: await GLC.sha256(html) }; await put(ex, "agreement.html", html); }
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hw99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, kind, KIND]);
    let KIND = null;      // null: a homework
    await p.addInitScript(() => { const every = window.setInterval; window.setInterval = (f, ms, ...a) => ms === 6000 ? 0 : every(f, ms, ...a); });
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const bring = async (kind, FILES, old = false) =>      // old: brought in and approved with a GradeLoop that did not ask this on Bring in
      { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind, FILES); if (old) await p.evaluate(() => { QC.askedAtBringIn = () => ""; QC.mayNotInstruct = () => false; }); await p.evaluate(k => window.__pick.push(k, "hw99_prepared"), kind);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await gateDone(); };
    const codes = () => p.evaluate(() => [...document.querySelectorAll("#gateList li[data-kind=stop]")].map(li => li.dataset.code).join());
    // what a person sees now: the red buttons, the text's instruction, the steps line
    const see = () => p.evaluate(() => { const v = e => !!e && e.checkVisibility(), t = q => { const e = document.querySelector(q); return v(e) ? e.textContent.trim() : null; }; return { red: [...document.querySelectorAll("button.need, a.need")].filter(e => v(e) && !e.closest("#glwPanel")).map(e => e.textContent.trim()), say: t("#zipDo"), now: t("#taskNow"), after: t("#taskStrip .next"), go: (document.getElementById("glwGo") || {}).textContent || "",
      ways: [...document.querySelectorAll("a, button")].filter(e => v(e) && !e.closest("#glwPanel") && !e.closest("svg") && /Publish|Proof/.test(e.textContent)).map(e => e.textContent.trim()) }; });
    const UNSURE = "# Unsure list\n\n| # | Where | What the AI did | Why the AI was unsure | Instructor's action |\n|---|---|---|---|---|\n| 1 | Problem 1(a) | Solution: worked by the AI | Final answer: yes | Approve, or type the correct answer |\n\n## Problem 1\n\n### (a) (5 points)\n\nSolution: written by the AI.\n\nFinal answer: yes\n\n## Problem 2\n\n### (a) (5 points)\n\nSolution: written by the AI.\n\nFinal answer: yes\n\nEND OF FILE\n";
    const run = async (f, FILES, w) => {
      await bring(f, { ...FILES, "Unsure.md": UNSURE });
      const g = await p.evaluate(() => ({ stops: document.querySelectorAll("#gateList li[data-kind=stop]").length, list: document.getElementById("gateList").textContent, line: document.getElementById("rolesLine").textContent }));
      check(`U1 ${w.kind}: a folder with Unsure.md in it stops on nothing, and the page says what the file is`, !g.stops && g.list.includes("Unsure.md: the Unsure list (kept, not used).") && /Unsure\.md: the Unsure list \(kept, not used\)/.test(g.line), J(g));
      await p.click("#gateContinue"); await until(() => document.querySelector("#sUnits:not(.hide)")); await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.click("#intakeApprove"); await until(() => /everything is in place/.test(document.getElementById("certSay").textContent)); await p.waitForTimeout(700);
      const a = await see(); check(`S1 ${w.kind}: approved: only Continue: Who grades is red`, J(a.red) === J(["Continue: Who grades"]), a.red);
      await p.click("#toWho"); await until(() => document.querySelector("#sWho:not(.hide)")); await p.waitForTimeout(500); const b1 = await see(); await p.click("#whoSave"); await until(() => /^Saved by /.test(document.getElementById("whoSaid").textContent)); await p.waitForTimeout(700); const b2 = await see();
      check(`S2 ${w.kind}: on Who grades, only Save who grades is red; saved, only Continue: ${w.zip} is, and the steps line names it too (R11, R13)`, J(b1.red) === J(["Save who grades"]) && /^Now: Who grades/.test(b1.now) && J(b2.red) === J([`Continue: ${w.zip}`]) && b2.now === `Now: ${w.zip}`, J([b1, b2]));
      await p.click("#toZip"); await until(() => document.querySelector("#sZip:not(.hide)")); await p.waitForTimeout(700); const c1 = await see(), save = `Save ${w.zip[0].toLowerCase() + w.zip.slice(1)}`;
      check(`S3 ${w.kind}: on the zip step only ${save} is red; the text says to press it, the steps line names this step, and there is one way to ${w.next}`, J(c1.red) === J([save]) && c1.say === `Press ${save}.` && c1.now === `Now: ${w.zip}` && c1.after.startsWith(w.next) && J(c1.ways) === J([`Continue: ${w.next}`]), J(c1));
      if (process.env.GL_SHOT) await p.screenshot({ path: process.env.GL_SHOT + f + "_1.png" });
      // a double press on Continue: Your exam's zip never opens the file chooser under it; a chooser closed with nothing chosen is said (30 December, 16:52)
      const opens = []; const seen = () => opens.push(1); p.on("filechooser", seen); await p.evaluate(() => { document.getElementById("zipPick").click = function () { window.__chooser = (window.__chooser || 0) + 1; }; });
      const twice = async gap => { await p.evaluate(() => inTurn(openWho)); await p.waitForSelector("#toZip:not(.hide)"); await p.waitForTimeout(250); await p.locator("#toZip").scrollIntoViewIfNeeded(); const r = await p.locator("#toZip").boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.mouse.move(x, y); await p.mouse.down({ clickCount: 1 }); await p.mouse.up({ clickCount: 1 }); await p.waitForTimeout(gap); const under = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), b = e && e.closest("button"); return b ? b.textContent : ""; }, [x, y]); await p.mouse.down({ clickCount: 2 }); await p.mouse.up({ clickCount: 2 }); await p.waitForTimeout(120); return under; };
      const under = [await twice(60), await twice(200)], chose = await p.evaluate(() => window.__chooser || 0); await p.click("[data-zip-pick]:visible"); const one = await p.evaluate(() => { const n = window.__chooser; document.getElementById("zipPick").dispatchEvent(new Event("cancel")); const t = document.getElementById("zipSaid").textContent; delete document.getElementById("zipPick").click; return [n, t]; }); p.off("filechooser", seen);
      check(`S3c ${w.kind}: the second half of a double press on Continue is no press on Choose a zip, which stands under it; one press there still opens the chooser, and closed with nothing chosen the page says so`, under.every(u => /^Choose a zip/.test(u)) && chose === 0 && one[0] === 1 && /^No zip was chosen\. To save your (exam|assignment)'s zip, press Save your \1's zip\.$/.test(one[1]), J([under, chose, one]));
      // a press answers at once, also while an earlier step on the page still runs, and one that is dropped says so (30 December, 16:20)
      const quiet = await p.evaluate(async () => { const said = () => document.getElementById("zipSaid").textContent, b = document.getElementById("zipSave"), real = root, out = []; let free; inTurn(() => new Promise(r => { free = r; }));
        b.click(); b.click(); await new Promise(r => setTimeout(r, 300)); out.push(said()); root = { name: "another" }; free(); await new Promise(r => setTimeout(r, 300)); root = real; out.push(said()); return out; });
      check(`S3a ${w.kind}: pressed while an earlier step still runs, the page answers at once; a press that is dropped says the zip was not saved`, quiet[0] === "Writing the zip, then checking it before it is given." && /^The zip was not saved\. Press Save your (exam|assignment)'s zip again\.$/.test(quiet[1]), J(quiet));
      const lone = await p.evaluate(() => [...document.querySelectorAll("button")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === "visible" && /Save your (exam|assignment)'s zip/.test(e.textContent)).map(e => e.id));
      const dl = p.waitForEvent("download", { timeout: 20000 }); await p.click("#zipSave"); const got = (await dl).suggestedFilename(); await until(() => /^Saved: /.test(document.getElementById("zipSaid").textContent)); await p.waitForTimeout(700); const c2 = await see(), said = await p.textContent("#zipSaid");
      check(`S3b ${w.kind}: one button only is named Save the zip, and pressed it gives the file and says where it is (30 December)`, J(lone) === J(["zipSave"]) && said === `Saved: ${got}. It is in your downloads.`, J([lone, got, said]));
      check(`S4 ${w.kind}: the zip saved: only Continue: ${w.next} is red, in the text, the button and Where am I?`, J(c2.red) === J([`Continue: ${w.next}`]) && c2.say === `Press Continue: ${w.next}.` && J(c2.ways) === J([`Continue: ${w.next}`]) && c2.go === `Continue: ${w.next}`, J(c2));
      await until(w => (document.querySelector("#glwPanel .glw-nextline .glw-on") || {}).textContent === `(next: ${w})`, w.next, 1500);      // at once: the panel's own redraw, every 6 seconds, is off in this test
      const nx = await p.evaluate(() => (document.querySelector("#glwPanel .glw-nextline .glw-on") || {}).textContent); check(`S4b ${w.kind}: Where am I? names the next step as the button does`, nx === `(next: ${w.next})`, nx);
      if (process.env.GL_SHOT) await p.screenshot({ path: process.env.GL_SHOT + f + "_2.png" });
      await p.evaluate(() => show("who")); await p.waitForTimeout(300); const b3 = await see(); check(`S4c ${w.kind}: Who grades opened again after the zip: the steps line says Next: ${w.next}, as the red button does`, b3.now === `Next: ${w.next}` && J(b3.red) === J([`Continue: ${w.next}`]), J(b3)); await p.evaluate(() => openZip()); await p.waitForTimeout(300);
      await p.click("#stepNext"); await p.waitForURL(/GradeLoop_print\.html/); check(`S5 ${w.kind}: Continue opens Typeset`, true);
    };
    await run("bn99_hw", kit("State the gain."), { kind: "homework", zip: "Your assignment's zip", next: "Publish" });
    KIND = { kind: "exam", check: true };
    await run("bn99_exam", Object.fromEntries(Object.entries(kit("State the gain.")).map(([k, v]) => [k, v.replace("# Assignment details", "# Exam details").replace(/ \[typed\]/g, "")])), { kind: "exam", zip: "Your exam's zip", next: "Proof" });
    check("S6 no page error", !errs.length, J(errs));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 600)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
