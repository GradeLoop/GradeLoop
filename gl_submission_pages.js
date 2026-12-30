// GradeLoop: an assignment's answer pages, drawn from a student's typed answers and images (E137, E140, E142).
//
// One PDF for each student, in the form Sort and match writes for a scanned exam: page 1 is the cover with the booklet
// number, then the pages of exam\exam.json, each answer in the box the layout gives it. Check for names, AI assistance,
// Grade and Return then work on it as on a scanned booklet. This file makes no layout of its own.
//   Typed text   drawn by the browser at 300 dpi and placed as a picture: black Liberation Sans on white, its mathematics
//                set by gl_typeset.js, as Typeset sets an exam's. It stays clear of where Return prints the score and the comment.
//   Images       drawn again, upright and on white, so nothing hidden in the photo (a place, an author) is carried over.
//   Handwriting  each crop on a page of its own, drawn again as an image is.
//   No answer    a white page.
// What a student typed is never dropped: mathematics that cannot be typeset, or that would hide or cover something, is
// shown as typed with a mark; a character that cannot be drawn is shown as its code.
// Runs in the browser only (window.GLB). Needs pdf-lib, fontkit, lib/katex, gl_typeset.js, gl_answer_pages.js, gl_submissions.js.
"use strict";
(function (root) {
  const PT = 72 / 25.4;                                             // PDF points per mm
  const INSET = { top: 8, bottom: 7, side: 5 };                     // mm inside the box: Return's score and comment go there
  const SIZES = [10.5, 10, 9, 8];                                   // pt: the first that fits (E140)
  const SPARE = 12;                                                 // mm drawn beyond the text's area, to see what runs over
  const INK = 170;                                                  // the exam route's grey for a mark (gl_workspace.js, inkMarks)
  const MOST_PIXELS = 100e6;                                        // one image
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const code = ch => "[U+" + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, "0") + "]";

  // Mathematics that would show the grader less than was typed: commands that hide, recolor, cover or shrink, that define
  // other commands or choose between texts, and a % (KaTeX drops the rest of the line after it: "$50% of V$").
  const HIDES = /\\(?:[hv]?phantom|(?:text|bg)?color|f?colorbox|smash|(?:math)?[lrc]lap|rule|raisebox|m?kern|[hm]skip|hspace|tiny|def|gdef|edef|xdef|let|futurelet|global|long|(?:re)?newcommand|providecommand|mathchoice|TextOrMath|char|includegraphics|html[A-Za-z]*|href|url)(?![A-Za-z])|\\@|(?:^|[^\\])(?:\\\\)*%/;

  // type: gl_typeset.js's functions; fontBytes: Liberation Sans; words: { bad, more }, the two lines printed on a page
  async function make({ type, fontBytes, words }) {
    let bin = ""; for (let i = 0; i < fontBytes.length; i += 0x8000) bin += String.fromCharCode(...fontBytes.subarray(i, i + 0x8000));
    const CSS = `@font-face { font-family:"GL Answer"; src:url(data:font/ttf;base64,${btoa(bin)}); }
      .glprint .ans { font-family:"GL Answer",sans-serif; color:#000; line-height:1.2; white-space:pre-wrap; overflow-wrap:anywhere; tab-size:4; margin:0; }
      .glprint .ans .katex-display { margin:.35em 0; text-align:left; } .glprint .ans .katex-display > .katex { text-align:left; }
      .glprint .ans .asis { border:1px dashed #000; padding:0 2px; } .glprint .ans .asis i { font-size:.8em; }
      .glprint .ans .more { display:block; font-weight:bold; border-top:1px solid #000; margin-top:2px; }`;
    const font = root.fontkit.create(fontBytes);
    // the page the text is measured on: the same stylesheet, out of sight
    const st = document.createElement("style"); st.textContent = (await type.fontCSS()) + CSS; document.head.appendChild(st);
    const host = document.createElement("div"); host.className = "glprint"; host.setAttribute("aria-hidden", "true");
    host.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden"; document.body.appendChild(host);
    await document.fonts.load('10px "GL Answer"');

    // ---- characters
    const seen = new Map(), pad = document.createElement("canvas"); pad.width = pad.height = 48;
    const g = pad.getContext("2d", { willReadFrequently: true });
    const stamp = ch => { g.fillStyle = "#fff"; g.fillRect(0, 0, 48, 48); g.fillStyle = "#000"; g.font = '30px "GL Answer",sans-serif'; g.fillText(ch, 6, 36); return g.getImageData(0, 0, 48, 48).data; };
    const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
    const NOTHING = stamp(""), MISSING = [stamp("\u{10FFFD}"), stamp("\uE0F5")];     // what the browser draws for a character no font has
    function canDraw(ch) {
      if (seen.has(ch)) return seen.get(ch);
      const cp = ch.codePointAt(0); let ok;
      if (ch === "\n" || ch === "\t") ok = true;
      else if (cp < 32 || (cp >= 0x7F && cp < 0xA0) || (cp >= 0xD800 && cp <= 0xDFFF) || cp === 0xFFFE || cp === 0xFFFF) ok = false;    // not allowed in a page
      else if (/[\u202A-\u202E\u2066-\u2069]/.test(ch)) ok = false;                 // these turn the order of the text around
      else if (/\s/.test(ch) || /[\p{Cf}\p{M}]/u.test(ch)) ok = true;              // spaces, joiners and accents
      else if (font.hasGlyphForCodePoint(cp)) ok = true;
      else { const d = stamp(ch); ok = !same(d, NOTHING) && !MISSING.some(m => same(d, m)); }    // from the computer's own fonts
      seen.set(ch, ok); return ok;
    }
    const plain = t => esc([...t].map(ch => canDraw(ch) ? ch : code(ch)).join(""));
    const asIs = t => `<span class="asis">${plain(t)} <i>${esc(words.bad)}</i></span>`;

    // ---- typed text, as pieces that are never cut in two: a character, or one piece of mathematics
    function piecesOf(text) {
      const out = [];
      for (const s of root.GLU.splitMath(text)) {
        if (s.kind === "text") { for (const ch of s.source) out.push({ ch }); continue; }
        let html = null;
        if (s.tex.trim() && !HIDES.test(s.tex) && [...s.tex].every(canDraw)) { const ctx = { name: "", problems: [] }, h = type.math(s.tex, s.kind === "display", ctx); if (!ctx.problems.length) html = h; }
        out.push(html ? { html, typeset: true } : { html: asIs(s.source), typeset: false });
      }
      return out;
    }
    const htmlOf = (pieces, more) => {
      let h = "", run = ""; for (const p of pieces) { if (p.ch !== undefined) { run += p.ch; continue; } if (run) { h += plain(run); run = ""; } h += p.html; }
      return h + (run ? plain(run) : "") + (more ? `<span class="more">${esc(words.more)}</span>` : "");
    };
    const area = rect => ({ w: rect[2] - rect[0] - 2 * INSET.side, h: rect[3] - rect[1] - INSET.top - INSET.bottom });
    const wrap = (h, a, pt) => `<div class="ans" style="width:${a.w * type.MM}px;font-size:${pt * 96 / 72}px">${h}</div>`;
    async function measured(h, a, pt) {
      host.innerHTML = wrap(h, a, pt); const el = host.firstChild; void el.offsetHeight; await document.fonts.ready;
      const ok = el.getBoundingClientRect().height <= a.h * type.MM + 0.5 && el.scrollWidth <= Math.ceil(a.w * type.MM) + 1; host.innerHTML = ""; return ok;
    }
    // the drawn page, and whether anything on it runs past the text's area
    async function drawn(h, a, pt) {
      const c = await type.drawPage(wrap(h, a, pt), { w: a.w + SPARE, h: a.h + SPARE, css: CSS }), s = type.DPI / 25.4, x = c.getContext("2d", { willReadFrequently: true });
      const W = Math.round(a.w * s), H = Math.round(a.h * s), d = x.getImageData(0, 0, c.width, c.height).data, gray = new Uint8Array(W * H); let over = false;
      for (let y = 0, i = 0; y < c.height; y++) for (let q = 0; q < c.width; q++, i += 4) {
        const v = (d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8;
        if (q < W && y < H) gray[y * W + q] = v; else if (v < INK && (q > W + 4 || y > H + 4)) over = true;
      }
      return { gray, W, H, over };
    }
    const trimmed = t => t.replace(/\s+$/, "");
    // Typed text on its page: { pt, page } at the first size that fits, or null when none does. cut: as much as fits at the
    // smallest size, then the line that says it goes on (a file the instructor let in).
    async function setText(text, rect, cut = false) {
      const a = area(rect), pieces = piecesOf(trimmed(text)), all = htmlOf(pieces);
      for (const pt of SIZES) { if (!(await measured(all, a, pt))) continue; const page = await drawn(all, a, pt); if (!page.over) return { pt, page, whole: true }; }
      if (!cut) return null;
      const pt = SIZES.at(-1); let lo = 0, hi = pieces.length;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (await measured(htmlOf(pieces.slice(0, m), true), a, pt)) lo = m; else hi = m - 1; }
      return { pt, page: await drawn(htmlOf(pieces.slice(0, lo), true), a, pt), whole: false };
    }

    // ---- images
    // an image's size, from its first bytes: a small file must not unfold into one that stops the page
    function jpegPixels(b) {
      for (let i = 2; i + 9 < b.length;) { if (b[i] !== 0xFF) return 0; const m = b[i + 1]; if (m === 0xFF) { i++; continue; }
        if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return ((b[i + 5] << 8) | b[i + 6]) * ((b[i + 7] << 8) | b[i + 8]); i += 2 + ((b[i + 2] << 8) | b[i + 3]); }
      return 0;
    }
    async function openImage(bytes) {
      if (bytes[0] !== 0xFF || bytes[1] !== 0xD8) throw new Error("image");                            // the format takes JPEG only
      const n = jpegPixels(bytes); if (!n || n > MOST_PIXELS) throw new Error("image");
      return createImageBitmap(new Blob([bytes], { type: "image/jpeg" }));                              // turned upright by its own mark
    }
    async function readable(bytes) { (await openImage(bytes)).close(); }
    async function redrawn(bytes, a) {
      const bm = await openImage(bytes), k = Math.min(a.w / bm.width, a.h / bm.height), w = bm.width * k, h = bm.height * k;    // mm, as large as fits
      const s = Math.min(1, w / 25.4 * type.DPI / bm.width), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s));
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(bm, 0, 0, c.width, c.height); bm.close();
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.9)); return { bytes: new Uint8Array(await blob.arrayBuffer()), w, h };
    }

    // ---- the PDF
    const deflate = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
    // answers: { unit id: { text, images } }, from GLU.checkFile. Gives the bytes, and the units whose text was cut.
    async function body(exam, number, answers) {
      const L = root.PDFLib, out = await L.PDFDocument.create(), P = exam.paper.page, W = P.width * PT, H = P.height * PT, cut = [], own = {};
      out.setTitle(number + " answer pages"); out.setSubject("layout " + exam.layout); out.setKeywords(["exam=" + number + "; layout=" + exam.layout]); out.setProducer(""); out.setCreator("");
      const helv = await out.embedFont(L.StandardFonts.Helvetica), cover = out.addPage([W, H]);
      ["Assignment number (for matching only; graders: nothing to grade on this page)", number, "Layout " + exam.layout]              // Sort and match's cover, on an assignment
        .forEach((t, j) => cover.drawText(t, { x: 64.8, y: H - 83 - 9 - j * 14, size: 9, font: helv, color: L.rgb(0, 0, 0) }));
      const at = new Map(); for (const b of exam.boxes) for (const p of b.pieces) at.set(p.page, { b, p });
      // the layout's pages, then a page for each handwritten page over its part's maximum that the instructor let in (H1)
      const gave = b => (answers[b.unit_id] || { images: [] }).images.length, isHand = b => b.pieces.some(p => p.kind === "page");
      const over = exam.boxes.filter(isHand).flatMap(b => Array.from({ length: Math.max(0, gave(b) - b.pieces.length) }, (_, i) => ({ b, p: { kind: "page", k: b.pieces.length + i + 1, rect_mm: b.rect_mm } })));
      for (const k of [...root.GLP.answerPages(exam), ...over]) {
        const page = out.addPage([W, H]), here = typeof k === "number" ? at.get(k) : k, ans = here && answers[here.b.unit_id];
        // the pages of each answer, by their place in this file: for a handwritten part, the pages handed in, or one when there is none (E203); for any other, all of its pages
        if (here) { const o = own[here.b.unit_id] ||= [], n = gave(here.b); if (!isHand(here.b) || here.p.k <= n || (!o.length && here.p.k === 1)) o.push(out.getPageCount()); }
        // what this page is, above the answer's box, so no cut-out of the answer holds it (item 12). An empty page says it too
        if (here) { const n = here.b.pieces.filter(p => p.kind === "image").length, pp = here.p.k <= Math.max(1, gave(here.b)) ? Math.max(1, gave(here.b)) : here.b.pieces.length, what = here.p.kind === "page" ? (pp > 1 ? `page ${here.p.k} of ${pp}` : "page") : here.p.kind === "typed" ? "typed answer" : n > 1 ? `picture ${here.p.k} of ${n}` : "picture";
          page.drawText(`${here.b.name}, ${what}`.replace(/[^\x20-\x7e]/g, "?"), { x: here.p.rect_mm[0] * PT, y: H - Math.max(5, here.p.rect_mm[1] - 6) * PT, size: 12, font: helv, color: L.rgb(0, 0, 0) }); }
        if (!ans) continue;
        const R = here.p.rect_mm, a = area(R), x0 = (R[0] + INSET.side) * PT, top = H - (R[1] + INSET.top) * PT;
        if (here.p.kind === "typed") {
          if (ans.text === null) continue;
          const t = await setText(ans.text, R, true); if (!t.whole) cut.push(here.b.unit_id);
          const ref = out.context.register(out.context.stream(await deflate(t.page.gray), { Type: "XObject", Subtype: "Image", Width: t.page.W, Height: t.page.H, ColorSpace: "DeviceGray", BitsPerComponent: 8, Filter: "FlateDecode" }));
          const name = page.node.newXObject("Typed", ref);
          page.pushOperators(L.pushGraphicsState(), L.concatTransformationMatrix(a.w * PT, 0, 0, a.h * PT, x0, top - a.h * PT), L.drawObject(name), L.popGraphicsState());
        } else {
          const img = ans.images[here.p.k - 1]; if (!img) continue;
          const r = await redrawn(img, a), e = await out.embedJpg(r.bytes); page.drawImage(e, { x: x0, y: top - r.h * PT, width: r.w * PT, height: r.h * PT });
        }
      }
      return { bytes: await out.save({ useObjectStreams: false }), cut, pages: own };
    }
    const typedRect = (exam, id) => exam.boxes.find(b => b.unit_id === id).pieces.find(p => p.kind === "typed").rect_mm;
    return { body, readable, setText, piecesOf, canDraw, fits: exam => async (text, unit) => !!(await setText(text, typedRect(exam, unit.id))) };
  }

  // whether exam.json can be filled: every page holds one piece at most, inside the paper, and every unit has its pieces
  function layoutOk(exam) {
    const P = exam.paper && exam.paper.page, used = new Set(); if (!P || !Array.isArray(exam.boxes) || !exam.boxes.length || !Array.isArray(exam.identity)) return false;
    return exam.boxes.every(b => b.unit_id && Array.isArray(b.pieces) && b.pieces.length && b.pieces.every(p => {
      const r = p.rect_mm, ok = ["typed", "image", "page"].includes(p.kind) && root.GLP.bodyPage(p, exam) && !used.has(p.page) && Array.isArray(r) && r.length === 4
        && r[0] >= 0 && r[1] >= 0 && r[2] <= P.width && r[3] <= P.height && r[2] - r[0] > 40 && r[3] - r[1] > 40; used.add(p.page); return ok; }));
  }
  // A typed answer as Grade shows it: the same text, and the same rule for its mathematics, as on the answer page. What the
  // page shows as typed (with the mark) is shown as typed here too. The result is safe to put in a page.
  function answerHTML(text) {
    const plain = t => esc(t.replace(/[\u202A-\u202E\u2066-\u2069\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g, code));
    return root.GLU.splitMath(text).map(s => {
      if (s.kind === "text") return plain(s.source);
      if (s.tex.trim() && !HIDES.test(s.tex)) try { return root.katex.renderToString(s.tex, { displayMode: s.kind === "display", throwOnError: true, strict: false, trust: false }); } catch (e) { /* as typed */ }
      return `<span class="asis">${plain(s.source)}</span>`; }).join("");
  }
  root.GLB = { answerHTML, make, layoutOk, INSET, SIZES, HIDES };
})(window);
