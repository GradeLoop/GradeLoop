// Check the ink rule (G1, E35, C13): GLW.trimBlank on GradeLoop's own test set, tests/check_for_names, and on drawn cases.
//
//   cd <the GradeLoop folder>
//   node tests/check_ink.js
//
// Needs Node 18 or later and Playwright with Chromium (one worker). The verdict read is GLW.trimBlank(canvas, 100 / 25.4)
// .cut === "blank", at the test set's 100 dpi. Expected: every planted box (29), every box with working or a trap is not
// blank; the 49 empty boxes of set 1 are blank (QAF161_q1g's dust speck included, C13). Drawn here, each not blank: faint
// writing at grey 160, one thin steep stroke 2 pixels wide, and a small name in a corner. Planted fault it must catch: the
// 1.3 rule (a row counts only with more than 3 dark pixels), which calls the thin stroke blank.
"use strict";
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, ".."), SET = path.join(ROOT, "tests", "check_for_names");
const WORKING = ["QAF163_q1c", "QAF163_q1g", "QAF163_q2b", "QAF163_q2d"];
const results = [], check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

(async () => {
  const boxes = [];
  for (const s of ["set1", "set2"]) for (const r of JSON.parse(fs.readFileSync(path.join(SET, s, "truth.json"), "utf8")))
    boxes.push({ set: s, box: r.box, planted: r.expected.length > 0, data: "data:image/png;base64," + fs.readFileSync(path.join(SET, s, r.box + ".png")).toString("base64") });
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage();
    // a page of GradeLoop's own address, with no security policy of its own, holding gl_workspace.js (nothing leaves the test)
    await p.route("http://gl.test/**", r => { const f = new URL(r.request().url()).pathname.slice(1);
      if (f === "ink.html") return r.fulfill({ contentType: "text/html", body: '<!doctype html><html><body><script src="gl_workspace.js"></script></body></html>' });
      const fp = path.join(ROOT, f); return fs.existsSync(fp) ? r.fulfill({ path: fp }) : r.fulfill({ status: 404, body: "" }); });
    await p.goto("http://gl.test/ink.html"); await p.waitForFunction(() => !!window.GLW);
    const verdicts = await p.evaluate(async list => {
      const out = {};
      for (const b of list) { const im = new Image(); im.src = b.data; await im.decode();
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0);
        out[b.set + "/" + b.box] = GLW.trimBlank(c, 100 / 25.4).cut === "blank" ? "blank" : "written"; }
      // the drawn cases: 750 by 390 at 100 dpi, ruled at grey 200
      const drawn = f => { const c = document.createElement("canvas"); c.width = 750; c.height = 390; const x = c.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, 750, 390); x.strokeStyle = "rgb(200,200,200)"; x.setLineDash([4, 4]);
        for (let y = 40; y < 390; y += 25) { x.beginPath(); x.moveTo(0, y); x.lineTo(750, y); x.stroke(); } x.setLineDash([]); f(x);
        return GLW.trimBlank(c, 100 / 25.4).cut === "blank" ? "blank" : "written"; };
      out.drawn_faint = drawn(x => { x.fillStyle = "rgb(160,160,160)"; x.font = "28px sans-serif"; x.fillText("V = 3.2 V", 120, 150); });
      out.drawn_onestroke = drawn(x => { x.fillStyle = "#222"; for (let k = 0; k < 37; k++) x.fillRect(300 + Math.round(k * 0.3), 150 + k, 2, 1); });
      out.drawn_cornername = drawn(x => { x.fillStyle = "#222"; x.font = "11px sans-serif"; x.fillText("Pat Example99", 610, 360); });
      out.drawn_empty = drawn(() => {});
      return out;
    }, boxes);
    const v = k => verdicts[k];
    const planted = boxes.filter(b => b.planted), traps = boxes.filter(b => b.set === "set2" && !b.planted);
    const work = boxes.filter(b => b.set === "set1" && WORKING.includes(b.box)), empty = boxes.filter(b => b.set === "set1" && !b.planted && !WORKING.includes(b.box));
    check(`INK1 every planted box (${planted.length}) is not blank, faint and tiny included`, planted.length === 29 && planted.every(b => v(b.set + "/" + b.box) === "written"), planted.filter(b => v(b.set + "/" + b.box) !== "written").map(b => b.box).join(", "));
    check(`INK2 every box with working (4) and every trap (${traps.length}) is not blank`, work.length === 4 && traps.length === 10 && [...work, ...traps].every(b => v(b.set + "/" + b.box) === "written"), [...work, ...traps].filter(b => v(b.set + "/" + b.box) !== "written").map(b => b.box).join(", "));
    check(`INK3 the ${empty.length} empty boxes of set 1 are blank, QAF161_q1g's dust speck included (C13)`, empty.length === 49 && empty.every(b => v(b.set + "/" + b.box) === "blank"), empty.filter(b => v(b.set + "/" + b.box) !== "blank").map(b => b.box).join(", "));
    check("INK4 drawn: faint writing at grey 160, one thin steep stroke and a small name in a corner are not blank; an empty ruled box is blank",
      v("drawn_faint") === "written" && v("drawn_onestroke") === "written" && v("drawn_cornername") === "written" && v("drawn_empty") === "blank", JSON.stringify({ f: v("drawn_faint"), s: v("drawn_onestroke"), c: v("drawn_cornername"), e: v("drawn_empty") }));
  } finally { await browser.close(); }
  const bad = results.filter(r => !r.ok);
  for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok || !r.detail ? "" : "  (" + r.detail + ")"}`);
  console.log(bad.length ? `FAIL (${bad.length} of ${results.length} checks failed)` : `PASS (${results.length} checks)`);
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e.stack || e)); process.exit(1); });
