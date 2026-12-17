// The door's loop (index.html), made from About's (about.html), so the two never drift (work order of 16 December
// 2026, 19:25, item 2). The door's differences, and only these: no links (the stations are not links on the door); the
// Check-in point marked "start" and labelled "Start here"; the middle reads "Every exam starts at Check-in" and "then
// follows the loop, one step at a time.", with no id, so gl_workspace.js neither lights it nor writes an exam name in it.
// Used by tests/check_entrance.js to check the door's copy, and to make it.
"use strict";
const LOOP_CSS = [/\/\* the loop: the one memorable thing on the page \*\/[\s\S]*?@media \(prefers-color-scheme:dark\)\{\.st\.done \.n\{fill:#022851\}\}/];
function aboutLoop(aboutHtml) { const m = String(aboutHtml).match(/<svg viewBox="-150 -44 1070 424"[\s\S]*?<\/svg>/); return m ? m[0] : ""; }
function doorLoop(aboutHtml) {
  let svg = aboutLoop(aboutHtml);
  svg = svg.replace(/<a [^>]*>/g, "").replace(/<\/a>/g, "");
  svg = svg.replace('<g class="st ck" id="st0"', '<g class="st ck start" id="st0"');
  svg = svg.replace(/(<g class="st ck start" id="st0"[\s\S]*?<text class="t"[^>]*>)Check-in(<\/text>)/, "$1Start here$2");
  // the door's Start here point: a plain gold dot, no tick, the size of a numbered station (19:30 fixes, item 1)
  const r = (svg.match(/<g class="st" id="st1"[^>]*>\s*<circle [^>]*r="(\d+)"/) || [])[1];
  svg = svg.replace(/(<g class="st ck start" id="st0"[^>]*>\s*<circle [^>]*)r="\d+"/, `$1r="${r}"`);
  svg = svg.replace(/(<g class="st ck start" id="st0"[^>]*>\s*<circle [^>]*\/>)\s*<text class="n"[^>]*>[^<]*<\/text>/, "$1");
  svg = svg.replace(/<div xmlns="http:\/\/www\.w3\.org\/1999\/xhtml" class="midbox" id="mid" aria-live="polite">[\s\S]*?<\/div>/,
    '<div xmlns="http://www.w3.org/1999/xhtml" class="midbox"><b>Every exam starts at Check-in</b><span>then follows the loop, one step at a time.</span></div>');
  return svg;
}
// the loop's own style rules, the same block on both pages
function loopCSS(html) { const m = String(html).match(LOOP_CSS[0]); return m ? m[0] : ""; }
module.exports = { aboutLoop, doorLoop, loopCSS };
