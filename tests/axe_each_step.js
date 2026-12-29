// Looks at every screen a test walks through with axe-core 4.14.1, in light and in dark (E177; order 0922 of 29 December 2026). Loaded before
// the test, by check_accessibility.js:   node -r ./tests/axe_each_step.js tests/check_demo_homework.js
// After each click, page and pause of the walk, the page as it stands is checked once in each mode; a screen already seen is not looked at
// again. What is found is written, one line each, to the file AXE_OUT names; the walk itself is not changed.
"use strict";
const fs = require("fs"), OUT = process.env.AXE_OUT; if (!OUT) throw new Error("AXE_OUT names no file");
const pw = require("playwright"), AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"), TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const seen = new Set(), told = new Set(), n = { states: 0, light: 0, dark: 0 }, add = o => fs.appendFileSync(OUT, JSON.stringify(o) + "\n");
const real = Symbol("real"), busy = new WeakSet();
async function look(p) {
  if (busy.has(p) || p.isClosed()) return; busy.add(p);
  try { if (!/\.html/.test(p.url())) return;
    const key = await p.evaluate(() => location.pathname + "|" + document.body.innerText + "|" + [...document.querySelectorAll("body *")].filter(e => e.getClientRects().length).map(e => e.tagName + (typeof e.className === "string" ? e.className : "")).join()); if (seen.has(key)) return; seen.add(key); n.states++;
    if (!await p.evaluate(() => !!window.axe)) await p.evaluate(AXE);
    for (const colorScheme of ["light", "dark"]) { await p.emulateMedia({ colorScheme }); await p.evaluate(() => new Promise(r => setTimeout(r, 220)));      // a color that fades has arrived
      const bad = await p.evaluate(async t => (await axe.run(document, { runOnly: { type: "tag", values: t }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => `${v.id}: ${x.target.join(" ")} ${((x.any[0] || x.all[0] || x.none[0] || {}).message || "").slice(0, 170)}`)), TAGS); n[colorScheme]++;
      for (const b of bad) { const k = colorScheme + b; if (!told.has(k)) { told.add(k); add({ page: p.url().replace(/^.*\/|\?.*$/g, ""), colorScheme, bad: b }); } } }
  } catch (e) { if (!/closed|destroyed|navigat/i.test(e.message)) add({ page: p.url(), colorScheme: "-", bad: "the look itself failed: " + e.message.slice(0, 200) }); }
  finally { await p.emulateMedia({ colorScheme: null }).catch(() => {}); busy.delete(p); }
}
const wrap = p => { if (p[real]) return p; p[real] = true; for (const f of ["goto", "click", "waitForTimeout", "waitForFunction", "check", "selectOption", "setInputFiles"]) { const was = p[f].bind(p); p[f] = async (...a) => { const r = await was(...a); await look(p); return r; }; } return p; };
const ctx = c => { const np = c.newPage.bind(c); c.newPage = async () => wrap(await np()); c.pages().forEach(wrap); c.on("page", wrap); return c; }, C = pw.chromium, launch = C.launch.bind(C), own = C.launchPersistentContext.bind(C);
C.launch = async (...a) => { const b = await launch(...a), nc = b.newContext.bind(b), np = b.newPage.bind(b); b.newContext = async (...x) => ctx(await nc(...x)); b.newPage = async (...x) => wrap(await np(...x)); return b; };
C.launchPersistentContext = async (...a) => ctx(await own(...a));
process.on("exit", () => add({ done: true, ...n }));
