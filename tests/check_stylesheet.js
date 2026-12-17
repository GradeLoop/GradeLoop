// Check the one stylesheet (To-Do item 9; work order of 16 December 2026, 11:05, and the rulings of 11:15):
//   - gl_style.css exists, beside the pages;
//   - every page links it once, before its own style block;
//   - no page's own style block holds a selector that gl_style.css holds (same selector, same @media);
//   - every page's security policy allows 'self' for styles, so the file loads;
//   - the rulings: :root holds every page's variables, light and dark (ruling 1); body's width comes from
//     --page-width, and the pages that differ from Print keep their width (ruling 2); the selectors that name a
//     different thing on two pages stay out of the stylesheet (ruling 3); .hide is display:none !important (item 3).
// Run from the repository folder:
//   node tests/check_stylesheet.js
// Exit 0 when every check passes, 1 when any fails.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
// about.html only forwards to the door (addendum 6, D1): no page of its own, so not in this list
const PAGES = ["index.html", "help.html", "GradeLoop_checkin.html", "GradeLoop_print.html", "GradeLoop_scan_in.html",
  "GradeLoop_match.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_grade.html", "GradeLoop_return.html"];
const LINK = '<link rel="stylesheet" href="gl_style.css">';
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok, detail }); }

// CSS rules as [context, selector, declarations], comments removed, white space normalised the way the inventory
// (docs/STYLESHEET_INVENTORY.md) reads them: selector-list parts joined by ", ", "(feature:value)" read as "(feature: value)"
const norm = s => s.replace(/\s+/g, " ").trim();
function rules(css, ctx = "") {
  css = css.replace(/\/\*[\s\S]*?\*\//g, " ");
  const out = []; let j = 0;
  for (;;) {
    const k = css.indexOf("{", j); if (k < 0) break;
    let sel = norm(css.slice(j, k)), d = 1, e = k + 1;
    while (e < css.length && d) { if (css[e] === "{") d++; else if (css[e] === "}") d--; e++; }
    const body = css.slice(k + 1, e - 1);
    if (sel.startsWith("@")) out.push(...rules(body, norm((ctx + " " + sel.replace(/\(\s*([\w-]+)\s*:\s*/g, "($1: ")))));
    else out.push([ctx, sel.split(",").map(x => x.trim()).join(", "), body.split(";").map(norm).filter(Boolean).map(x => x.replace(/\s*:\s*/, ":"))]);
    j = e;
  }
  return out;
}
// the page's own static style blocks: <style> elements outside <script>
function ownStyles(html) {
  const out = [];
  for (const m of html.matchAll(/<script\b[\s\S]*?<\/script>|<style>([\s\S]*?)<\/style>/g)) if (m[0].startsWith("<style")) out.push(m[1]);
  return out;
}

const sheetPath = path.join(ROOT, "gl_style.css");
const sheetThere = fs.existsSync(sheetPath);
check("1 gl_style.css exists beside the pages", sheetThere);
const sheet = sheetThere ? fs.readFileSync(sheetPath, "utf8") : "";
const sheetRules = rules(sheet), key = r => r[0] + " | " + r[1];
const held = new Set(sheetRules.map(key));
const pages = Object.fromEntries(PAGES.map(p => [p, fs.readFileSync(path.join(ROOT, p), "utf8")]));

for (const p of PAGES) {
  const h = pages[p], n = (h.match(/<link rel="stylesheet" href="gl_style\.css">/g) || []).length;
  const first = h.indexOf("<style>"), at = h.indexOf(LINK);
  check(`2 ${p} links gl_style.css once, in the head, before its own style block`, n === 1 && at > 0 && at < h.indexOf("</head>") && (first < 0 || at < first),
    `links: ${n}`);
}
for (const p of PAGES) {
  const own = ownStyles(pages[p]).flatMap(css => rules(css)), dup = own.filter(r => held.has(key(r))).map(key);
  check(`3 ${p}: no own rule repeats a selector gl_style.css holds`, sheetThere && dup.length === 0, dup.join("; "));
}
for (const p of PAGES) {
  const csp = (pages[p].match(/http-equiv="Content-Security-Policy" content="([^"]*)"/) || [, ""])[1];
  const style = (csp.match(/(?:^|;)\s*style-src([^;]*)/) || [, null])[1], dflt = (csp.match(/(?:^|;)\s*default-src([^;]*)/) || [, ""])[1];
  check(`4 ${p}: its security policy lets the stylesheet load ('self' for styles)`, csp && (style !== null ? /'self'/.test(style) : /'self'/.test(dflt)), `style-src${style}`);
}
// the rulings
const get = (ctx, sel) => sheetRules.filter(r => r[0] === ctx && r[1] === sel).flatMap(r => r[2]);
const vars = decls => Object.fromEntries(decls.filter(d => d.startsWith("--")).map(d => d.split(":").map(s => s.trim())).map(([a, ...b]) => [a, b.join(":")]));
const lightVars = vars(get("", ":root")), darkVars = vars(get("@media (prefers-color-scheme: dark)", ":root"));
const used = new Set();
for (const p of PAGES) for (const m of pages[p].matchAll(/var\((--[\w-]+)\)/g)) used.add(m[1]);
const missingVars = [...used].filter(v => !["--page-width", "--page-margin", "--page-padding", "--cols", "--text"].includes(v) && !(v in lightVars)
  && !PAGES.some(p => new RegExp(v + "\\s*:").test(ownStyles(pages[p]).join("\n"))));
check("5 :root in gl_style.css holds every variable the pages use, light and dark; --warn is #8a5a00 and #ffcf66 (ruling 1)",
  sheetThere && missingVars.length === 0 && lightVars["--warn"] === "#8a5a00" && darkVars["--warn"] === "#ffcf66" && Object.keys(darkVars).length >= 9, missingVars.join(", "));
const body = get("", "body").join(";");
const WIDTH = { "index.html": "960px" };     // the step pages: one width, body.steppage (addendum 2, A16, superseding ruling 2 for them)
const widthOf = p => ((ownStyles(pages[p]).join("\n").match(/(?:^|\n)\s*html\s*\{[^}]*--page-width\s*:\s*([^;}\s]+)/) || [, "980px"])[1]);
check("6 body takes its width from --page-width (980px by default); index and About keep theirs (ruling 2); every step page has one width, 1100px, from gl_style.css (addendum 2, A16)",
  /max-width:var\(--page-width, 980px\)/.test(body) && PAGES.every(p => widthOf(p) === (WIDTH[p] || "980px"))
  && get("", "body.steppage").join(";") === "max-width:1100px;margin:24px auto" && PAGES.filter(p => /^GradeLoop_(?!checkin)/.test(p)).every(p => pages[p].includes('<body class="steppage">')),
  PAGES.map(p => `${p} ${widthOf(p)}`).join(", "));
const NOT_BASE = [".card", ".card .row", ".banner", ".board", ".check li b", ".thumbs", ".steps", ".warn", ".check", ".check li"];
check("7 the selectors that name a different thing on two pages stay out of gl_style.css (ruling 3)", sheetThere && NOT_BASE.every(s => !held.has(" | " + s)),
  NOT_BASE.filter(s => held.has(" | " + s)).join(", "));
check("8 .hide is display:none !important (item 3)", get("", ".hide").join(";") === "display:none !important");
check("9 Print's look: buttons 10px 20px, h2 with no top margin (item 2, ruling of 11:10)",
  /padding:10px 20px/.test(get("", "button").join(";")) && get("", "h2").join(";") === "font-size:19px;margin:0 0 8px");

let failed = 0;
for (const r of results) { if (!r.ok) failed++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${!r.ok && r.detail ? "  (" + r.detail + ")" : ""}`); }
console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
process.exit(failed ? 1 : 0);
