// GradeLoop: drawing text and mathematics as a page, in one place.
//
// Typeset draws the exam's pages with it (GradeLoop_print.html), and the pages an assignment's typed answers are set on use
// the same one: the mathematics is set by KaTeX, and the browser lays the text out and draws it, at 300 dpi, on white.
// Each page brings its own text, its own stylesheet and its own size; which words are mathematics is each page's own rule.
//
// Moved unchanged out of GradeLoop_print.html (1.5). Needs lib/katex (katex.min.js loaded before this file).
// Runs in the browser only (window.GLTY).
"use strict";
(function (root) {
  const MM = 96 / 25.4;                                  // CSS pixels per mm
  const DPI = 300;
  const escH = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function math(tex, display, ctx) {
    // trust stays off: the exam's mathematics may not add links, classes, ids, styles or data attributes to the page
    // (\href, \htmlClass, \htmlId, \htmlStyle, \htmlData), whatever the KaTeX version (1.2 ships KaTeX 0.19.1)
    try { return katex.renderToString(tex, { displayMode: display, throwOnError: true, output: "html", strict: "ignore", trust: false }); }
    catch (e) { ctx.problems.push(`${ctx.name}: the mathematics "${tex.length > 60 ? tex.slice(0, 57) + "..." : tex}" cannot be typeset (${String(e.message || e).replace(/^KaTeX parse error:\s*/, "").slice(0, 90)}); write it in standard LaTeX.`);
      return `<span class="bad">${escH(tex)}</span>`; }
  }
  // ---------------------------------------------------------------- drawing a page at 300 dpi
  let FONTCSS = null;
  async function fontCSS() {
    if (FONTCSS) return FONTCSS;
    let css = await (await fetch("lib/katex/katex.min.css")).text();
    const urls = [...new Set([...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]))];
    for (const u of urls) {
      const b = new Uint8Array(await (await fetch("lib/katex/" + u)).arrayBuffer());
      let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
      css = css.split("url(" + u + ")").join(`url(data:font/woff2;base64,${btoa(s)})`);
    }
    css = css.replace(/,url\(fonts\/[^)]+\.(woff|ttf)\) format\("(woff|truetype)"\)/g, "");
    return (FONTCSS = css);
  }
  // One page's HTML, w by h mm, in the stylesheet css (its rules sit under .glprint): a canvas at 300 dpi
  async function drawPage(pgHTML, size) {
    const css = await fontCSS();
    const w = size.w * MM, h = size.h * MM;
    const xhtml = new XMLSerializer().serializeToString(Object.assign(document.createElement("div"), { innerHTML: pgHTML }));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject x="0" y="0" width="${w}" height="${h}">` +
      `<div xmlns="http://www.w3.org/1999/xhtml" class="glprint" style="width:${w}px;height:${h}px;background:#fff"><style>${css.replace(/</g, "\\3c ")}${size.css || ""}</style>${xhtml}</div></foreignObject></svg>`;
    const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    const s = DPI / 96, c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  root.GLTY = { math, fontCSS, drawPage, escH, MM, DPI };
})(window);
