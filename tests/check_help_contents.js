// Check Help's contents (HC1 to HC4, ruling E111, 23 December 2026) and that help.html shows all of HELP.md.
//   HC1  a column on the left with every ## heading, and each ### under it; it stays in view; a click goes to the heading; the section read is marked
//   HC2  below 900 px: one button, Contents, which opens the list; choosing closes it
//   HC3  a link such as help.html#grade opens with the heading in sight, below the header, and marked
//   HC8  at 320 px every table is in a box of its own that Tab reaches and the arrow keys scroll
//   HC7  every file of prompts/stage1 that Help links ships and opens on this page
//   HC6  the message to paste is the same in Help and in prompts/stage1/PASTE_THIS_MESSAGE.md
//   HC5  the four pictures of the loop (tools/make_help_loops.js) are what the loop draws today
//   HC4  the page's only words of its own are the header, its line and Contents; the text is HELP.md's
//
//   cd <the GradeLoop folder>
//   node tests/check_help_contents.js      (Playwright, one worker; under a minute)
//
// Serves this folder on http://127.0.0.1:8820, GET only. No assessment folder is opened.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8820, B = `http://127.0.0.1:${PORT}/`, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); };
const J = JSON.stringify, slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".md": "text/markdown", ".svg": "image/svg+xml" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const md = fs.readFileSync(path.join(ROOT, "HELP.md"), "utf8").replace(/\r\n/g, "\n"), plain = md.replace(/^```[\s\S]*?^```$/gm, ""), seen = {};
    const heads = [...plain.matchAll(/^(##|###) (.*)$/gm)].map(m => { const s = slug(m[2]); seen[s] = (seen[s] ?? -1) + 1; return { id: seen[s] ? `${s}-${seen[s]}` : s, t: m[2].replace(/[`*]/g, ""), sub: m[1] === "###" }; });
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(10000); p.on("pageerror", e => errs.push(e.message));
    const go = async (h, page = p) => { await page.goto("about:blank"); await page.goto(B + "help.html" + h); await page.waitForSelector("#nav a[aria-current]", { state: "attached" }); await page.waitForTimeout(150); };
    const at = (id, page = p) => page.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(), hd = document.querySelector("header.top").getBoundingClientRect(), c = document.getElementById("contents").getBoundingClientRect(), n = document.getElementById("nav").getBoundingClientRect(), m = document.querySelectorAll("#nav a[aria-current]"), q = m[0].getBoundingClientRect();
      const under = document.elementFromPoint(r.left + 5, r.top + r.height - 5); return { gap: Math.round(r.top - hd.bottom), low: r.bottom <= innerHeight, clear: !!under && under.closest("h2,h3") === document.getElementById(id), col: Math.round(c.top - hd.bottom), colEnd: c.bottom <= innerHeight, left: c.right <= r.left, marks: m.length, marked: m[0].getAttribute("href").slice(1), markSeen: q.top >= n.top - 1 && q.bottom <= n.bottom + 1, end: scrollY + innerHeight >= document.documentElement.scrollHeight - 2 }; }, id);

    await go("");
    const col = await p.evaluate(() => [...document.querySelectorAll("#nav a")].map(a => ({ id: a.getAttribute("href").slice(1), t: a.textContent, sub: parseFloat(getComputedStyle(a).paddingLeft) > 15 })));
    check(`HC1a the column lists every ## and ### heading of HELP.md (${heads.length}), in order, each ### indented; no two lead to one place`, heads.length > 20 && J(col) === J(heads) && new Set(col.map(x => x.id)).size === col.length, J(col.filter((x, i) => J(x) !== J(heads[i])).slice(0, 3)));
    const bad = []; for (const h of heads) { await p.click(`#nav a[href="#${h.id}"]`); await p.waitForTimeout(60); const s = await at(h.id); if (!(s.gap >= 0 && s.low && s.clear && (s.end || s.gap < 40) && s.marks === 1 && s.marked === h.id && s.markSeen && s.col >= 0 && s.colEnd && s.left)) bad.push(h.id + " " + J(s)); }
    check("HC1b each entry, pressed, brings its heading to the top of the text, in sight below the header, and marks it; the column stays in view, left of the text", !bad.length, bad.slice(0, 3).join("; "));
    const read = []; for (const h of heads.slice(1, 12)) { await p.evaluate(id => { const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY - document.querySelector("header.top").offsetHeight - 5); }, h.id); await p.waitForTimeout(60); const s = await at(h.id); if (s.marked !== h.id || s.col < 0) read.push(h.id + "/" + s.marked); }
    check("HC1c scrolling by hand moves the mark to the section being read", !read.length, read.join(", "));

    // the column's place at every scroll position, the end of the page included (E111, 1145)
    const place = []; for (const [w, h] of [[1280, 800], [900, 600], [1600, 1100], [1000, 420]]) { await p.setViewportSize({ width: w, height: h }); await go("");
      const at = await p.evaluate(async () => { const out = [], end = document.documentElement.scrollHeight - innerHeight; for (const y of [0, 60, 200, end * .25, end * .5, end * .75, end - 100, end - 30, end]) { scrollTo(0, y); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const c = document.getElementById("contents").getBoundingClientRect(), n = document.getElementById("nav"), hd = document.querySelector("header.top").getBoundingClientRect(); out.push([Math.round(scrollY), Math.round(c.top - hd.bottom), Math.round(innerHeight - c.bottom), c.height <= innerHeight - hd.height, n.scrollHeight > n.clientHeight]); } return out; });
      for (const [y, top, below, fits, scrolls] of at) if (!(top >= 0 && (y < 100 || top <= 12) && (y < 100 || below >= 0) && fits && (h > 1000 || scrolls))) place.push(`${w}x${h} at ${y}: ${top} below the header, ${below} above the window's end, ${fits}, ${scrolls}`); }
    check("HC1d at the top, the middle and the end of the page, in four window sizes: the column starts below the header, is no taller than the window less the header, and scrolls inside itself when the list is longer", !place.length, place.join("; "));
    await p.setViewportSize({ width: 1280, height: 800 });

    const deep = []; for (const id of ["grade", "typeset", "ai-assistance", "navigation", "for-assistant-graders", heads.at(-1).id]) for (const w of [1280, 700]) { await p.setViewportSize({ width: w, height: 800 }); await go("#" + id); const s = await at(id); if (!(s.gap >= 0 && s.low && s.clear && (s.end || s.gap < 100) && s.marked === id)) deep.push(`${id} at ${w}: ${J(s)}`); }
    check("HC3 help.html#<section> opens with the heading in sight below the header (and the button, when narrow), and marked", !deep.length, deep.join("; "));

    // the header's height is known before the page goes to the section: a browser that reports sizes late changes nothing
    const late = await b.newContext({ viewport: { width: 1280, height: 800 } }); await late.addInitScript(() => { const R = window.ResizeObserver; window.ResizeObserver = class extends R { constructor(f) { super((...a) => setTimeout(() => f(...a), 400)); } }; });
    const lp = await late.newPage(), slow = []; for (const id of ["grade", "typeset", "ai-assistance"]) { await go("#" + id, lp); await lp.waitForTimeout(500); const s = await at(id, lp); if (!(s.gap >= 0 && s.gap < 15 && s.marked === id)) slow.push(`${id}: ${J(s)}`); } await late.close();
    check("HC3b the same when the browser reports the header's size late", !slow.length, slow.join("; "));

    await p.setViewportSize({ width: 900, height: 800 }); await go(""); const wide = await p.isVisible("#nav") && !await p.isVisible("#navBtn");
    await p.setViewportSize({ width: 899, height: 800 }); await go(""); const shut = await p.isVisible("#navBtn") && !await p.isVisible("#nav"), word = await p.textContent("#navBtn");
    await p.click("#navBtn"); const opened = await p.isVisible("#nav") && await p.getAttribute("#navBtn", "aria-expanded") === "true" && await p.locator("#nav a").count() === heads.length;
    await p.click('#nav a[href="#return"]'); await p.waitForTimeout(100); const s = await at("return");
    check("HC2 below 900 px one button, Contents; it opens the same list; choosing closes the list and lands on the heading, clear of the button", wide && shut && word === "Contents" && opened && !await p.isVisible("#nav") && s.gap >= 0 && s.clear && await p.isVisible("#navBtn"), J({ wide, shut, word, opened, s }));

    // HC4: the words on the page are HELP.md's, with its marks taken away
    await p.setViewportSize({ width: 1280, height: 800 }); await go("");
    const norm = t => t.replace(/\s+/g, ""), src = norm(md.replace(/^<p><img.*$/gm, "").replace(/^\|(?: ?-+ ?\|)+$/gm, "").replace(/^```$/gm, "").replace(/^#{1,3} /gm, "").replace(/^ *(-|\d+\.) /gm, "").replace(/^> /gm, "").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/^\||\|$/gm, "").replace(/\|/g, "").replace(/\*|`/g, ""));
    const got = norm(await p.evaluate(() => document.getElementById("doc").textContent)).replace(/\||`|\*/g, ""); let i = 0; while (i < src.length && src[i] === got[i]) i++;
    check("HC4a every word of HELP.md is on the page, in order, and no other", src === got, `differs at: ${src.slice(i - 30, i + 40)} / ${got.slice(i - 30, i + 40)}`);
    const own = await p.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll("#doc, #nav, script, footer").forEach(e => e.remove()); return c.innerText.replace(/\s+/g, " ").trim(); });
    check("HC4b the only words of the contents' own are Contents", /ContentsContents$|Contents Contents$/.test(own) && own.match(/Contents/g).length === 2, own);
    const shape = await p.evaluate(() => ({ nested: document.querySelectorAll("#doc li > ul > li, #doc li > ol > li").length, pre: document.querySelectorAll("#doc pre").length, quote: document.querySelectorAll("#doc blockquote").length, img: [...document.querySelectorAll("#doc img")].every(e => e.naturalWidth > 0), raw: /(^|\n)( *- |> |```|<p>)/.test(document.getElementById("doc").innerText) }));
    check("HC4c a list inside a list, a block of code, a quote and the logo are shown as such, not as their marks", shape.nested === (md.match(/^ +(-|\d+\.) /gm) || []).length && shape.pre === (md.match(/^```/gm) || []).length / 2 && shape.quote === (md.match(/^> /gm) || []).length && shape.img && !shape.raw, J(shape));
    for (const d of ["VERIFYING.md", "GRADESCOPE.md", "prompts/stage1/PREPARING_AN_EXAM_FOR_GRADELOOP.md", "prompts/stage1/PREPARING_AN_ASSIGNMENT_FOR_GRADELOOP.md"]) { await go("?doc=" + d); check(`the other documents of this page have the column too: ${d}`, await p.locator("#nav a").count() > 2 && await p.isVisible("#nav") && !await p.textContent("#err")); }
    { const L = require("../tools/make_help_loops.js"); check("HC5 the four pictures of the loop in docs/ are what the loop draws today, each with its stage's steps lit", L.STAGES.every((g, i) => fs.readFileSync(path.join(ROOT, "docs", `help_loop_stage${i + 1}.svg`), "utf8").replace(/\r\n/g, "\n") === L.picture(i)) && J(L.STAGES.flatMap(g => g.steps)) === J(L.ALL)); }
    { const L = fs.readFileSync(path.join(ROOT, "prompts", "stage1", "PASTE_THIS_MESSAGE.md"), "utf8").split(/\r?\n/).filter(Boolean); check("HC6 prompts/stage1/PASTE_THIS_MESSAGE.md is a heading and one line, and that line stands in Help, word for word, as the message to paste", L.length === 2 && /^# /.test(L[0]) && md.split(/\r?\n/).filter(l => l === "> " + L[1]).length === 1, L); }
    { // HC7: what Help links in prompts/stage1 ships, and opens on this page
      const files = [...new Set([...md.matchAll(/\]\((prompts\/stage1\/[^)#\s]+)/g)].map(m => m[1]))], ship = JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "gl_files.json"), "utf8"))), wrong = [];
      await go(""); const links = await p.$$eval('#doc a[href*="?doc=prompts/stage1/"]', x => x.map(e => e.getAttribute("href").split("?doc=")[1]));
      for (const f of files) { if (!fs.existsSync(path.join(ROOT, f)) || !ship.includes(`"${f}"`)) wrong.push(f + " does not ship"); else if (!links.includes(f)) wrong.push(f + " is not a link on the page"); else { await p.goto(B + "help.html?doc=" + f); await p.waitForFunction(() => document.getElementById("doc").children.length); const first = fs.readFileSync(path.join(ROOT, f), "utf8").split(/\r?\n/).filter(l => l && !/^#/.test(l))[0].replace(/[*`>]/g, "").slice(0, 30); if (await p.textContent("header h1") === "GradeLoop help" || !(await p.textContent("#doc")).includes(first)) wrong.push(f + " does not open"); } }
      check(`HC7 every link in Help to a file in prompts/stage1 (${files.length}) names a file that ships, and opens it on this page`, files.length >= 11 && !wrong.length, wrong.join("; ")); }
    { // HC8: a table wider than a narrow window
      await p.setViewportSize({ width: 320, height: 700 }); await go(""); const T = await p.$$eval("#doc table", x => x.map(e => { const w = e.parentElement; return [w.className, w.getAttribute("role"), w.tabIndex, w.getAttribute("aria-label"), w.scrollWidth > w.clientWidth + 1]; })), wide = T.filter(t => t[4]).length, moved = [];
      for (let i = 0; i < T.length; i++) if (T[i][4]) { await p.evaluate(i => { const a = document.createElement("a"); a.href = "#"; a.id = "before"; const w = document.querySelectorAll("#doc .tablewrap")[i]; w.before(a); a.focus(); }, i); await p.keyboard.press("Tab"); const on = await p.evaluate(i => { const w = document.querySelectorAll("#doc .tablewrap")[i]; return document.activeElement === w && getComputedStyle(w).outlineStyle === "solid"; }, i); for (let k = 0; k < 3; k++) await p.keyboard.press("ArrowRight"); await p.waitForTimeout(250); moved.push(on && await p.evaluate(i => document.querySelectorAll("#doc .tablewrap")[i].scrollLeft > 0, i)); await p.evaluate(() => document.getElementById("before").remove()); }
      check(`HC8 at 320 px each of Help's ${T.length} tables is in a box with its heading's name; each wide one (${wide}) is reached with Tab, shows a ring, and scrolls with the arrow key`, T.length > 0 && wide > 0 && T.every(t => t[0] === "tablewrap" && t[1] === "region" && t[2] === 0 && /^Table: \S/.test(t[3])) && moved.every(Boolean), J([T, moved])); await p.setViewportSize({ width: 1280, height: 800 }); }
    check("no page errors", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
