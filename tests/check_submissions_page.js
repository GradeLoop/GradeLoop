// Check the page that takes in an assignment's submissions, and that the steps after it run on what it writes
// (order 0600 of 24 December 2026, D1 to D4; E137, E140, E142).
//
//   cd <the GradeLoop folder>
//   node tests/check_submissions_page.js [folder]     (Node 22 or later, Playwright, one worker; about two minutes)
//
// An invented class of nine (numbers start with 99) and a download named as Canvas names one, made here and put in the
// browser's private storage. Each later step is the shipped page, not changed for this. The model on this computer is a
// stand-in; no AI provider is called. With a folder named, two answer pages are saved there as pictures, to look at.
// Serves this folder on http://127.0.0.1:8823, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib");
const F = require("./submissions_fixture.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8823, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now(), J = JSON.stringify, SHOW = process.argv[2], results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  (" + (typeof detail === "string" ? detail : J(detail)).slice(0, 1500) + ")" : ""}`); };

// ---- the class
const SID = i => "99000000" + i, CID = i => String(120100 + i), NAME = i => `Testfam${i}, Testgiv${i}`, CN = i => `testfam${i}testgiv${i}`;
const classlist = "student_id,name,section\n" + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `${SID(i)},"${NAME(i)}",ENG 99 001 WQ 2027\n`).join("");
const gradebook = "Student,ID,SIS User ID,SIS Login ID,Section,Homework 1 (987)\n    Points Possible,,,,,30\n" + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `"${NAME(i)}",${CID(i)},${SID(i)},login99${i},ENG 99 001 WQ 2027,\n`).join("");
// a photo's hidden data: turned a quarter, an author and a place; the picture itself is not touched
function withHidden(jpg) {
  const author = Buffer.from("Testfam1 Author\0"), t = Buffer.alloc(38); t.write("II*\0", 0, "latin1"); t.writeUInt32LE(8, 4); t.writeUInt16LE(2, 8);
  t.writeUInt16LE(0x112, 10); t.writeUInt16LE(3, 12); t.writeUInt32LE(1, 14); t.writeUInt16LE(6, 18); t.writeUInt16LE(0x13B, 22); t.writeUInt16LE(2, 24); t.writeUInt32LE(author.length, 26); t.writeUInt32LE(38, 30);
  const seg = (m, b) => { const h = Buffer.from([0xff, m, 0, 0]); h.writeUInt16BE(b.length + 2, 2); return Buffer.concat([h, b]); };
  return Buffer.concat([jpg.subarray(0, 2), seg(0xE1, Buffer.concat([Buffer.from("Exif\0\0"), t, author])), seg(0xFE, Buffer.from("GPS 38.5382N Testplace99")), jpg.subarray(2)]);
}
// everything in a PDF that can be read: its bytes, and every packed stream unpacked
function pdfInside(b) {
  const parts = [b.toString("latin1")]; let at = 0, s;
  while ((s = b.indexOf("stream", at)) >= 0) { at = s + 6; if (b.subarray(s - 3, s).toString() === "end") continue; const from = b[at] === 13 ? at + 2 : at + 1, e = b.indexOf("endstream", from); if (e < 0) break;
    try { const u = zlib.inflateSync(b.subarray(from, e), { finishFlush: zlib.constants.Z_SYNC_FLUSH }); if (u.length < 1e6) parts.push(u.toString("latin1")); } catch (x) {} at = e; }
  return parts.join("\n").replace(/<([0-9A-Fa-f]{4,})>/g, (_, h) => "<" + Buffer.from(h, "hex").toString("latin1") + ">" + _);
}

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  // a browser with a profile folder of its own (as in check_tabs.js): without one, the hidden browser ends when a page keeps a folder handle
  const PROF = fs.mkdtempSync(path.join(require("os").tmpdir(), "gradeloop_submissions_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: true, viewport: { width: 1400, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  try {
    const p = await b.newPage(), errs = [], outside = [], asked = [], sent = []; p.setDefaultTimeout(120000); p.on("pageerror", e => errs.push(e.message));
    let named = null;                                            // the booklet whose typed answer holds a name
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: J(o) });
      if (u === "http://127.0.0.1:11434/api/tags") return json({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] });
      if (u === "http://127.0.0.1:11434/api/chat") { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); asked.push(box);
        return json({ done_reason: "stop", message: { content: J({ handwriting: "working", names: box === `${named}/1(b)` ? ["Testfam2"] : [], numbers: [], emails: [] }) } }); }
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access", "access-control-allow-methods": "GET, POST" };
      if (u.startsWith("https://api.anthropic.com/v1/messages")) {               // the AI provider's stand-in: nothing leaves the test
        if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
        const body = r.request().postData() || "", suggest = /^GradeLoop kind: categorize_suggest/.test(JSON.parse(body).system || ""); sent.push({ suggest, body });
        return r.fulfill({ contentType: "application/json", headers: cors, body: J({ content: [{ type: "text", text: suggest ? "@@ITEM 1 met\ninvented\n@@ITEM 2 not_met\ninvented\n@@REVIEW no\n@@END" : "invented reading\n@@FLAGS none\n@@END" }], usage: { input_tokens: 1000, output_tokens: 200 }, stop_reason: "end_turn" }) }); }
      outside.push(u); return r.abort(); });

    // ---- the assignment folder, as Publish leaves it, and the class list
    await p.goto(B + "GradeLoop_submissions.html" + V());
    const [jpg, png] = await p.evaluate(async () => { const c = document.createElement("canvas"); c.width = 1200; c.height = 800; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 1200, 800); x.fillStyle = "#111"; x.fillRect(100, 60, 1000, 30); x.font = "80px sans-serif"; x.fillText("TOP of a drawing", 200, 300);
      const url = t => c.toDataURL(t, 0.9).split(",")[1]; return [url("image/jpeg"), url("image/png")]; }).then(a => a.map(x => Buffer.from(x, "base64")));
    const units = F.EXAM.boxes.map((x, n) => ({ n, name: x.name, points: x.points, ...F.RECORD.units[n] }));
    const rubric = i => ({ question: F.EXAM.boxes[i].name, points: F.EXAM.boxes[i].points, mode: "add", answer: "invented", items: [{ id: "a", pts: F.EXAM.boxes[i].points, text: "right" }, { id: "none", pts: 0, text: "none" }], status: "approved", approved_by: "A. Tester99", approved_at: "2027-01-04T00:00:00Z" });
    const folder = { "exam/exam.json": J(F.EXAM), "exam/publish.json": J(F.PUBLISHED), "record/v2/exam_record.json": J({ units }), "classlist/classlist.csv": classlist, "classlist/gradebook_99.csv": gradebook };
    for (const i of [0, 1, 2, 3]) { folder[`exam/questions/q0${i}.png`] = png; folder[`grading/rubric/q0${i}.json`] = J(rubric(i)); }
    const put = (dir, files) => p.evaluate(async ([dir, files]) => { const top = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
      for (const [f, b64] of files) { const parts = f.split("/"); let d = top; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); } }, [dir, Object.entries(files).map(([f, x]) => [f, Buffer.from(x).toString("base64")])]);
    const tree = async (dir = "hw99") => Object.fromEntries((await p.evaluate(async dir => { const out = [], walk = async (d, pre) => { for await (const [n, h] of d.entries()) { if (h.kind === "directory") { await walk(h, pre + n + "/"); continue; }
      const u = new Uint8Array(await (await h.getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); out.push([pre + n, btoa(s)]); } };
      await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle(dir), ""); return out; }, dir)).map(([n, x]) => [n, Buffer.from(x, "base64")]));
    await put("hw99", folder);

    // ---- the download: eleven files
    const HID = withHidden(jpg), photo = { jpg: () => HID }, long = "An answer in many short lines.\n".repeat(90);
    const files = [
      [`${CN(1)}_${CID(1)}_5001_ENG99_HW1.bsz`, F.bsz({ ...photo, images: { q02: 2 }, answers: { q00: "The gain is $A_v = -g_m R_C$, or 50% less at 5\u2220 30\u00B0.\n\n$$\\int_0^T v^2\\,dt = \\frac{1}{2}$$\nBroken: $\\frac{1}{$ and hidden: $\\phantom{abc}$. \u4F60\u597D \u{1F600} \uE123\u0007" } })],
      [`${CN(2)}_LATE_${CID(2)}_5002_x.bsz`, F.bsz({ ...photo, answers: { q01: "My name is Testfam2 and I say one two three" } })],
      [`${CN(3)}_${CID(3)}_5003_x.bsz`, F.bsz({ ...photo, change: x => { x.assignment_fingerprint = F.OTHER; } })],
      [`${CN(4)}_${CID(4)}_5004_x.zip`, F.bsz(photo)],
      [`${CN(5)}_${CID(5)}_5005_x.bsz`, F.bsz({ answers: { q00: null, q01: null, q02: null, q03: null }, images: { q02: 0, q03: 0 } })],
      [`${CN(6)}_${CID(6)}_5006_x.bsz`, F.bsz({ ...photo, answers: { q00: long } })],
      [`${CN(7)}_${CID(7)}_5007_x.bsz`, F.bsz({ ...photo, answers: { q00: "the earlier file" } })],
      [`${CN(7)}_${CID(7)}_5017_x-1.bsz`, F.bsz({ ...photo, change: x => { x.student_name = NAME(7); x.assignment_fingerprint = F.OLD; } })],
      [`${CN(8)}_${CID(8)}_5008_x.bsz`, Buffer.from("this is not a zip file, whatever its name says")],
      ["strangertest_777_5010_x.bsz", F.bsz(photo)], ["ENG99_no_canvas_name.bsz", F.bsz(photo)],
    ];
    const anon = F.zip([["anon_Ab3dE_5001_x.bsz", F.bsz(photo)]]);
    await put("dl99", { "submissions.zip": F.zip(files.map(([n, x]) => [n, x, { store: true }])), "anon.zip": anon, "newer.zip": F.zip([[`${CN(1)}_${CID(1)}_5101_x.bsz`, F.bsz({ ...photo, answers: { q00: "a newer answer" } })], [`${CN(9)}_${CID(9)}_5109_x.bsz`, F.bsz({ ...photo, typedList: true })], [`${CN(8)}_${CID(8)}_5108_x.bsz`, F.bsz({ ...photo, typedList: true, after: x => { x.submission_data.q00.answer += " edited"; } })]]) });

    const until = (fn, arg, ms = 180000) => p.waitForFunction(fn, arg, { timeout: ms }), idle = async () => { await p.waitForTimeout(100); await until(() => !document.body.hasAttribute("data-gl-busy")); };
    const openPage = async () => { await p.goto(B + "GradeLoop_submissions.html" + V()); await p.evaluate(async () => { await openAssignment(await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")); }); await p.fill("#by", "A. Tester99"); };
    const takeZip = async name => { await p.evaluate(name => { window.showOpenFilePicker = async () => [await (await (await navigator.storage.getDirectory()).getDirectoryHandle("dl99")).getFileHandle(name)]; }, name); await p.click("#pickZip"); await idle(); };
    const rec = async () => JSON.parse((await tree())["identity/submissions.json"].toString()), one = (R, i, up) => R.files.find(f => f.file.startsWith(`${CN(i)}_`) && (!up || f.upload === up));

    await openPage();
    await takeZip("anon.zip"); const t0 = await tree();
    check("P1 anonymous grading: it stops before anything is written, and says so", /^These files carry no student numbers, because anonymous grading was on/.test(await p.textContent("#err")) && !Object.keys(t0).some(n => /^(identity|submissions|output)\//.test(n)), await p.textContent("#err"));
    const T0 = Date.now(); await takeZip("submissions.zip"); const secs = (Date.now() - T0) / 1000;
    const t1 = await tree(), R1 = JSON.parse((t1["identity/submissions.json"] || "null").toString()) || { files: [] }, code = f => f && f.outcome === "held" ? f.faults.at(-1).code : f && f.outcome;
    const got = [one(R1, 1), one(R1, 2), one(R1, 3), one(R1, 4), one(R1, 5), one(R1, 6), one(R1, 7, "5007"), one(R1, 7, "5017"), one(R1, 8), ...R1.files.filter(f => /^(stranger|ENG99)/.test(f.file)).sort((a, b) => a.file < b.file ? 1 : -1)].map(code);
    check("P2 each of the eleven files has the outcome its fault calls for", J(got) === J(["taken_in", "taken_in", "assignment", "ending", "taken_in", "length", "not_used", "taken_in", "payload", "student", "student"]), [got, await p.textContent("#err")]);
    const r2 = one(R1, 2), r7 = one(R1, 7, "5017"), r5 = one(R1, 5); if (r2) named = r2.number;
    check("P3 late is marked and not held; an earlier version is marked; a dropped name is recorded by place; empty units are recorded", r2.late && !one(R1, 1).late && r7.earlier && r7.version === 1 && J(r7.dropped) === '[{"key":"student_name"}]' && r5.unanswered.length === 4, [r2, r7, r5]);
    check("P4 every file is kept as it came, with its fingerprint", files.every(([n, x]) => { const f = R1.files.find(y => y.file === n); return f && f.sha256 === F.sha(x) && F.sha(t1["submissions/" + f.saved]) === f.sha256; }));
    const nums = R1.files.filter(f => f.number).map(f => f.number).sort(), bodies = pre => Object.keys(t1).filter(n => n.startsWith(pre)).map(n => n.slice(pre.length, -4)).sort(), bodies2 = pre => Object.keys(t1).filter(n => n.startsWith(pre)).map(n => n.slice(pre.length, -5)).sort();
    check("P5 one PDF by booklet number for each file taken in, in output and in grading, and the name map joins them; beside it, what the student typed", J(bodies2("submissions/typed/")) === J(nums) && nums.length === 4 && new Set(nums).size === 4 && J(bodies("grading/bodies/")) === J(nums) && J(bodies("output/bodies/")) === J(nums) && t1["identity/matches.csv"].toString().includes(`${r2.number},${SID(2)},"${NAME(2)}",matched`));
    check("P6 the grading folder: the layout and the questions as Publish made them, the rubrics kept", t1["grading/exam/exam.json"].equals(t1["exam/exam.json"]) && [0, 1, 2, 3].every(i => t1[`grading/exam/questions/q0${i}.png`].equals(png) && t1[`grading/rubric/q0${i}.json`]));
    const labels = await p.evaluate(async n => { let d = await navigator.storage.getDirectory(); for (const q of ["hw99", "output", "bodies"]) d = await d.getDirectoryHandle(q); const doc = await GLW.openPdf({ data: new Uint8Array(await (await (await d.getFileHandle(n + ".pdf")).getFile()).arrayBuffer()) }), out = [];
      for (let k = 1; k <= doc.numPages; k++) out.push((await (await doc.getPage(k)).getTextContent()).items.map(x => x.str)[0]); await GLW.closePdf(doc); return out; }, one(R1, 5).number);
    check("P7 every page of the answer PDF says what it is, an empty one too, and page 1 says Assignment number (item 12)", labels.length === 7 && /^Assignment number /.test(labels[0]) && J(labels.slice(1)) === J(F.EXAM.boxes.flatMap(b => b.pieces.map(x => `${b.name}, ${x.kind === "typed" ? "typed answer" : b.pieces.filter(y => y.kind === "image").length > 1 ? `picture ${x.k} of ${b.pieces.filter(y => y.kind === "image").length}` : "picture"}`))), labels);
    console.log(`      eleven files taken in ${secs.toFixed(1)} s, Python's start included`);

    // ---- D2: nothing in grading or output says who
    const WHO = [...Array(9)].flatMap((_, i) => [`Testfam${i + 1}`, `Testgiv${i + 1}`, CN(i + 1), SID(i + 1), CID(i + 1), `login99${i + 1}`]).concat(files.map(f => f[0]), ["_5001_", "_5017_", "Testplace99", "GPS ", "Exif", "Author", "A. Tester99"]);
    const leaks = t => Object.keys(t).filter(n => /^(grading|output)\//.test(n) && !/^grading\/(rubric|ai|results|checkout)\//.test(n)).flatMap(n => { const s = n + "\n" + (/\.pdf$/.test(n) ? pdfInside(t[n]) : t[n].toString("latin1")); return WHO.filter(w => s.toLowerCase().includes(w.toLowerCase())).map(w => [n, w]); });
    check("N1 no name, ID, Canvas number, Canvas file name, photo author or place anywhere in grading or output, PDFs unpacked", !leaks(t1).length, leaks(t1));
    check("N2 the same search finds them where they belong: the name map, the record and the original photo", ["Testfam2", SID(2)].every(w => t1["identity/matches.csv"].toString().includes(w)) && HID.includes("Testplace99") && /Testfam1/.test(HID.toString("latin1")));

    // ---- D3: each answer is in its box, cut as the later steps cut it
    const looks = await p.evaluate(async nums => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"), out = {}, PX = 7.87;
      for (const n of nums) { const doc = await GLW.openPdf({ data: new Uint8Array(await (await (await (await (await d.getDirectoryHandle("grading")).getDirectoryHandle("bodies")).getFileHandle(n + ".pdf")).getFile()).arrayBuffer()) }), o = { pages: doc.numPages, sizes: new Set(), cut: {} };
        for (let k = 1; k <= doc.numPages; k++) { const pg = await doc.getPage(k), v1 = pg.getViewport({ scale: 1 }); o.sizes.add(v1.width.toFixed(1) + "x" + v1.height.toFixed(1)); if (k === 1) { o.cover = (await pg.getTextContent()).items.map(x => x.str).join("|"); continue; }
          const vp = pg.getViewport({ scale: PX * 25.4 / 72 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); await pg.render({ canvasContext: x, viewport: vp }).promise;
          const [x0, y0, x1, y1] = [15, 20, 200.9, 312], cc = document.createElement("canvas"); cc.width = (x1 - x0 + 4) * PX; cc.height = (y1 - y0 + 4) * PX; const y = cc.getContext("2d"); y.drawImage(c, (x0 - 2) * PX, (y0 - 2) * PX, cc.width, cc.height, 0, 0, cc.width, cc.height);
          const D = y.getImageData(0, 0, cc.width, cc.height), ink = (ax, ay, bx, by) => { let s = 0; for (let j = Math.floor(ay * PX); j < by * PX; j++) for (let i = Math.floor(ax * PX); i < bx * PX; i++) if (D.data[(j * cc.width + i) * 4] < 170) s++; return s; };
          o.cut[k - 1] = { blank: GLW.trimBlank(cc, PX).cut === "blank", margins: ink(2, 2, 187, 9.5) + ink(2, 288, 187, 293), wide: ink(20, 12, 187, 30), low: ink(20, 100, 187, 200) }; if (n === nums[0] && k === 2) out.picture = c.toDataURL("image/png"); if (n === nums[0] && k === 5) out.picture2 = c.toDataURL("image/png"); }
        o.sizes = [...o.sizes]; await GLW.closePdf(doc); out[n] = o; } return out; }, [one(R1, 1).number, r5.number]);
    const L1 = looks[one(R1, 1).number], L5 = looks[r5.number], blanks = L => Object.values(L.cut).map(x => +x.blank).join("");
    check("A1 a cover and the layout's six pages, all of one size, the cover with the booklet number", L1.pages === 7 && J(L1.sizes) === '["612.0x936.0"]' && L1.cover.includes(one(R1, 1).number), [L1.pages, L1.sizes, L1.cover]);
    check("A2 every answer given is in its box; every one not given is a white box, blank by the exam route's own rule", blanks(L1) === "000000" && blanks(L5) === "111111", [blanks(L1), blanks(L5)]);
    check("A3 nothing is drawn where Return prints the score and the comment", Object.values(L1.cut).every(x => x.margins === 0), L1.cut);
    if (SHOW) { fs.mkdirSync(SHOW, { recursive: true }); fs.writeFileSync(path.join(SHOW, "typed.png"), Buffer.from(looks.picture.split(",")[1], "base64")); fs.writeFileSync(path.join(SHOW, "image.png"), Buffer.from(looks.picture2.split(",")[1], "base64")); }
    const M = await p.evaluate(() => { const k = t => DRAW.piecesOf(t).map(x => x.ch !== undefined ? "." : x.typeset ? "M" : "A").join(""); return { ok: k("$\\frac12$$$x^2$$"), bad: ["$\\frac{1}{$", "$\\phantom{a}$", "$\\color{white}x$", "$50% of x$", "$\\def\\a{b}$", "$\\nosuch$", "$\\href{http://x}{y}$", "$ $"].map(k).join(""), kept: DRAW.piecesOf("a $\\phantom{abc}$")[2].html, escaped: k("$50\\%$"),
      chars: ["\u03A9", "\u2220", "\u2225", "\u4F60", "\u{1F600}", "\uE123", "\u0007", "\u202E"].map(DRAW.canDraw).join() }; });
    check("A4 mathematics is typeset; a broken piece, or one that hides something, is shown as typed with its mark", M.ok === "MM" && M.bad === "AAAAAAAA" && M.escaped === "M" && M.kept.includes("$\\phantom{abc}$") && M.kept.includes("[as typed: could not be typeset]"), M);
    check("A5 angle, parallel, Chinese and emoji come from the computer's own fonts; what no font has, and what turns text around, becomes its code", M.chars === "true,true,true,true,true,false,false,false", M.chars);
    const fits = await p.evaluate(async () => { const R = [15, 20, 200.9, 312], T = { prose: "The output voltage follows the input. ".repeat(110).slice(0, 4000), wide: "W".repeat(4000), lines81: "a\n".repeat(80) + "a", lines90: "a\n".repeat(89) + "a", tall: "$$\\frac{\\frac{a}{b}}{\\frac{c}{d}}$$\n".repeat(40), broad: "$" + "x+".repeat(300) + "x$", oneWide: "$\\text{" + "x".repeat(400) + "}$" }, o = {};
      for (const [k, t] of Object.entries(T)) { const r = await DRAW.setText(t, R); o[k] = r && r.pt; } return o; });
    check("A6 the fit, on the drawn page: 4,000 characters of prose at 10.5 pt; 4,000 wide letters smaller; 90 short lines, tall and unbreakable mathematics do not fit", fits.prose === 10.5 && fits.wide && fits.wide < 10.5 && fits.lines81 === 8 && fits.lines90 === null && fits.tall === null && fits.oneWide === null, fits);

    // ---- let in and keep out
    const act = async (i, what, sid, pick = "other") => { const at = R => R.files.indexOf(i(R)), k = at(await rec()), c = `[data-held="${k}"]`; if (sid) await p.selectOption(c + " [data-sid]", sid); await p.click(`${c} [data-do="${what}"]`); await p.click(`${c} [data-pick="${pick}"]`); if (pick === "other") { await p.fill(c + " [data-reason]", "invented reason"); await p.click(c + " [data-save]"); } await idle(); return (await rec()).files[k]; };
    const before = await p.evaluate(() => document.querySelector('[data-code="payload"] [data-do="let_in"]') === null && [...document.querySelectorAll('[data-code="ending"] [data-do]')].map(b => { b.click(); return [...b.closest(".card").querySelectorAll("[data-pick]")].map(x => x.textContent); }));
    const says = await p.evaluate(() => ({ none: ["student", "ending", "payload", "format", "assignment", "files", "unit", "piece", "length"].map(c => heldFor(c, 0)), length: heldFor("length", 1), unit: [heldFor("unit", 0) === WORDS["26 no answers"], heldFor("unit", 1) === WORDS["26 unit"]].join(), card: [...document.querySelectorAll('[data-code="length"]')].map(c => [c.querySelector("p").textContent, c.querySelectorAll("li").length]) }));
    check("L0 a held file's sentence ends with a colon only when something is listed below it; a file with no answers section has a sentence of its own", says.unit === "true,true" && says.none.every(t => /\.$/.test(t)) && /:$/.test(says.length) && says.card.length > 0 && says.card.every(([t, n]) => n > 0 && t === says.length), says);
    const LETIN = ["Right work, wrong file type", "Late, with permission", "Late, within the grace period", "Handed in by email or another way, added by the instructor", "Other (type a reason)"], KEEP = ["Wrong file (not this assignment)", "File cannot be opened", "Empty, or no answers in it", "Damaged or changed", "A newer file from the same student replaces it", "Too late, no permission", "Other (type a reason)"];
    check("L1 a file that cannot be opened has no Let in; each button opens its own reasons, word for word as ruled (items 4 and 5)", J(before) === J([LETIN, KEEP]), before);
    const l4 = await act(R => one(R, 4), "let_in"), l8 = await act(R => one(R, 8), "kept_out"), d4 = l4.decisions[0];
    check("L2 let in and kept out, each with the name, the time and the reason", l4.outcome === "let_in" && /^\d{3}$/.test(l4.number) && d4.code === "ending" && d4.by === "A. Tester99" && d4.reason === "invented reason" && !isNaN(Date.parse(d4.at)) && l8.outcome === "kept_out" && l8.decisions[0].what === "kept_out" && !l8.number, [l4, l8]);
    // a file kept out by mistake goes back, and the record keeps both; then the Hand in again list (items 5 and 6)
    const row8 = async sel => { const k = (await rec()).files.findIndex(f => f.file === l8.file); await p.click(`[data-out="${k}"] ${sel}`); await idle(); return (await rec()).files[k]; };
    const listed = () => p.$$eval('[data-list="hand in again"] li', x => x.map(e => e.textContent)), a0 = await listed(), back8 = await row8("[data-undo]"), a1 = await listed(), dm = await act(R => one(R, 8), "kept_out", null, "damaged"), a2 = await listed(), asked8 = await row8("[data-ask]"), a3 = await listed();
    check("L6 Undo puts a kept-out file back with the held ones and keeps the first decision; damaged or changed is on the Hand in again list only once asked for", J(a0) === J([`${NAME(8)}: invented reason`]) && back8.outcome === "held" && J(back8.decisions.map(d => d.what)) === J(["kept_out", "undone"]) && !a1.length && dm.outcome === "kept_out" && dm.decisions.at(-1).reason === "Damaged or changed" && !a2.length && !!asked8.ask_again && J(a3) === J([`${NAME(8)}: the file cannot be opened`]), [a0, back8, a1, dm, a2, a3]);
    const wrongList = await p.evaluate(async () => { const f = REC.files.find(x => x.outcome === "held"), n = f.decisions.length; await decide(f, "kept_out", "A. Tester99", "permission", "x", f.student_id); await decide(f, "let_in", "A. Tester99", "wrong", "x", f.student_id); return f.outcome === "held" && f.decisions.length === n; });
    check("L7 a Let in reason cannot be saved on a Keep out, nor the other way round", wrongList);
    const l6 = await act(R => one(R, 6), "let_in"); check("L3 a long answer let in fills its page, and the record says it was cut", l6.outcome === "let_in" && J(l6.cut) === '["q00"]', l6);
    const ls = await act(R => R.files.find(f => /^stranger/.test(f.file)), "let_in", SID(3)); check("L4 a file from no known student goes to the student the instructor picks", ls.outcome === "let_in" && ls.student_id === SID(3), ls);
    const late3 = await act(R => one(R, 3), "let_in"); check("L5 an older file from a student already in does not replace the later one", late3.outcome === "not_used" && late3.why === "earlier", late3);

    // ---- the same download again, then a newer one, before and after grading begins
    const s1 = await tree(), b1 = n => F.sha(s1[`grading/bodies/${n}.pdf`]);
    await takeZip("submissions.zip"); const s2 = await tree(), R2 = JSON.parse(s2["identity/submissions.json"].toString());
    check("S1 the same download again changes no answer page and adds no file to the record", R2.files.length === 11 && R2.takes.at(-1).already_in === 11 && Object.keys(s1).filter(n => /bodies/.test(n)).every(n => s1[n].equals(s2[n])), [R2.files.length, R2.takes.at(-1)]);

    // ---- a newer file, and the copy into grading refused part-way; the same download again must finish it (order 1852, item 4)
    const copyDir = (from, to) => p.evaluate(async ([from, to]) => { const r = await navigator.storage.getDirectory(), cp = async (a, b) => { for await (const [n, h] of a.entries()) if (h.kind === "directory") await cp(h, await b.getDirectoryHandle(n, { create: true })); else { const w = await (await b.getFileHandle(n, { create: true })).createWritable(); await w.write(await h.getFile()); await w.close(); } };
      try { await r.removeEntry(to, { recursive: true }); } catch (e) { /* none */ } await cp(await r.getDirectoryHandle(from), await r.getDirectoryHandle(to, { create: true })); }, [from, to]);
    await copyDir("hw99", "snap99"); await openPage();
    await p.evaluate(n => { let k = 0; const f = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === n && ++k === 2) throw new DOMException("no space", "QuotaExceededError"); return f.apply(this, a); }; }, one(R2, 1).number + ".pdf");
    await takeZip("newer.zip"); const cut = await tree(), said = await p.textContent("#err"), n0 = one(R2, 1).number, same = t => t[`grading/bodies/${n0}.pdf`].equals(t[`output/bodies/${n0}.pdf`]);
    await openPage(); await takeZip("newer.zip"); const mended = await tree();
    check("S1b the copy into grading refused part-way: the page says it stopped; the same download again puts the newer answer pages into grading", /^Stopped: /.test(said) && !same(cut) && same(mended) && !mended[`grading/bodies/${n0}.pdf`].equals(s1[`grading/bodies/${n0}.pdf`]), [said, same(cut), same(mended)]);
    await copyDir("snap99", "hw99"); await openPage();
    // ---- a decision whose save is refused: said, not shown as made, and the same button works again
    const out0 = R2.files.filter(f => f.outcome === "kept_out"), press = async () => { await p.evaluate(() => { const d = document.querySelector("#outBox [data-undo]"); if (d) d.onclick(); }); await idle(); }, outN = async () => [JSON.parse((await tree())["identity/submissions.json"].toString()).files.filter(f => f.outcome === "kept_out").length, await p.$$eval("#outBox [data-undo]", x => x.length)];
    await p.evaluate(() => { const f = FileSystemFileHandle.prototype.createWritable; window.__no = true; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (window.__no && this.name === "submissions.json") throw new DOMException("no space", "QuotaExceededError"); return f.apply(this, a); }; });
    await press(); const d1 = await outN(), dsay = await p.textContent("#err"); await p.evaluate(() => { window.__no = false; }); await press(); const d2 = await outN();
    check("S1c a decision whose save is refused is said and not shown as made; pressed again, it is made", out0.length > 0 && J(d1) === J([out0.length, out0.length]) && /^Your decision was not saved: GradeLoop could not save to the assignment folder \(.+\)\. Check that the folder can be written, then decide again\.$/.test(dsay) && J(d2) === J([out0.length - 1, out0.length - 1]), [out0.length, d1, dsay, d2]);
    await copyDir("snap99", "hw99"); await openPage();

    // ---- the later steps, as they are: Check for names
    const inFolder = (page, call) => p.goto(B + page + V()).then(() => p.waitForTimeout(500)).then(() => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); window.showDirectoryPicker = async () => d; const who = document.getElementById("grader"); if (who) who.value = "A. Tester99"; if (typeof openFolder === "function") await openFolder(d, "exam"); }));
    await inFolder("GradeLoop_names.html"); await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent));
    const blank = await p.$$eval("[data-gl-box]", x => x.map(e => e.dataset.glBox).sort()); await p.click("#blankGo"); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent));
    check("G1 Check for names runs: the empty units are found blank, and only typed answers are looked at", J(blank) === J(["1(a)", "1(b)", "1(c)"].map(q => `${r5.number}/${q}`)) && asked.length === 6 * 3 && !asked.some(x => /1\(d\)/.test(x)), [blank, asked]);
    const shown = () => p.$$eval("#held .heldshown", x => x.map(e => [e.getClientRects().length > 0, [...e.children].map(c => (c.naturalWidth || c.width) > 300).join()])), h0 = await shown(); await p.click("#held [data-show]"); await until(() => document.querySelector("#held .heldshown").children.length === 1); const h1 = await shown(), lines7 = await p.$$eval("#held .heldact", x => x.map(e => [e.querySelector("button").className, e.innerText.replace(/\s+/g, " ").trim()])); await p.click("#held [data-show]"); const h2 = await shown();
    check("H7 a held answer is hidden until Show the answer is pressed, and hidden again after; it starts as kept out, in green; each choice says in one line what it does (item 7; E162)", J([h0, h1, h2]) === J([[[false, ""]], [[true, "true"]], [[false, ""]]]) && J(lines7) === J([["small isdone", "Kept out The answer never goes to the AI; you grade it yourself on the Grade page."], ["small quiet", "Clear: a false alarm The answer goes to the AI and is graded as usual."]]), [h0, h1, h2, lines7]);
    const held = await p.$$eval("[data-clear]", x => x.map(e => e.dataset.clear)); check("G2 the typed answer with a planted name is held, and no other", J(held) === J([`1|${named}`]), held);

    // ---- once that has begun: a newer file from a student who is in is recorded and not used; a new student is added and is still to check
    await openPage(); await takeZip("newer.zip"); const s3 = await tree(), R3 = JSON.parse(s3["identity/submissions.json"].toString()), n1 = one(R3, 1, "5101"), n9 = one(R3, 9);
    check("S2 after that, a newer file is recorded and the first one stays; the page shows it", n1.outcome === "not_used" && n1.why === "being_graded" && F.sha(s3[`grading/bodies/${one(R3, 1, "5001").number}.pdf`]) === b1(one(R3, 1, "5001").number) && (await p.$$eval('[data-list="being graded"] li', x => x.length)) === 1, n1);
    // a typed answer edited by hand (E159, G24)
    const e8 = one(R3, 8, "5108"), card8 = await p.$$eval('[data-code="files"]', x => x.map(c => [c.querySelector("p").textContent, ...[...c.querySelectorAll("li")].map(e => e.textContent)])), old = await p.$eval('[data-list="typed unchecked"]', d => [d.querySelector("summary").textContent, d.querySelectorAll("li").length, d.textContent]);
    check("S4 a typed answer edited by hand is held, and the page names its question; files made before the check are listed as such, and one with the fingerprints is not", e8.outcome === "held" && e8.faults.at(-1).what === "changed" && e8.faults.at(-1).unit === "q00" && card8.length === 1 && J(card8[0].slice(1)) === J(["1(a)"])
      && old[0] === `Made before GradeLoop checked typed answers. (${old[1]})` && old[1] > 0 && old[1] === R3.files.filter(f => /^(taken_in|let_in)$/.test(f.outcome) && f.typed_unchecked).length && !old[2].includes(NAME(9)) && !n9.typed_unchecked, [e8, card8, old]);
    const k8 = await act(R => one(R, 8, "5108"), "kept_out", null, "damaged"); check("S5 it is kept out as Damaged or changed, and that alone does not put it on the Hand in again list", k8.outcome === "kept_out" && k8.decisions.at(-1).reason === "Damaged or changed" && !k8.ask_again, k8);
    asked.length = 0; await inFolder("GradeLoop_names.html"); await idle(); const line = await p.textContent("#sumLine");
    check("S3 a student added after the blank boxes were confirmed is still to be checked for names", n9.outcome === "taken_in" && /18 of 21 answers checked/.test(line), [n9.outcome, line]);

    // ---- AI assistance, Grade and Return, as they are. Eight booklets are in: all of the class but student 8
    const inn = R3.files.filter(f => /^(taken_in|let_in)$/.test(f.outcome)), inNow = inn.map(f => f.number).sort();
    await p.click("#goLocal"); await until(() => /21 of 21 answers checked/.test(document.getElementById("sumLine").textContent)); await idle();
    const views = [], send = async (go, model = "claude-invented-1") => { await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", model);
      for (const c of await p.$$("[data-q]:not(:disabled)")) await c.check(); await p.waitForTimeout(200); await p.click(go); await until(() => !document.getElementById("v3").classList.contains("hide")); const before = sent.length; await p.waitForTimeout(400); await until(() => !/being worked out/.test(document.querySelector("[data-gl-cost]").textContent)); await p.check("#cOk"); await p.waitForTimeout(200);
      views.push(await p.evaluate(() => ({ title: document.getElementById("cTitle").textContent, calls: +document.querySelector("#cWhat b").textContent.split(" ")[0], stays: document.querySelector("[data-gl-stays]").textContent, cost: document.querySelector("[data-gl-cost]").textContent, reds: [...document.querySelectorAll("button.need:not(.notnow)")].filter(e => e.getClientRects().length).map(e => e.id) }))); Object.assign(views.at(-1), { early: sent.length - before, before }); await p.click("#send");
      await until(() => !document.getElementById("rDone").classList.contains("hide") && /^(Read|Suggested): /.test(document.getElementById("rText").textContent)); await idle(); };
    await send("#goRead"); views[0].made = sent.length - views[0].before; await send("#goSuggest", "claude-opus-5-5"); views[1].made = sent.length - views[1].before;
    const logged = Object.entries(await tree()).filter(([n]) => /^grading\/ai\/log\/.*\.jsonl$/.test(n)).sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, x]) => x.toString().trim().split("\n").map(l => JSON.parse(l)).filter(j => j.input_tokens !== undefined || j.reply !== undefined).length);
    check("A1 the page before sending is the review: nothing is sent before Send, its count of calls is the calls made and logged, the held answer is named by its number, the question for people is named, and the cost is estimated (item 11)", views.every((v, i) => /^Review before sending: /.test(v.title) && v.early === 0 && v.calls === v.made && v.calls === logged[i] && v.stays.includes(`held back for a possible name: ${F.EXAM.boxes[1].name}, assignment ${named}`) && v.stays.includes(`graded by people only: ${F.EXAM.boxes[3].name}`) && J(v.reds) === J(["send"])) && /price not in GradeLoop/.test(views[0].cost) && /about \$\d+\.\d\d at/.test(views[1].cost), [views, logged]);
    // eight booklets of three typed units, less three blank boxes and the held answer: 20 are sent, and each suggestion is asked twice
    const nRead = sent.filter(x => !x.suggest).length, nSug = sent.filter(x => x.suggest).length, ai = await tree(), kept = JSON.parse(ai["grading/ai/q01.json"].toString()).answers[named], img = JSON.parse((ai["grading/ai/q03.json"] || '{"answers":{}}').toString()).answers;
    check("G3 AI assistance, with a stand-in for the provider, reads and suggests every typed answer but the held one, and no image unit", nRead === 20 && nSug === 40 && kept.held && !kept.reading && !kept.met && !Object.values(img).some(a => a.reading || a.met), [nRead, nSug, kept, img]);
    check("G4 nothing in the text of what is sent says who", !sent.some(x => WHO.filter(w => !/^(Exif|GPS |Author)$/.test(w)).some(w => x.body.replace(/"data":"[^"]*"/g, "").includes(w))));
    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await p.click("#toGrade");
    const cards = [], typedSeen = [], tones = []; let more = {}, big = {}; for (const q of [0, 1, 2, 3]) {
      await p.click(`[data-grade="${q}"]`); // Grade's own line names the question it holds: until then the cards on the screen are the question's before
      await until(([n, name]) => document.querySelector("#holdText b") && document.querySelector("#holdText b").textContent === name && document.querySelectorAll("#grid .card").length === n, [inNow.length, F.EXAM.boxes[q].name]); await p.waitForFunction(n => [...document.querySelectorAll("#grid .card img:not([data-more])")].filter(i => i.naturalWidth > 0).length + document.querySelectorAll("#grid .typedans").length === n, inNow.length, { timeout: 20000 }).catch(() => {}); cards.push(await p.$$eval("#grid .card img:not([data-more])", x => x.filter(i => i.naturalWidth > 0).length)); typedSeen.push(await p.$$eval("#grid .typedans", x => x.length));
      if (q === 0) { const n1 = one(R3, 1, "5001").number; big = await p.evaluate(n => { const e = document.querySelector(`[data-typed="${n}"]`), c = e.closest(".card"), rd = c.querySelector(".reading"), a = e.getBoundingClientRect(), b = rd && rd.getBoundingClientRect(); return { px: parseFloat(getComputedStyle(e).fontSize), text: e.textContent, math: e.querySelectorAll(".katex").length, bad: [...e.querySelectorAll(".asis")].map(x => x.textContent), beside: !!b && (b.left >= a.right || a.left >= b.right) && Math.abs(a.top - b.top) < 2, w: innerWidth }; }, n1); if (SHOW) await p.locator(`.card:has([data-typed="${n1}"])`).screenshot({ path: path.join(SHOW, "grade_typed.png") }); }
      if (q === 2) more = await p.$$eval("#grid .card", x => Object.fromEntries(x.map(c => [c.querySelector("[data-typed]").dataset.typed, c.querySelectorAll("img[data-more]").length])));
      const btn = () => p.evaluate(() => ["need", "partly", "isdone"].filter(c => document.getElementById("handBack").classList.contains(c)).join() || "plain"), tone = [await btn()];
      for (let j = 0; j < inNow.length; j++) { await p.click(`#c${j} [data-it="a"]`); await p.waitForTimeout(80); if (q === 1 && j === 0) { tone.push(await btn()); await p.waitForTimeout(400); await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide")); await p.waitForTimeout(300);
          tone.push(await p.$$eval("#board tr", x => x.map(r => [r.className, [...r.querySelectorAll("button.need")].length])), await p.evaluate(async () => GLW.gradeProgress(await GLW.examStatus(examRoot)))); await p.click('[data-grade="1"]'); await until(n => document.querySelectorAll("#grid .card").length === n, inNow.length); await p.waitForTimeout(600); } }
      tone.push(await btn()); tones.push(tone); await p.waitForTimeout(500); await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide")); }
    const g4 = await tree(), scored = [0, 1, 2, 3].map(q => { const last = {}; for (const l of (g4[`grading/results/q0${q}.csv`] || "").toString().trim().split("\n").slice(1)) { const c = l.split(","); last[c[0]] = c[2]; } return last; });
    // the typed and image unit: student 1 gave two images, student 5 none, every other one
    const gave = Object.fromEntries(inn.map(f => [f.number, f.student_id === SID(1) ? 2 : f.student_id === SID(5) ? 0 : 1]));
    check("G6 Grade shows the images of a typed and image unit below its text, each under the student who gave it", Object.keys(more).length === 8 && inNow.every(n => more[n] === gave[n]), [more, gave]);
    const T1 = tones[1], prog = String(T1[3]).replace(/<[^>]+>/g, "|");
    check("G9 one color rule: Done is plain with nothing graded, orange while some are, green only when all are, also in the second question; the list's finished row is green, the started one orange with the one red button", J([tones[0], tones[2]]) === J([["plain", "isdone"], ["plain", "isdone"]]) && T1[0] === "plain" && T1[1] === "partly" && T1[4] === "isdone" && J(T1[2]) === J([["rowdone", 0], ["rowpart", 1], ["", 0], ["", 0]]), tones);
    check("G10 how far grading has got, question by question, for the first page and the board", /1\(a\): 8\/8 graded \u2713/.test(prog) && /1\(b\): 1\/8 graded\|/.test(prog) && /1\(c\): 0\/8 graded/.test(prog) && /class="part"/.test(T1[3]), prog);
    check("G5 Grade shows every booklet for every unit, and records the scores", J(cards) === J([0, 0, 0, 8]) && J(typedSeen) === J([8, 8, 8, 0]) && scored.every((l, q) => J(Object.keys(l).sort()) === J(inNow) && Object.values(l).every(v => +v === F.EXAM.boxes[q].points)), [cards, typedSeen, scored]);
    check("G7 a typed answer is real text at 16 px or more, beside the AI's reading, its mathematics typeset and what could not be shown as typed (W30)", big.px >= 16 && big.beside && big.math === 2 && big.text.includes("or 50% less at 5\u2220 30\u00B0.") && J(big.bad) === J(["$\\frac{1}{$", "$\\phantom{abc}$"]), big);
    // an assignment taken in before the typed text was kept: opening Take in student files writes it, and nothing else
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); await (await d.getDirectoryHandle("submissions")).removeEntry("typed", { recursive: true }); });
    const noText = await tree(); await openPage(); await until(() => !document.body.hasAttribute("data-gl-busy")); await p.waitForTimeout(500); const again = await tree(), isText = n => /^submissions\/typed\//.test(n);
    check("G8 for an assignment already taken in, the typed text is written from the files kept with the record, and no other file changes", J(Object.keys(again).filter(isText).sort()) === J(Object.keys(g4).filter(isText).sort()) && Object.keys(g4).filter(isText).every(n => again[n].equals(g4[n])) && Object.keys(again).filter(n => !isText(n)).every(n => noText[n] && noText[n].equals(again[n])), Object.keys(again).filter(n => !isText(n) && !(noText[n] && noText[n].equals(again[n]))));
    // a pick that gives nothing is said, never dropped (W19)
    const picks = []; for (const id of ["pickZip", "pickFolder"]) { await p.evaluate(() => { window.showOpenFilePicker = window.showDirectoryPicker = async () => { throw new DOMException("The user aborted a request.", "AbortError"); }; }); await p.click("#" + id); await p.waitForTimeout(150); picks.push(await p.$$eval("[data-gl-pick-failed]", x => x.map(e => [e.textContent, e.getClientRects().length > 0]))); }
    check("K1 a zip or a folder that Chrome does not hand over: the page says so, once, and says to try a copy elsewhere", picks.every(x => x.length === 1 && x[0][1] && /not opened\. Try a copy/.test(x[0][0])) && !(await p.evaluate(() => document.body.hasAttribute("data-gl-busy"))), picks);
    await inFolder("GradeLoop_return.html"); await p.click("#wsBar [data-choose]"); await until(() => !document.getElementById("make").classList.contains("hide") && document.getElementById("make").getAttribute("aria-disabled") !== "true"); await p.click("#make");
    await until(() => /graded assignments/.test(document.getElementById("doneText").textContent) && document.querySelector("#lmsOut .glt-pick") && document.querySelector("#lmsOut .glt-opts input"));
    await p.evaluate(() => { window.showOpenFilePicker = async () => [await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")).getDirectoryHandle("classlist")).getFileHandle("gradebook_99.csv")]; }); await p.click("#lmsOut .glt-pick"); await p.waitForTimeout(300);
    await p.fill('#lmsOut [data-k="0"]', "Homework 1"); await p.waitForTimeout(200); await p.click("#lmsOut .glt-go"); await until(() => /ritten|Could not/.test(document.querySelector("#lmsOut .glt-out").textContent));
    const g5 = await tree(), imp = (g5["return/canvas_grades_import.csv"] || "").toString().split(/\r?\n/), all = [1, 2, 3, 4, 5, 6, 7, 8, 9], line30 = i => imp.some(l => l.startsWith(`"${NAME(i)}",${CID(i)},${SID(i)},`) && l.endsWith(",30"));
    check("R1 Return joins the grades to the students and writes the Canvas file: 30 of 30 for the eight taken in; the one kept out is not in it", J(all.filter(line30)) === J([1, 2, 3, 4, 5, 6, 7, 9]) && !imp.join().includes(SID(8)), [imp, await p.textContent("#lmsOut .glt-out")]);
    const pdfs = Object.keys(g5).filter(n => /^return\/.*\.pdf$/.test(n)), nPages = await p.evaluate(async names => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")).getDirectoryHandle("return"), out = []; for (const n of names) { const doc = await GLW.openPdf({ data: new Uint8Array(await (await (await d.getFileHandle(n.slice(7))).getFile()).arrayBuffer()) }); out.push(doc.numPages + "|" + (await (await doc.getPage(1)).getTextContent()).items.map(x => x.str).join(" ")); await GLW.closePdf(doc); } return out; }, pdfs);
    const whose = i => { const f = inn.find(x => x.student_id === SID(i)), t = nPages[pdfs.findIndex(n => n.includes(SID(i)))] || ""; return t.startsWith("7|") && t.includes(NAME(i)) && t.includes("Number " + f.number) && !t.includes("Exam " + f.number); };
    check("R2 one marked PDF for each of them: a cover with the right student and booklet number, and the six answer pages", pdfs.length === 8 && [1, 2, 3, 4, 5, 6, 7, 9].every(whose), [pdfs, nPages]);
    // ---- student 8 hands in again after the returns were made: only that student's files are made (items 6 and 13)
    const lines = () => p.$$eval("#checklist li", x => x.map(e => e.textContent.replace(/\s+/g, " ").trim())), retPage = async () => { await inFolder("GradeLoop_return.html"); await p.click("#wsBar [data-choose]"); await until(() => document.querySelector("#checklist li") && document.getElementById("make").getAttribute("aria-disabled") !== "true"); };
    await retPage(); const c1 = await lines(), mail = await p.$$eval("#againBox [data-mail]", x => x.map(e => e.value));
    check("R3 the class list has no mark; graded and kept out each have their own line (item 13)", c1.some(l => /^Class list ?\d+ students$/.test(l)) && c1.some(l => l.endsWith("8 graded")) && c1.some(l => /1 kept out \(see the Hand in again list\)$/.test(l)), c1);
    check("R4 a ready email for the student who hands in again, with the ruled reason and no blank left out of sight", mail.length === 1 && /^Subject: .+: please hand in .+ again\n\nDear \S/.test(mail[0]) && mail[0].includes("could not be graded: the file cannot be opened.") && mail[0].includes("in Canvas by [date and time], using the same assignment.") && mail[0].includes("contact your TA ([TA contact])"), mail);
    await put("dl99", { "again.zip": F.zip([[`${CN(8)}_${CID(8)}_5208_x.bsz`, F.bsz(photo)]]) }); await openPage(); await takeZip("again.zip");
    const n8 = (await rec()).files.find(f => f.upload === "5208"), mark8 = await p.$$eval('[data-list="hand in again"] li', x => x.map(e => e.textContent)), g6 = await tree(), res = {};
    for (const q of [0, 1, 2, 3]) { const k = `grading/results/q0${q}.csv`, t = g6[k].toString().trimEnd(), one8 = t.split("\n").filter(l => l.startsWith(inn[0].number + ",")).at(-1); res[k] = t + "\n" + one8.replace(inn[0].number, n8 && n8.number) + "\n"; }
    await put("hw99", res); await retPage(); const say = await p.textContent("#againLine"), two = await p.evaluate(() => { const was = ONLY; ONLY = new Set([...was, "990000099"]); drawAgain(); const t = document.getElementById("againLine").textContent; ONLY = was; drawAgain(); return t; }), c2 = await lines(), b7 = await tree(); await p.click("#make"); await until(() => /handed_in_again_1/.test(document.getElementById("doneText").textContent) && document.querySelector("#lmsOut .glt-pick")); await p.waitForTimeout(300);
    const a7 = await tree(), was = Object.keys(b7).filter(n => /^return\/[^/]*\.pdf$/.test(n)), only = Object.keys(a7).filter(n => n.startsWith("return/handed_in_again_1/")), own = (a7["return/handed_in_again_1/grades.csv"] || "").toString().trim().split("\n"), whole = a7["return/grades.csv"].toString();
    check("R5 the new file is marked handed in again and the student keeps to the list's line; the others are still counted as graded", n8 && n8.outcome === "taken_in" && n8.again === true && mark8.length === 1 && mark8[0].includes("handed in again") && say === "1 student handed in again. Make the returns now makes returns for this student only. Make the returns for everyone instead" && two === "2 students handed in again. Make the returns now makes returns for these students only. Make the returns for everyone instead" && c2.some(l => l.endsWith("9 graded")) && !c2.some(l => /kept out/.test(l)), [n8, mark8, say, two, c2]);
    check("R6 Return makes the PDF and the grades of that student only; every other PDF is untouched, and the complete grades.csv has everyone", only.length === 2 && only.some(n => n.includes(SID(8)) && n.endsWith(".pdf")) && own.length === 2 && own[1].startsWith(SID(8)) && was.length === 8 && was.every(n => a7[n].equals(b7[n])) && [1, 2, 3, 4, 5, 6, 7, 8, 9].every(i => new RegExp(`^${SID(i)},.*,graded,`, "m").test(whole)), [only, own, whole]);
    // ---- Where am I?, the loop and Continue: an assignment has this page where an exam has Sort and match
    const W1 = await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), d = await o.getDirectoryHandle("hw99"), seen = async h => { const S = await GLW.examStatus(h), it = id => S.items.find(x => x.id === id) || {};
        return { assignment: !!S.work, scan: it("scan"), inputs: it("inputs"), print: it("print").done, held: it("held").href || null, target: GLW.stepTarget(S, "examday"), loop: (GLW.loopSVG({ mode: "board", S }).match(/data-step="scan"[\s\S]*?<a href="([^"]+)"/) || [])[1], loopName: (GLW.loopSVG({ mode: "board", S }).match(/data-step="scan" data-t="([^"]*)"/) || [])[1] }; };
      // the check-in says it is homework (S.work); the exam beside it has none
      const c = GLC.blank(); c.exam.kind = "homework"; c.exam.source = "prepared_folder"; const w = await (await d.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(JSON.stringify(c)); await w.close();
      const asg = await seen(d); const e = await o.getDirectoryHandle("ex99", { create: true }); const exam = await seen(e); await o.removeEntry("ex99", { recursive: true }); return { asg, exam }; });
    const S = "GradeLoop_submissions.html", SC = "GradeLoop_scan_in.html", a9 = W1.asg, e9 = W1.exam;
    check("W1 Where am I?, the loop and Continue bring an assignment to this page, done once answers are in", a9.assignment && a9.scan.href === S && a9.scan.done && a9.inputs.href === S && a9.inputs.done && a9.print && a9.target.page === S && a9.loop === S && a9.loopName === "Take in student files" && /^\d+ taken in, \d+ held$/.test(a9.scan.detail), a9);
    const over = await p.evaluate(() => ["board", "step"].flatMap(mode => { const d = document.createElement("div"); d.style.width = "1000px"; d.innerHTML = GLW.loopSVG({ mode, page: "scan", S: { work: true, name: "x", items: [] } }); document.body.append(d);
      const svg = d.querySelector("svg").getBoundingClientRect(), t = [...d.querySelectorAll("text")].map(e => [e.textContent, e.getBoundingClientRect()]), bad = [];
      t.forEach(([a, r], i) => { if (r.left < svg.left - 1 || r.right > svg.right + 1) bad.push(a + " outside"); t.slice(i + 1).forEach(([b, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) bad.push(mode + ": " + a + " / " + b); }); }); d.remove(); return bad; }));
    check("W3 in the loop, this step's longer name meets no other words and stays inside", !over.length, over);
    check("W2 an exam keeps Sort and match, its name, its page and its lines", !e9.assignment && e9.scan.href === SC && e9.scan.title === "Sort and match" && e9.inputs.href === SC && !e9.print && e9.target.page === SC && e9.loop === SC && e9.loopName === "Sort and match" && !e9.held, e9);
    // ---- Where am I?, docked beside this page (E145), with a held file on the screen; and folded on a narrow window
    const dock = []; for (const w of [1280, 1366, 1600, 1000]) { await p.setViewportSize({ width: w, height: 900 }); await openPage(); await until(() => document.querySelector("#glwPanel .glw-list") || !document.getElementById("glwBtn").classList.contains("hide")); await p.waitForTimeout(300);
      dock.push(await p.evaluate(w => { const pan = document.getElementById("glwPanel"), on = pan.classList.contains("open"), L = pan.getBoundingClientRect().left, shown = e => e.getClientRects().length > 0, t = pan.textContent;
        return { w, on, held: document.querySelectorAll("[data-held]").length > 0, under: on ? [...document.body.querySelectorAll("*")].filter(e => !pan.contains(e) && shown(e) && e.getBoundingClientRect().right > L + 1).map(e => e.tagName + "#" + e.id).slice(0, 4) : [], sideways: document.documentElement.scrollWidth - innerWidth,
          reds: [...document.querySelectorAll("button.need")].filter(shown).length, mark: on ? pan.querySelector(".loop-mini .st.mine")?.dataset.step : "scan", line: on ? (pan.querySelector(".glw-nextline") || {}).textContent : "You are here: Take in student files", exam: on && /Sort and match/.test(t), named: !on || /Take in student files\s*this page\s*with names/.test(t) }; }, w));
      if (SHOW) await p.screenshot({ path: path.join(SHOW, `panel_${w}.png`) }); }
    await p.setViewportSize({ width: 1400, height: 900 });
    check("W4 Where am I? is docked beside this page at 1280, 1366 and 1600 px and folded at 1000: nothing under it, one red button at most, this step marked and named, its line \"with names\", and no Sort and match", dock.every(d => d.held && d.on === (d.w !== 1000) && !d.under.length && d.sideways <= 0 && d.reds <= 1 && d.mark === "scan" && (d.line || "").startsWith("You are here: Take in student files") && !d.exam && d.named), dock);
    // E167 (way B): with AI off the page names the step that follows, and nothing names Check for names; with AI on it is as before
    const last = async on => { await p.evaluate(async on => { const c = GLC.blank(); c.exam.kind = "homework"; c.exam.source = "prepared_folder"; c.services.ai_grading = on; const w = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")).getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(JSON.stringify(c)); await w.close(); }, on);
      await openPage(); await until(() => !document.getElementById("nextBox").classList.contains("hide")); await p.waitForTimeout(300); return p.evaluate(() => [document.querySelector('[data-w="32 done"]').textContent, document.getElementById("subNext").textContent]); };
    const aiOn = await last(true), aiNo = await last(false);
    check("W5 the last line names the next step: Check for names with AI on, Grade with AI off", /^Done\. Next: Check for names\. The folder/.test(aiOn[0]) && /^Done\. Next: Grade\. The folder/.test(aiNo[0]) && !/Check for names/.test(aiNo[1]), [aiOn, aiNo]);
    check("N3 after every one of these steps, still nothing in grading or output says who", !leaks(g5).length, leaks(g5));
    check("no page errors, and no request outside this computer", !errs.length && !outside.length, [errs, outside]);
    await p.evaluate(async () => { const t = await navigator.storage.getDirectory(); for (const d of ["hw99", "dl99"]) await t.removeEntry(d, { recursive: true }); });
  } catch (e) { check("the run", false, e && e.message.slice(0, 300) + (e.stack.match(/check_submissions_page\.js:\d+/g) || []).join(" ")); }
  finally { await b.close(); srv.close(); await fs.promises.rm(PROF, { recursive: true, force: true, maxRetries: 30, retryDelay: 300 }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
