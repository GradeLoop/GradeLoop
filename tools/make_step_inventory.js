// Write docs/STEP_PAGES_INVENTORY.md from the table in gl_steps.js (work order of 16 December 2026, 22:00, item 1).
//   cd <the GradeLoop folder>
//   node tools/make_step_inventory.js
// tests/check_step_pages.js fails when the file and the table differ.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const GLS = require(path.join(ROOT, "gl_steps.js"));
fs.writeFileSync(path.join(ROOT, "docs", "STEP_PAGES_INVENTORY.md"), GLS.inventoryMarkdown() + "\n");
console.log("written: docs/STEP_PAGES_INVENTORY.md");
