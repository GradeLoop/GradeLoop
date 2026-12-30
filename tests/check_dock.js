// Where am I?, docked on the right of every page with an exam open (E94, E145; the coordinator's 1525 of 24 December 2026).
//   DK1 to DK4   where it is, what stays in view, the room the page makes, the small loop
//   DK5, DK6     folded by its cross, kept on the next page; a narrow window: a tab, and over the page when opened
//   DK7 to DK10  the one red button; the page's own brought into view; "You are here" the same as the page's loop; a refused press
//   DK11         no panel with no exam open, nor on an assistant grader's package
//
//   cd <the GradeLoop folder>
//   node tests/check_dock.js         (Playwright, one worker; about a minute)
//
// The exam is DEMO 101 (synthetic), copied into the browser's private storage. Serves this folder on
// http://127.0.0.1:8825, GET only; any other address is refused.
"use strict";
const { chromium } = require("playwright");
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, ".."), PORT = 8825, B = `http://127.0.0.1:${PORT}/`, results = [], J = JSON.stringify;
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); };
const PAGES = ["GradeLoop_intake.html", "GradeLoop_print.html", "GradeLoop_scan_in.html", "GradeLoop_match.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_return.html"];
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0])));
    if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }), p = await ctx.newPage(), errs = []; p.setDefaultTimeout(15000); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    const open = async (pg, wait = true) => { await p.goto(B + pg + (pg.includes("#") ? "" : "?noauto=1")); if (wait) await p.waitForFunction(() => document.querySelector("#glwPanel .glw-list") || (document.getElementById("glwBtn") && !document.getElementById("glwBtn").classList.contains("hide")), null, { timeout: 15000 }); await p.waitForTimeout(400); };
    const look = () => p.evaluate(() => { const pan = document.getElementById("glwPanel"), on = pan && pan.classList.contains("open"), R = pan && pan.getBoundingClientRect(), shown = e => e && e.getClientRects().length > 0, go = document.getElementById("glwGo"), tab = document.getElementById("glwBtn");
      return { on, right: R && Math.round(innerWidth - R.right), top: R && Math.round(R.top), tab: !!shown(tab), sideways: document.documentElement.scrollWidth - innerWidth,
        under: on ? [...document.body.querySelectorAll("*")].filter(e => !pan.contains(e) && e !== tab && shown(e) && e.getBoundingClientRect().right > R.left + 1).map(e => e.tagName + "#" + e.id).slice(0, 4) : [],
        go: shown(go) && getComputedStyle(go).visibility === "visible" ? [go.textContent, go.classList.contains("need")] : null, reds: [...document.querySelectorAll("button.need")].filter(shown).length, list: !!(pan && pan.querySelector(".glw-list")),
        links: pan ? [...pan.querySelectorAll(".glw-links a")].map(a => [a.textContent, a.getAttribute("href")]) : [], mini: pan && [...pan.querySelectorAll(".loop-mini .st")].length, listAt: pan && pan.querySelector("[data-gl-here]")?.dataset.glStage, mark: pan && pan.querySelector(".loop-mini .st.mine")?.dataset.step, bar: document.querySelector("#glStepBar .st.mine")?.dataset.step, line: pan && pan.querySelector(".glw-nextline")?.textContent }; });
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(700);
    check("DK11a with no exam open there is no panel and no tab, and the page keeps its full width", await p.evaluate(() => !document.getElementById("glwPanel").classList.contains("open") && !document.getElementById("glwBtn").getClientRects().length && !document.documentElement.classList.contains("glw-dock")));
    const demo = path.join(ROOT, "demo", "DEMO101_exam"), files = []; (function walk(d) { for (const n of fs.readdirSync(d)) { const f = path.join(d, n), s = fs.statSync(f); if (s.isDirectory()) walk(f); else if (s.size < 3e6) files.push([path.relative(demo, f).split(path.sep).join("/"), fs.readFileSync(f).toString("base64")]); } })(demo);
    await p.evaluate(async files => { const ex = await (await navigator.storage.getDirectory()).getDirectoryHandle("dk99_exam", { create: true });
      for (const [n, d] of files) { let h = ex; const s = n.split("/"); for (const x of s.slice(0, -1)) h = await h.getDirectoryHandle(x, { create: true }); const w = await (await h.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(Uint8Array.from(atob(d), c => c.charCodeAt(0))); await w.close(); }
      await GLW.DB.set("exam-folder", ex); }, files);
    const bad = [], room = [], loops = [], red = [], lines = [];
    for (const w of [1280, 1366, 1600]) { await p.setViewportSize({ width: w, height: 768 });
      for (const pg of PAGES) { await open(pg); const r = await look(); if (!r.on || r.right !== 0 || r.top !== 0 || r.tab || !r.list || J(r.links) !== J([["Assessments in GradeLoop", "GradeLoop_checkin.html#exams"], ["This exam's board", "GradeLoop_checkin.html#board"]])) bad.push([w, pg, r]);
        if (r.under.length || r.sideways > 0) room.push([w, pg, r.under, r.sideways]); if (r.mini !== 8 || r.mark !== r.bar || r.listAt !== r.bar) loops.push([w, pg, r.mini, r.mark, r.listAt, r.bar]); if (r.reds > 1) red.push([w, pg, r.reds, r.go]);
        const mine = await p.evaluate(() => GLW.PAGE_STEP[location.pathname.split("/").pop()]), name = await p.evaluate(m => GLW.STEP[m].name, mine); if (!(r.line || "").startsWith("You are here: ")) lines.push([pg, r.line]); else if (!["GradeLoop_match.html", "GradeLoop_intake.html"].includes(pg) && !r.line.startsWith("You are here: " + name)) lines.push([pg, r.line, name]); } }
    check("DK1 on every step page, at 1280, 1366 and 1600 px: open with nothing pressed, at the right edge, with the list, Assessments in GradeLoop and This exam's board, and no Where am I? button beside it", !bad.length, J(bad).slice(0, 900));
    check("DK2 the page makes room: nothing of it is under the panel, and nothing scrolls sideways", !room.length, J(room).slice(0, 900));
    check("DK3 the small loop has every step and marks the same one as the page's own loop, and so does the list", !loops.length, J(loops).slice(0, 500));
    check("DK7 no page shows two red buttons, the panel's included", !red.length, J(red).slice(0, 500));
    check("DK9 \"You are here\" in the panel is the step the page's loop marks (finding 22)", !lines.length, J(lines).slice(0, 500));
    await p.setViewportSize({ width: 1366, height: 600 }); await open("GradeLoop_names.html");
    const stay = await p.evaluate(() => { const pan = document.getElementById("glwPanel"); window.scrollTo(0, 1e6); pan.scrollTop = 1e6; const t = pan.querySelector(".glw-top").getBoundingClientRect(), s = pan.querySelector(".loop-mini").getBoundingClientRect(); return [Math.round(t.top), s.top >= 0 && s.bottom <= innerHeight, pan.scrollTop > 0]; });
    check("DK4 scrolled to the end, the page and the list both, the small loop and the button stay in view", J(stay) === J([0, true, true]), J(stay));
    const n = await look(); check("DK7b the next step on another page, and no red button on this one: the panel's is red and names the step", n.go && n.go[1] && /^Continue: /.test(n.go[0]) && n.reds === 1, J(n.go));
    // the page's own red button first
    await p.evaluate(() => { const x = document.createElement("button"); x.id = "zz"; x.className = "need"; x.textContent = "Do this first"; x.style.marginTop = "3000px"; x.onclick = () => { window.__pressed = true; }; document.body.append(x); window.scrollTo(0, 0); }); await p.waitForTimeout(200); const m = await look();
    await p.click("#glwGo"); await p.waitForTimeout(200); const seen = await p.evaluate(() => { const r = document.getElementById("zz").getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight, document.activeElement.id, !!window.__pressed, location.pathname]; }), after = await look();
    check("DK8 with a red button on the page, the panel's is plain and says Go to and its name; pressed, it brings the page's into view and presses nothing", J(m.go) === J(["Go to: Do this first", false]) && m.reds === 1 && J(seen) === J([true, "zz", false, "/GradeLoop_names.html"]), J([m.go, m.reds, seen]));
    check("DK8b with the page's red button in view there is no second one in the panel: no button that only looks like the action (30 December)", after.on && after.go === null && after.reds === 1, J([after.go, after.reds]));
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); const back = await look();
    check("DK8c scrolled away from it, the panel's button is there again", J(back.go) === J(["Go to: Do this first", false]), J(back.go));
    // a refused press
    await p.evaluate(() => { document.getElementById("zz").remove(); const f = document.createElement("input"); f.id = "zf"; f.className = "need"; const g = document.createElement("button"); g.id = "zg"; g.style.marginTop = "2500px"; g.textContent = "Later"; document.body.prepend(f); document.body.append(g); GLW.need(g, "grey", "First fill in the field above."); g.scrollIntoView(); }); await p.click("#zg", { force: true }); await p.waitForTimeout(150);
    const ref = await p.evaluate(() => { const r = document.getElementById("zf").getBoundingClientRect(); return [document.activeElement.id, r.top >= 0 && r.bottom <= innerHeight, document.querySelector("#zg + .whyline").textContent, document.querySelector("#zf + .whyline").textContent]; });
    check("DK10 a refused press says why, and brings the first red field into view with the cursor in it; the field says what to do (F2)", J(ref) === J(["zf", true, "First fill in the field above.", "Answer this to go on."]), J(ref));
    // Grade has its own right side, the grading status (E181)
    { const g = []; for (const w of [1366, 1000]) { await p.setViewportSize({ width: w, height: 768 }); await p.goto(B + "GradeLoop_grade.html?noauto=1"); for (let k = 0; k < 6; k++) { await p.waitForTimeout(250); g.push(await p.evaluate(() => !document.getElementById("glwPanel").classList.contains("open") && !document.getElementById("glwBtn").getClientRects().length && !!document.querySelector("#glStepBar .st.mine"))); } } await p.setViewportSize({ width: 1366, height: 768 });
      check("DK13 Grade shows no Where am I?, neither the panel nor its button; the steps at its top stay", g.slice(3, 6).every(Boolean) && g.slice(9).every(Boolean), J(g)); }
    // folded, and kept
    await open("GradeLoop_names.html"); await p.click("#glwPanel .glw-x"); await p.waitForTimeout(300); const f1 = await look(), kept = await p.evaluate(() => localStorage.getItem("gl-where")); await open("GradeLoop_return.html"); const f2 = await look(); await p.click("#glwBtn"); await p.waitForTimeout(300); const f3 = await look(), kept2 = await p.evaluate(() => localStorage.getItem("gl-where"));
    check("DK5 its cross folds it to a tab at the edge, the page takes the room back, and the next page opens folded; the tab opens it again; the choice kept is open or folded and nothing more", !f1.on && f1.tab && kept === "folded" && !f2.on && f2.tab && f3.on && !f3.tab && kept2 === "open", J([f1.on, f1.tab, kept, f2.on, f3.on, kept2]));
    await p.setViewportSize({ width: 1000, height: 768 }); await open("GradeLoop_names.html"); const s1 = await look(); await p.click("#glwBtn"); await p.waitForTimeout(400); const s2 = await p.evaluate(() => [document.getElementById("glwPanel").classList.contains("open"), document.documentElement.classList.contains("glw-dock"), localStorage.getItem("gl-where")]); await p.keyboard.press("Escape"); await p.waitForTimeout(300); const s3 = await look();
    check("DK6 at 1000 px wide it starts folded though the choice is open; opened, it lies over the page and the kept choice does not change; Escape folds it", !s1.on && s1.tab && s1.sideways <= 0 && J(s2) === J([true, false, "open"]) && !s3.on, J([s1, s2, s3.on]));
    await p.setViewportSize({ width: 1366, height: 768 }); await open("GradeLoop_names.html"); await p.evaluate(() => GLW.where({ off: true })); await p.waitForTimeout(300);
    check("DK11b on an assistant grader's package (the page says the panel does not apply) there is no panel and no tab", await p.evaluate(() => !document.getElementById("glwPanel").classList.contains("open") && !document.getElementById("glwBtn").getClientRects().length));
    for (const pg of ["index.html", "help.html", "GradeLoop_checkin.html"]) { await p.goto(B + pg + "?noauto=1"); await p.waitForTimeout(900); }
    check("DK11c nor on the first page, Help, or the check-in before an exam is open", await p.evaluate(() => { const x = document.getElementById("glwPanel"); return !x || !x.classList.contains("open"); }));
    await p.goto(B + "GradeLoop_checkin.html#board"); await p.reload(); await p.waitForFunction(() => document.querySelector("#glwPanel.open .glw-list"), null, { timeout: 15000 }); await p.waitForTimeout(500); const bd = await look();
    check("DK12 on the exam's board it is docked too, with one red button on the screen, the board's own Continue, and the panel names the same step", bd.on && bd.reds === 1 && bd.go && !bd.go[1] && await p.evaluate(() => document.getElementById("bContinue").classList.contains("need")) && bd.go[0] === (await p.textContent("#bContinue")) && !bd.under.length, J(bd));
    check("no page errors", !errs.length, errs.join(" | "));
    await p.evaluate(async () => { const o = await navigator.storage.getDirectory(); await o.removeEntry("dk99_exam", { recursive: true }); });
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const nb = results.filter(x => !x).length; console.log(nb ? `FAIL: ${nb} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(nb ? 1 : 0);
})();
