// Check the step pages: every required action red until done, then green; grey with a reason before it is possible;
// every field prefilled from the check-in where the table says, and asked otherwise (work order of 16 December 2026,
// 22:00, phase 2b, and its addendum 1 of 21:55).
//
//   cd <the GradeLoop folder>
//   node tests/check_step_pages.js
//
// Needs Node 18 or later; nothing else. The table is gl_steps.js (GLS.INVENTORY); docs/STEP_PAGES_INVENTORY.md is made
// from it. The rules are tested from gl_steps.js and gl_workspace.js; the pages are checked from their source; this test
// runs no browser. Invented data only. It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const GLS = require(path.join(ROOT, "gl_steps.js"));
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail: String(detail).slice(0, 300) });
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

// ------------------------------------------------------------------ 1 the inventory
{
  const I = GLS.INVENTORY, md = read("docs/STEP_PAGES_INVENTORY.md");
  check("I1 docs/STEP_PAGES_INVENTORY.md is the table in gl_steps.js, as tools/make_step_inventory.js writes it", md === GLS.inventoryMarkdown() + "\n");
  const keys = I.map(r => r.page + " " + r.id), dup = keys.filter((k, i) => keys.indexOf(k) !== i);
  check("I2 each page lists each element once", !dup.length, dup.join(", "));
  const bad = I.filter(r => !(r.from || r.asked) || (r.from && r.asked));
  check("I3 every element says where its value comes from (a checkin.json field) or why it is asked on the page, not both", !bad.length, bad.map(r => r.id).join(", "));
  const noDone = I.filter(r => r.red && !r.done), noWhy = I.filter(r => r.kind === "action" && r.ready.length && !String(r.why).trim());
  check("I4 every red element has its done state; every action that can be grey says what comes first", !noDone.length && !noWhy.length, [...noDone, ...noWhy].map(r => r.id).join(", "));
  check("I5 every step page is in the table", Object.keys(GLS.PAGES).every(p => I.some(r => r.page === p)) && Object.values(GLS.PAGES).every(f => fs.existsSync(path.join(ROOT, f))));
}

// ------------------------------------------------------------------ 2 the red/green helper: gl_style.css and GLW.need
const ALL_PAGES = ["GradeLoop_checkin.html", ...Object.values(GLS.PAGES)];
const ownStyles = html => [...html.matchAll(/<script\b[\s\S]*?<\/script>|<style>([\s\S]*?)<\/style>/g)].filter(m => m[0].startsWith("<style")).map(m => m[1].replace(/\/\*[\s\S]*?\*\//g, "")).join("\n");
{
  const css = read("gl_style.css");
  check("H1 gl_style.css holds red, green and grey: .need, .isdone, button.need, button.isdone, a grey button ([aria-disabled]) and its one line (.whyline)",
    ['.need {', '.isdone {', 'button.need {', 'button.isdone {', 'button[aria-disabled="true"] {', '.whyline {', '.fromci {'].every(x => css.includes(x)));
  const own = ALL_PAGES.filter(f => /\.(need|isdone)\b/.test(ownStyles(read(f))));
  check("H2 no page defines its own .need or .isdone (the check-in's moved to gl_style.css)", !own.length, own.join(", "));
  // GLW.need, on stand-in elements (the browser's classList, closest, dataset and attributes)
  const GLW = require(path.join(ROOT, "gl_workspace.js"));
  const el = (tag, type) => { const c = new Set(), a = {}; const e = { tagName: tag, type, dataset: {}, disabled: false, nextElementSibling: null,
    classList: { toggle: (k, on) => on ? c.add(k) : c.delete(k), contains: k => c.has(k) }, has: k => c.has(k),
    setAttribute: (k, v) => { a[k] = v; }, getAttribute: k => a[k] ?? null, removeAttribute: k => { delete a[k]; }, closest: () => null }; return e; };
  const b = el("BUTTON"); b.disabled = true; GLW.need(b, "grey", "First type your name above.");
  const grey = b.getAttribute("aria-disabled") === "true" && b.dataset.why === "First type your name above." && !b.disabled && !b.has("need") && !b.has("isdone");
  GLW.need(b, "need"); const red = b.has("need") && !b.has("isdone") && b.getAttribute("aria-disabled") === null && !b.dataset.why && !b.disabled;
  GLW.need(b, "isdone"); const green = b.has("isdone") && !b.has("need");
  const r = el("BUTTON"); r.disabled = true; GLW.need(r, "isdone"); const keeps = r.disabled && r.has("isdone");
  const lab = el("LABEL"), tick = el("INPUT", "checkbox"); tick.closest = () => lab; GLW.need(tick, "need"); const onLabel = lab.has("need") && !tick.has("need");
  check("H3 GLW.need: grey keeps the button pressable and holds its reason; red and green set .need and .isdone; a green button may stay disabled (Registered); a tick is coloured on its label",
    grey && red && green && keeps && onLabel, JSON.stringify({ grey, red, green, keeps, onLabel }));
  const ws = read("gl_workspace.js");
  check("H4 a grey button, pressed, says why in one line and does nothing else (one listener, before the page's own)",
    /document\.addEventListener\("click", e => \{\s*const b = e\.target && e\.target\.closest \? e\.target\.closest\('\[aria-disabled="true"\]'\) : null; if \(!b\) return;\s*e\.preventDefault\(\); e\.stopImmediatePropagation\(\); whyShow\(b\);\s*\}, true\);/.test(ws));
  check("H5 the check-in colours its fields and buttons with GLW.need", /GLW\.need\(el, k === "red" \? "need" : k === "green" \? "isdone" : ""\)/.test(read("GradeLoop_checkin.html")));
}

let failed = 0;
for (const r of results) { if (!r.ok) failed++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`); }
console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
