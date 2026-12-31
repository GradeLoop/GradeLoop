// Report a problem, on every page (E209, E219, 30 December 2026), and a skipped step on the loop. In a real Chromium, on invented records.
//   P1  the control is the footer's last item, at its right end, on every page, in a wide window and at 200% zoom
//   P2  pressed, it asks in the page, in the ruled words; Cancel and Escape copy nothing, open nothing, put the page back and return the cursor
//   P2b Yes shows the steps on GitHub, in the ruled words, and still copies and opens nothing, a double press included; Cancel there puts the page back
//   P3  the last button copies the summary: its allowed fields only, with the page and the screen, none of the planted names or numbers; the issue page opens, with nothing in its address
//   P4  when the browser refuses to copy, the summary is on the page to copy by hand
//   P5  on Grade, neither the control nor its question covers the Grading status panel or its tab
//   L1  skipped steps are drawn alike, with the word skipped at the size of the page's text, clear of points and lines
// Usage: node tests/check_report_problem.js   (Playwright with Chromium)
"use strict";
const fs = require("fs"), path = require("path"), http = require("http"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), J = JSON.stringify, MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".md": "text/plain", ".wasm": "application/wasm", ".mjs": "text/javascript" };
let n = 0, ok = 0; const check = (t, y, d = "") => { n++; if (y) ok++; console.log(`${y ? "PASS" : "FAIL"}  ${t}${y ? "" : `  (${String(d).slice(0, 1500)})`}`); };
const PAGES = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) && f !== "about.html").sort();
const ASK = "Report a problem to GradeLoop? Reports go on GradeLoop's public GitHub page, where anyone can read them.";
const STEPS = ["Sign in. A free GitHub account is needed.", "Paste the summary with Ctrl+V, and say in words what you did, what you expected and what you saw.", "Name no student, and attach nothing from a real exam."];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); r.end(d); }); }); await new Promise(r => srv.listen(8887, "127.0.0.1", r));
  const B = "http://127.0.0.1:8887/", b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.addInitScript(() => { window.__copied = []; window.__opened = []; window.open = (...a) => { window.__opened.push(a); return null; };
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async t => { if (window.__refuse) throw new Error("refused"); window.__copied.push(t); } } }); });
  const said = () => p.evaluate(() => [window.__copied, window.__opened]);
  try {
    const bad = [], sizes = [[1366, 768], [1024, 768], [800, 700], [683, 384], [320, 640]];
    for (const [w, h] of sizes) { await p.setViewportSize({ width: w, height: h });
      for (const f of PAGES) { await p.goto(B + f + "?noauto=1"); await p.waitForTimeout(250);
        const r = await p.evaluate(() => { const b = document.getElementById("glReport"), f = document.querySelector("footer"); if (!b) return "none"; b.scrollIntoView({ block: "nearest" }); const q = b.getBoundingClientRect(), k = f.getBoundingClientRect(), t = f.firstElementChild.getBoundingClientRect(), top = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
          const v = f.querySelector(".gl-version").getBoundingClientRect(); return q.height >= 24 && q.width >= 24 && f.querySelector("br") && f.scrollHeight <= f.clientHeight + 1 && v.left < t.left + 60 && b === f.lastElementChild && b.textContent === "Report a problem" && q.right <= innerWidth && q.bottom <= k.bottom + 1 && q.top >= k.top - 1 && (q.left >= t.right || q.top >= t.bottom - 1) && t.top >= k.top - 1 && t.bottom <= k.bottom + 1 && top === b ? "" : JSON.stringify([q, k, t, top && top.outerHTML.slice(0, 80)]); });
        if (r) bad.push(`${f} at ${w}: ${r}`); } }
    check(`P1 Report a problem is the last item of the footer, in full view, on every page (${PAGES.length}), at five window sizes; it is 24 px tall or more, and the version stands on a line of its own`, !bad.length && PAGES.length === 12, bad.join(" | "));

    // an exam with planted records, open on AI assistance
    await p.setViewportSize({ width: 1366, height: 768 }); await p.goto(B + "GradeLoop_reader.html?noauto=1"); await p.waitForTimeout(500);
    await p.evaluate(async () => { const top = await navigator.storage.getDirectory(), d = await top.getDirectoryHandle("rp99_Ada_exam", { create: true }), put = async (ps, t) => { const q = ps.split("/"); let h = d; for (const x of q.slice(0, -1)) h = await h.getDirectoryHandle(x, { create: true }); const w = await (await h.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(typeof t === "string" ? t : JSON.stringify(t)); await w.close(); };
      await put("exam/exam.json", { code: "RP99CODE", course: "DEMO 101", boxes: [{ name: "Q1", points: 10 }] });
      await put("grading/ai/log/2026-12-15T15-00-00-000Z_read.jsonl", [{ type: "run", time: "2026-12-15T15:00:00Z", step: "read", service: "anthropic", model: "claude-test", answers: 1, runs: 1, calls: 1, held_back: 0, kept_out: 0, name_check: "on" },
        { time: "2026-12-15T15:00:05Z", step: "read", run: 1, question: "Q1", exam_number: "9917", service: "anthropic", model: "claude-test", status: 200, text_sent: "PLANTED ANSWER of Ada Testperson", reply: "PLANTED REPLY 990001234" },
        { type: "error", time: "2026-12-15T15:00:09Z", step: "read", question: "Q1", exam_number: "9918", service: "anthropic", model: "claude-test", status: 529, error: "9918: overloaded on 990001234, ada@example.com" }].map(x => JSON.stringify(x)).join("\n"));
      await GLW.DB.set("exam-folder", d); });
    const state = () => p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll("#glwPanel, #glwBtn, script").forEach(e => e.remove()); return [c.innerHTML, scrollY, document.activeElement.id]; });
    await p.focus("#glReport"); const s0 = await state(); await p.keyboard.press("Enter");
    const q = await p.evaluate(() => { const x = document.getElementById("glReportBox"), r = x.getBoundingClientRect(); return { text: x.querySelector("p").textContent.trim(), buttons: [...x.querySelectorAll("button")].map(e => e.textContent), role: x.getAttribute("role"), yes: document.activeElement.id === "glReportYes" && document.getElementById("glReport").getAttribute("aria-expanded") === "true", at: x.contains(document.activeElement), seen: r.top >= 0 && r.bottom <= document.querySelector("footer").getBoundingClientRect().top }; });
    await p.click("#glReportNo"); const s1 = await state(); await p.keyboard.press("Enter"); await p.keyboard.press("Escape"); const s2 = await state();
    check("P2 it asks in the page, in the ruled words, with the cursor in it; Cancel and Escape copy nothing, open nothing, put the page back and return to the control", q.text === ASK && J(q.buttons) === J(["Yes, report a problem", "Cancel"]) && q.yes && q.role === "alertdialog" && q.at && q.seen && s0[2] === "glReport" && J(s1) === J(s0) && J(s2) === J(s0) && J(await said()) === J([[], []]), J([q, s0[0] === s1[0], s0.slice(1), s1.slice(1), s2.slice(1), await said()]));

    await p.focus("#glReport"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter"); await p.keyboard.press("Enter");
    const st = await p.evaluate(() => { const x = document.getElementById("glReportBox"), r = x.getBoundingClientRect(); return { head: x.querySelector("b").textContent, steps: [...x.querySelectorAll("li")].map(e => e.textContent), buttons: [...x.querySelectorAll("button")].map(e => e.textContent), at: document.activeElement === x, mail: /@|mailto/.test(x.innerHTML), seen: r.top >= 0 && r.bottom <= document.querySelector("footer").getBoundingClientRect().top && x.scrollHeight <= x.clientHeight }; }), none = await said();
    await p.click("#glReportNo"); const s3 = await state(); await p.click("#glReport"); await p.dblclick("#glReportYes"); await p.waitForTimeout(200); const none2 = await said(); await p.keyboard.press("Escape"); const s4 = await state();
    check("P2b Yes shows the steps on GitHub in the ruled words, with no email address, and copies and opens nothing yet, Enter pressed again or a double press included; Cancel and Escape there put the page back", st.head === "On GitHub:" && J(st.steps) === J(STEPS) && J(st.buttons) === J(["Copy the summary and open GitHub", "Cancel"]) && st.at && !st.mail && st.seen && J(none) === J([[], []]) && J(none2) === J([[], []]) && J(s3) === J(s0) && J(s4) === J(s0), J([st, none, none2, s3.slice(1), s4.slice(1)]));

    await p.click("#glReport"); await p.click("#glReportYes"); await p.click("#glReportGo"); await p.waitForFunction(() => document.getElementById("glReportSaid").textContent); const live = await p.evaluate(() => [document.getElementById("glReportSaid").textContent, document.getElementById("glReportSaid").getAttribute("role"), !!document.getElementById("glReportBox"), document.activeElement.id, document.getElementById("glReport").getAttribute("aria-expanded")]); const [copied, opened] = await said(), t = copied[0] || "";
    const keys = t.split("\n").slice(1).map(l => l.trim()).filter(l => !/^run \d+$|^check-in$/.test(l)).map(l => l.split(":")[0]), allowed = await p.evaluate(() => Object.values(GLR.SUMMARY_FIELDS).flat());
    const leak = ["Ada", "Testperson", "990001234", "9917", "9918", "PLANTED", "RP99CODE", "DEMO 101", "example.com", "rp99"].filter(x => t.includes(x));
    check("P3 the last button copies the summary: the allowed fields only, with the page and its screen; no planted name, ID, booklet number, answer, reply, code or folder; the issue page opens with nothing in its address", copied.length === 1 && keys.every(k => allowed.includes(k)) && /\npage: GradeLoop_reader\.html\nscreen: [a-z-]+/.test(t) && /\nruns: 1\n/.test(t) && /overloaded/.test(t) && !leak.length && J(opened) === J([["https://github.com/GradeLoop/GradeLoop/issues/new", "_blank", "noopener,noreferrer"]]), J([leak, keys, t, opened]));
    await p.mouse.click(5, 400); check("P3b the question is closed and a polite live line says what was done; the next press takes the line away, and the page is as it was", J(live) === J(["Summary copied. GradeLoop's issue page opens in a new tab: paste it, and describe the problem in words. Attach nothing from a real exam.", "status", false, "glReport", "false"]) && (await state())[0] === s0[0], J(live));
    await p.evaluate(() => { window.__refuse = true; }); await p.click("#glReport"); await p.click("#glReportYes"); await p.click("#glReportGo"); await p.waitForSelector("#glReportRefused");
    check("P4 when the browser refuses to copy, the page says so and shows the same summary to copy by hand", /did not allow copying/.test(await p.textContent("#glReportRefused")) && (await p.inputValue("#glReportBox textarea")).startsWith("GradeLoop bug-report summary"), await p.textContent("#glReportBox"));

    // P5: the panel as Grade draws it, open and folded
    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(400); const over = [];
    for (const [w, h] of [[1366, 768], [1100, 700]]) { await p.setViewportSize({ width: w, height: h }); for (const open of [true, false]) { const o = await p.evaluate(open => { document.getElementById("gs").classList.toggle("hide", !open); document.getElementById("gsTab").classList.toggle("hide", open); document.documentElement.classList.toggle("gs-dock", open); if (!document.getElementById("glReportBox")) { document.getElementById("glReport").click(); document.getElementById("glReportYes").click(); }
        const g = document.getElementById(open ? "gs" : "gsTab").getBoundingClientRect(); return ["glReport", "glReportBox"].filter(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.right > g.left && r.left < g.right && r.bottom > g.top && r.top < g.bottom; }); }, open); if (o.length) over.push(`${w} ${open}: ${o}`); } }
    check("P5 on Grade, neither the control nor its question covers the Grading status panel or its tab", !over.length, over.join(" | "));

    // E1 (W13): the emblem left of the title on every page, and in the browser's tab; two drawings of one file, light and dark
    { const no = [], at = new Set(); for (const f of PAGES) { await p.setViewportSize({ width: 1366, height: 768 }); await p.goto(B + f + "?noauto=1"); await p.waitForTimeout(150);
        const r = await p.evaluate(() => { const w = document.querySelector("header.top .word"), c = getComputedStyle(w, "::before"), i = document.querySelector('link[rel="icon"]'); return { bg: c.backgroundImage, size: [c.width, c.height], x: Math.round(w.getBoundingClientRect().left), y: Math.round(w.getBoundingClientRect().top), left: document.querySelector("header.top").getBoundingClientRect().left, icon: i && i.getAttribute("href"), text: w.textContent }; });
        at.add([Math.round(r.x - r.left), r.y].join());  if (!/docs\/emblem\.svg/.test(r.bg) || J(r.size) !== J(["30px", "30px"]) || r.icon !== "docs/emblem.svg" || !/^GradeLoop/.test(r.text)) no.push(f + J(r)); }
      const svg = fs.readFileSync(path.join(ROOT, "docs", "emblem.svg"), "utf8"); check("E1 the emblem stands just left of the title, 30 px, at the same place in every page's header, and is the tab's icon; dark has its own colors and no square", !no.length && at.size === 1 && /prefers-color-scheme:dark/.test(svg) && !/<rect width="512"/.test(svg), [...no, ...at].join(" | ")); }

    // L1: skipped steps
    await p.setViewportSize({ width: 1366, height: 900 }); const L = await p.evaluate(() => { const S = { name: "invented_exam", items: [{ id: "names", done: false }, { id: "reader", done: false, optional: true }, { id: "grade", done: true }, { id: "return", done: false }] }, out = [];
      for (const [mode, w] of [["step", 760], ["board", 1060]]) { const d = document.createElement("div"); d.className = "loop loop-" + mode; d.style.width = w + "px"; d.innerHTML = GLW.loopSVG({ mode, S, page: mode === "step" ? "return" : undefined }); document.body.prepend(d);
        const sk = [...d.querySelectorAll(".st.skipped")], hit = [], box = e => { const r = e.getBoundingClientRect(), k = 1; return [r.left + k, r.top + k, r.right - k, r.bottom - k]; };
        for (const g of sk) { const t = g.querySelector(".skip"), T = box(t); for (const c of d.querySelectorAll("circle, .t, .you")) { const C = box(c); if (T[0] < C[2] && T[2] > C[0] && T[1] + 3 < C[3] && T[3] - 3 > C[1]) hit.push(g.dataset.step + " on " + (c.textContent || c.parentElement.parentElement.dataset.step || "point")); }
          for (const s of d.querySelectorAll(".seg, .fork")) { const m = s.getScreenCTM(), half = s.classList.contains("fork") ? 2 : 7; for (let i = 0, len = s.getTotalLength(); i <= len; i += 3) { const q = s.getPointAtLength(i).matrixTransform(m); if (q.x > T[0] - half * m.a && q.x < T[2] + half * m.a && q.y > T[1] + 3 - half * m.a && q.y < T[3] - 3 + half * m.a) { hit.push(g.dataset.step + " on a line"); break; } } } }
        out.push([mode, sk.map(g => g.dataset.step + ":" + g.querySelector(".skip").textContent), sk.map(g => Math.round(parseFloat(getComputedStyle(g.querySelector(".skip")).fontSize) * d.querySelector("svg").getScreenCTM().a)), [...d.querySelectorAll(".st.done")].map(g => g.dataset.step).join(), hit, /not used/.test(d.textContent)]); d.remove(); }
      return out; });
    const part = await p.evaluate(() => { const d = document.createElement("div"); d.innerHTML = GLW.loopSVG({ mode: "board", S: { name: "invented_exam", items: [{ id: "names", done: false }, { id: "reader", done: false, optional: true, begun: true }, { id: "grade", done: true }] } }); return [...d.querySelectorAll(".skipped")].map(g => g.dataset.step); });
    check("L2 an exam some of whose answers the AI did read: neither Check for names nor AI assistance is said to be skipped", J(part) === J(["checkin"]), J(part));
    const want = ["checkin:skipped", "names:skipped", "reader:skipped"];
    check("L1 a step that was skipped (no check-in; Check for names and AI assistance never run on an exam graded in full) is drawn alike, with the word skipped, at least 14 px, clear of every point, line and label; Grade is done", L.every(x => J(x[1]) === J(want) && x[2].every(s => s >= 14) && x[3].endsWith("grade") && !x[4].length && !x[5]), J(L));
    check("P0 no page error", !errs.length, errs.join(" | "));
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
