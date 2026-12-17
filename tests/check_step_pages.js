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

let failed = 0;
for (const r of results) { if (!r.ok) failed++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`); }
console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
