// Makes the four pictures of Help, docs/help_loop_stage1.svg to docs/help_loop_stage4.svg: the loop of the steps as every GradeLoop
// page draws it, with one stage's dots lit and an arrow, "You are here", to each of them.
//
//   node tools/make_help_loops.js           writes the four files
//   node tools/make_help_loops.js --check   writes nothing; fails when a file is not what this makes from today's loop
//
// The drawing itself is GLW.loopSVG in gl_workspace.js and the colors are those of gl_style.css, light and dark; nothing is drawn twice.
"use strict";
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), W = require("../gl_workspace.js");
const css = fs.readFileSync(path.join(ROOT, "gl_style.css"), "utf8"), NAMES = ["bg", "fg", "accent", "names", "nonames", "none", "later"];
const colors = block => NAMES.map(n => { const m = block.match(new RegExp(`--${n}:(#[0-9a-fA-F]+)`)); return m ? `--${n}:${m[1]};` : ""; }).join(" ");
const LIGHT = colors(css.match(/^:root \{[^}]*\}/m)[0]), DARK = colors(css.match(/@media \(prefers-color-scheme: dark\) \{ :root \{[^}]*\}/)[0]);
// where the words stand, and the arrow to each lit dot
const STAGES = [
  { name: "Check in", steps: ["checkin"], words: [-74, 71], arrows: ["M8,64 L50,64"] },
  { name: "Typeset and publish", steps: ["author"], words: [200, -30], arrows: ["M200,-20 L200,20"] },
  { name: "Take in the work", steps: ["examday", "scan", "names"], words: [640, -30], arrows: ["M560,-34 C490,-30 446,-10 430,28", "M640,-20 L640,20", "M720,-34 C800,-28 812,70 788,152"] },
  { name: "Grade and return", steps: ["reader", "grade", "return"], words: [420, 196], arrows: ["M500,204 C560,214 602,240 622,284", "M420,208 L420,280", "M340,204 C280,214 238,240 218,284"] }];
const TITLES = Object.fromEntries([...W.loopSVG({ mode: "step" }).matchAll(/data-step="(\w+)" data-t="([^"]*)"/g)].map(m => [m[1], m[2]])), ALL = Object.keys(TITLES);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const alt = n => `The loop of eight steps, with ${list(STAGES[n].steps.map(s => TITLES[s]))} lit and an arrow, You are here: stage ${n + 1} of 4, ${STAGES[n].name}.`;
function picture(n) {
  const g = STAGES[n]; let s = W.loopSVG({ mode: "step" });
  s = s.replace(/<svg [^>]*>/, "").replace("</svg>", "").replace(/<a [^>]*>|<\/a>|<title>[^<]*<\/title>/g, "").replace(/<g class="st[^"]*"[^>]*data-step="(\w+)"[^>]*>/g, (m, id) => `<g class="st ${g.steps.includes(id) ? "on" : "dim"}">`).replace(/^\s*\n/gm, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -66 990 470" width="990" height="470" role="img" aria-label="${alt(n)}">
<!-- made by tools/make_help_loops.js from the loop in gl_workspace.js; change that, not this -->
<style>
  :root { ${LIGHT} }
  @media (prefers-color-scheme: dark) { :root { ${DARK} } }
  text { font-family:"Proxima Nova", Arial, Helvetica, sans-serif; }
  .seg { fill:none; stroke-width:14; stroke-linecap:round; } .seg.names { stroke:var(--names); } .seg.nonames { stroke:var(--nonames); } .seg.none { stroke:var(--none); } .seg.next { stroke:var(--none); stroke-dasharray:2 22; }
  .t { font-size:24px; fill:var(--fg); font-weight:700; } .dim .t { fill:var(--later); font-weight:400; }
  circle { fill:var(--bg); stroke:var(--none); stroke-width:3; } .on circle { fill:var(--accent); stroke:var(--accent); stroke-width:8; }
  .you { font-size:24px; font-weight:700; fill:var(--accent); } .to { fill:none; stroke:var(--accent); stroke-width:5; stroke-linecap:round; } .head { fill:var(--accent); }
</style>
<defs><marker id="head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path class="head" d="M0,0 L10,5 L0,10 z"/></marker></defs>
<rect x="-150" y="-66" width="990" height="470" fill="var(--bg)"/>
${s.trim()}
${g.arrows.map(d => `<path class="to" d="${d}" marker-end="url(#head)"/>`).join("\n")}
<text class="you" x="${g.words[0]}" y="${g.words[1]}" text-anchor="middle">You are here</text>
</svg>
`;
}
if (require.main === module) { let bad = 0;
  STAGES.forEach((g, n) => { const f = path.join(ROOT, "docs", `help_loop_stage${n + 1}.svg`), t = picture(n);
    if (process.argv.includes("--check")) { const ok = fs.existsSync(f) && fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") === t; if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  docs/help_loop_stage${n + 1}.svg is what the loop gives today`); }
    else { fs.writeFileSync(f, t); console.log(`<p><img src="docs/help_loop_stage${n + 1}.svg" alt="${alt(n)}" width="640"></p>`); } });
  process.exit(bad ? 1 : 0); }
module.exports = { picture, alt, STAGES, ALL };
