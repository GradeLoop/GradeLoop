// What a screen reader is told of a field still to answer, and of the list of assessments (the screen-reader pass of 29 December
// 2026, findings F1 and F2): required fields are marked; a held Next says why; pressed, it goes to the first field still to
// answer, which then says what to do. Driven by the keyboard, in the browser.
//   node tests/check_missing_fields.js        (Playwright, one worker; GL_SHOTS=<folder> keeps a picture)
// The folders live in the browser's private storage and are invented. Serves this folder on http://127.0.0.1:8881, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), { axeOn } = require("./check_accessibility.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8881, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || d === undefined ? "" : "  (" + (typeof d === "string" ? d : J(d)).slice(0, 1200) + ")")); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".mjs": "text/javascript" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.addInitScript(() => { FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(700);
    // what assistive technology gets, from the browser's own accessibility tree
    const cdp = await p.context().newCDPSession(p); await cdp.send("Accessibility.enable");
    const said = async sel => { const { root } = await cdp.send("DOM.getDocument"), { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: sel }), { nodes } = await cdp.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false }), x = nodes[0], pr = k => ((x.properties || []).find(y => y.name === k) || { value: {} }).value.value;
      return { name: x.name && x.name.value, says: (x.description && x.description.value) || "", required: await p.$eval(sel, e => e.getAttribute("aria-required") === "true"), invalid: String(pr("invalid") || "false") !== "false", off: !!pr("disabled") }; };
    const focus = () => p.evaluate(() => document.activeElement.id);

    // ---- F1: two assessments, and two with one title
    await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), top = await o.getDirectoryHandle("all99", { create: true });
      for (const [d, t] of [["a99", "ENG 99 Homework 1"], ["b99", "ENG 99 Homework 2"], ["c99", "ENG 99 Homework 2"]]) { const h = await top.getDirectoryHandle(d, { create: true }), c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.kind = "homework"; c.exam.title = t; c.exam.folder_name = d;
        const w = await (await h.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(JSON.stringify(c)); await w.close(); }
      parent = top; await listExams(); });
    const opens = await p.$$eval("#examList button", x => x.map(e => [e.textContent, e.getAttribute("aria-label")]));
    check("F1 each Open names its assessment, and two of one title their folders too; the word on the button is the same, and first in its name", opens.length === 3 && new Set(opens.map(x => x[1])).size === 3 && opens.every(x => x[0] === "Open" && x[1].startsWith("Open ENG 99 Homework ")) && opens.some(x => x[1] === "Open ENG 99 Homework 1") && opens.filter(x => /, folder [bc]99$/.test(x[1])).length === 2, opens);

    // ---- F2: "What are you setting up?"
    await p.evaluate(() => document.getElementById("bNew").click()); await p.waitForTimeout(400); const NEXT = '#v-services [data-next]', K = "#e_kind";
    const s0 = await said(K), n0 = await said(NEXT);
    check("F2a before anything is pressed the field says it is required and what to choose, and is not called wrong; the held Next says why, not only that it is held", s0.name === "What is it?" && s0.required && !s0.invalid && s0.says === "Choose what it is: an exam, homework or a lab." && n0.says === "Choose what it is: an exam, homework or a lab.", [s0, n0]);
    await p.focus(NEXT); await p.keyboard.press("Enter"); await p.waitForTimeout(200); const s1 = await said(K);
    check("F2b Next pressed by keyboard with nothing chosen: the cursor is on What is it?, which is marked and says what to do", await focus() === "e_kind" && s1.invalid && s1.required && s1.says === "Answer this to go on: What is it?", [await focus(), s1]);
    const lines = await p.$$eval("#v-services .whyline", x => x.filter(e => e.getClientRects().length && e.textContent).map(e => e.textContent)); check("F2c the same words stand under the field, once, and Next keeps its own line", J(lines.sort()) === J(["Answer this to go on: What is it?", "Choose what it is: an exam, homework or a lab."]), lines);
    if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, "8_missing_field.png") });
    const axe1 = await axeOn(p); check("F2d axe-core finds nothing on the page as it now stands, in light and in dark", !axe1.length, axe1);
    await p.selectOption(K, "exam"); await p.waitForTimeout(300); const s2 = await said(K), n2 = await said(NEXT);
    check("F2e once it is answered the mark and the line go, the field is still a required one, and Next is open", !s2.invalid && !s2.says && s2.required && !n2.says && !n2.off && !(await p.$("[data-missing]")), [s2, n2]);

    // ---- the page after it: a name taken out, then the chat assistants, a group of switches
    await p.click(NEXT); await p.waitForTimeout(400); const NX = '#v-persona [data-next]'; await p.fill("#p_name", ""); await p.press("#p_name", "Tab"); await p.waitForTimeout(300);
    await p.focus(NX); await p.keyboard.press("Enter"); await p.waitForTimeout(200); const q1 = await said("#p_name");
    check("F2f About you: Next goes to the name, which is marked and says what to do", await focus() === "p_name" && q1.required && q1.invalid && q1.says === "Answer this to go on: Name.", [await focus(), q1]);
    await p.fill("#p_name", "A. Tester99"); await p.press("#p_name", "Tab"); await p.waitForTimeout(300); const g0 = await p.$eval("#chatSwitches", e => e.classList.contains("need"));
    if (g0) { await p.focus(NX); await p.keyboard.press("Enter"); await p.waitForTimeout(200); }
    const g1 = await said("#chatSwitches"), inside = await p.evaluate(() => document.getElementById("chatSwitches").contains(document.activeElement));
    check("F2g the chat assistants next: Next goes into the group, and the group says what is missing", g0 && inside && /^Tick a .*chat assistant/.test(g1.says) && !(await said("#p_name")).invalid, [g0, inside, g1]);
    const axe2 = await axeOn(p); check("F2h axe-core finds nothing there either", !axe2.length, axe2);

    // ---- the approval on Bring in, and Publish: their required name
    const fields = {}; for (const [pg, id] of [["GradeLoop_intake.html", "intakeBy"], ["GradeLoop_print.html", "p_by"]]) { await p.goto(B + pg + "?noauto=1"); await p.waitForTimeout(700);
      fields[id] = await p.evaluate(id => { const e = document.getElementById(id), a = () => e.getAttribute("aria-required"); GLW.need(e, "need"); const x = a(); e.value = "A. Tester99"; GLW.need(e, "isdone"); return [x, a()]; }, id); }
    check("F2i the name on Bring in's approval and on Publish is marked required by the same rule", J(fields) === J({ intakeBy: ["true", "true"], p_by: ["true", "true"] }), fields);
    check("F2j no page error", !errs.length, errs);
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
