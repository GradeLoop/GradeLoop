// Opening a PDF while another is being closed (order of 27 December 2026, 15:36). A page's PDFs share one worker, and pdf.js
// refuses to open one while another is being closed: "PDFWorker.create - the worker is being destroyed". Typeset closes a
// small PDF as it starts, so a quick press on Publish could meet it. openPdf and closePdf (gl_workspace.js) take turns.
//   node tests/check_pdf_turns.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// Two invented one-page PDFs, made here; no student. Serves this folder on http://127.0.0.1:8840, GET only. Ends with PASS or FAIL.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, ".."), PORT = 8840, B = `http://127.0.0.1:${PORT}/`, T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".wasm": "application/wasm" };
let n = 0, ok = 0; const check = (name, good, why = "") => { n++; if (good) ok++; console.log(`${good ? "PASS" : "FAIL"}  ${name}${good ? "" : `  (${why})`}`); };
const srv = http.createServer((q, r) => { const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r)); const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME } : {});
  try {
    const p = await b.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message)); await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => {
      const pdf = w => ({ data: new TextEncoder().encode(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} 10]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF`) });
      const wide = async d => (await d.getPage(1)).getViewport({ scale: 1 }).width, tryIt = async fn => { try { return await fn(); } catch (e) { return String(e.message).split("\n")[0]; } }, out = {};
      out.closing = await tryIt(async () => { const a = await GLW.openPdf(pdf(11)), end = GLW.closePdf(a), c = await GLW.openPdf(pdf(12)); await end; const w = await wide(c); await GLW.closePdf(c); return w; });
      out.opening = await tryIt(async () => { const a = await GLW.openPdf(pdf(13)), next = GLW.openPdf(pdf(14)), end = GLW.closePdf(a), c = await next; await end; const w = await wide(c); await GLW.closePdf(c); return w; });
      out.other = await tryIt(async () => { const a = await GLW.openPdf(pdf(15)), c = await GLW.openPdf(pdf(16)); await GLW.closePdf(a); const w = await wide(c); await GLW.closePdf(c); return w; });
      out.many = await tryIt(async () => { const ws = await Promise.all([...Array(12).keys()].map(async i => { const d = await GLW.openPdf(pdf(20 + i)), w = await wide(d); await GLW.closePdf(d); return w; })); return ws.join(); });
      out.bad = await tryIt(async () => { const e = await tryIt(() => GLW.openPdf({ data: new Uint8Array([1, 2, 3]) })), d = await GLW.openPdf(pdf(40)), w = await wide(d); await GLW.closePdf(d); return [typeof e, w].join(); });
      return out;
    });
    check("T1 a PDF opened while another is being closed opens", r.closing === 12, r.closing);
    check("T2 a PDF closed while another is being opened: the other opens", r.opening === 14, r.opening);
    check("T3 closing one PDF leaves another, already open, readable", r.other === 16, r.other);
    check("T4 twelve at once, each opened, read and closed", r.many === [...Array(12).keys()].map(i => 20 + i).join(), r.many);
    check("T5 a file that is no PDF is refused, and the next PDF opens", r.bad === "string,40", r.bad);
    check("T6 no page error", !errs.length, errs.join(" | "));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 600)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
