// Invented submissions for the tests of the assignment intake: zips made here, byte by byte. Every student is invented, with a
// number that starts with 99; no real course, class list or submission is used. Node 22 or later only.
"use strict";
const zlib = require("zlib"), crypto = require("crypto");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

// entries: [[name, bytes, { store, flags, localName, size }]]; a list, so a name can be given twice
function zip(entries) {
  const parts = [], central = []; let off = 0;
  for (const [name, data, o = {}] of entries) {
    const b = Buffer.from(data), z = o.store ? b : zlib.deflateRawSync(b), n = Buffer.from(name), ln = Buffer.from(o.localName || name), crc = zlib.crc32(b), size = o.size === undefined ? b.length : o.size;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(o.flags || 0, 6); h.writeUInt16LE(o.store ? 0 : 8, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(size, 22); h.writeUInt16LE(ln.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(o.flags || 0, 8); c.writeUInt16LE(o.store ? 0 : 8, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(size, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, ln, z); central.push(c, n); off += 30 + ln.length + z.length;
  }
  const cd = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}

// the assignment: one unit of each type, as in the interface's example, and a typed unit with a word count
const FP = "a".repeat(64), OLD = "b".repeat(64), OTHER = "c".repeat(64), RECT = [15, 20, 200.9, 312];
const typed = p => ({ kind: "typed", page: p, rect_mm: RECT }), image = (k, p) => ({ kind: "image", k, page: p, rect_mm: RECT });
const EXAM = { code: "ENG99HW1", title: "Homework 1", course: "ENG 99", term: "Winter 2027", kind: "homework", layout: "0a1b2c3d", pages: 6, identity: [], page_roles: Array(6).fill("exam"),
  paper: { page: { width: 215.9, height: 330.2 } }, booklets: [], printed_by: "GradeLoop publish", exam_record: { version: 2, fingerprint: FP },
  boxes: [["q00", "1(a)", 5, "typed", [typed(1)]], ["q01", "1(b)", 10, "typed", [typed(2)]], ["q02", "1(c)", 10, "typed and image", [typed(3), image(1, 4), image(2, 5)]], ["q03", "1(d)", 5, "image", [image(1, 6)]]]
    .map(([unit_id, name, points, answer_type, pieces]) => ({ page: pieces[0].page, rect_mm: RECT, name, wording: name, points, people_only: answer_type === "image", drawn: false, unit_id, answer_type, form: "written", pieces })) };
const RECORD = { units: [{ n: 0, max_characters: 4000, min_words: null }, { n: 1, max_characters: 4000, min_words: 5 }, { n: 2, max_characters: 4000, min_words: null }, { n: 3, max_characters: null, min_words: null }] };
const PUBLISHED = [{ version: 1, fingerprint: OLD, file: "ENG99_Homework_1_OPEN_IN_APP.json" }, { version: 2, fingerprint: FP, file: "ENG99_Homework_1_OPEN_IN_APP.json" }];   // as Publish writes them (gl_publish.js), its other keys left out
const STEM = "ENG99_Homework_1_submission_20270104-2015";

// One valid file, and every way to spoil it. answers and images: by unit; jpg(name): an image's bytes, instead of a stand-in;
// change(payload) is made before the fingerprints, after(payload, entries) after them.
// typedList: a file from the app since E159, with each typed answer in the list of fingerprints
function bsz({ typedList = false, answers = {}, images = {}, extra = {}, jpg = () => null, change = () => {}, after = () => {} } = {}) {
  const A = { q00: "The gain is $A_v = -g_m R_C$.", q01: "one two three four five six", q02: "See my drawing.", q03: null, ...answers };
  const I = { q02: 1, q03: 1, ...images }, files = [[STEM + ".pdf", Buffer.from("%PDF-1.4 invented")]];
  for (const [q, n] of Object.entries(I)) for (let k = 1; k <= n; k++) {
    const name = `${q}_image_${k}.jpg`;
    files.push([name, jpg(name) || Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(`${q} ${k}`), Buffer.from([0xff, 0xd9])])]);
  }
  for (const [n, b] of Object.entries(extra)) files.push([n, Buffer.from(b)]);
  const p = { format: "gradeloop-submission-1.0", assignment_fingerprint: FP, course_code: "ENG99", assignment_id: "ENG99_Homework_1", pdf_filename: STEM + ".pdf", ai_feedback: false,
    submission_data: Object.fromEntries(Object.keys(A).map(q => [q, { answer: A[q], images_submitted: I[q] || 0 }])), last_saved: "2027-01-04T20:15:00.000Z",
    personal_info_confirmed: true, personal_info_wording: "pi-1", app_version: "0ac10db" };
  change(p); p.files = Object.fromEntries(files.map(([n, b]) => [n, sha(b)])); if (typedList) for (const [q, d] of Object.entries(p.submission_data)) if (typeof d.answer === "string") p.files[q + ".answer"] = sha(Buffer.from(d.answer, "utf8"));
  const entries = [[STEM + ".json", null], ...files]; after(p, entries);
  for (const e of entries) if (e[1] === null) e[1] = Buffer.from(JSON.stringify(p, null, 2));
  return zip(entries);
}

// ---------------------------------------------------------------- a mixed, handwritten assignment (the Submission File 1.0, section 3)
// 1(a) and 1(b) share up to two pages; 2 takes up to three of its own; 3 one; then a typed, an image and a typed-and-image unit
const page = (k, p) => ({ kind: "page", k, page: p, rect_mm: RECT }), pagesFrom = (p, n) => Array.from({ length: n }, (_, i) => page(i + 1, p + i));
const HBOX = [["q00", "1(a)", 3, "handwritten", pagesFrom(1, 2), "g1"], ["q01", "1(b)", 2, "handwritten", pagesFrom(3, 2), "g1"], ["q02", "2", 10, "handwritten", pagesFrom(5, 3)], ["q03", "3", 5, "handwritten", pagesFrom(8, 1)], ["q04", "4", 5, "typed", [typed(9)]], ["q05", "5", 5, "image", [image(1, 10), image(2, 11)]], ["q06", "6", 5, "typed and image", [typed(12), image(1, 13)]]];
const HEXAM = { ...EXAM, pages: 13, page_roles: Array(13).fill("exam"), boxes: HBOX.map(([unit_id, name, points, answer_type, pieces, g]) => ({ page: pieces[0].page, rect_mm: RECT, name, wording: name, points, people_only: answer_type === "image", drawn: false, unit_id, answer_type, form: "written", ...(g ? { page_group: g, page_holds: ["1(a)", "1(b)"] } : {}), pieces })) };
const HRECORD = { units: HBOX.map((b, n) => ({ n, max_characters: /typed/.test(b[3]) ? 4000 : null, min_words: null })) };
// on: the photographed pages in order, each the units it is labeled with; tpl: each page's answer page. The rest as bsz.
const LAYOUT = { GBGEN1: "5F0B10BC", GBGEN2: "0019F273" };
function hand({ on = [["q00", "q01"], ["q02"], ["q02"], ["q03"]], tpl = () => "GBGEN1", jpg = () => null, extra = {}, change = () => {}, after = () => {} } = {}) {
  const pic = (n, t) => jpg(n) || Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(t), Buffer.from([0xff, 0xd9])]), files = [[STEM + "_answers.pdf", Buffer.from("%PDF-1.4 invented")]], crops = {}, count = {}, name = Object.fromEntries(HBOX.map(b => [b[0], b])), pages = [];
  on.forEach((us, i) => { const f = `page_${i + 1}.jpg`; files.push([f, pic(f, "photo " + (i + 1))]);
    pages.push({ file: f, width: 1650, height: 2200, k: 1, n: 1, registration: "ok", marks_found: 4, marks_detected: ["NW", "NE", "SW", "SE"], marks_declined: [], residual_mm: 0.4, held_out_mm: 0, template: tpl(i), layout_id: LAYOUT[tpl(i)] || "00000000" });
    for (const u of us) { const key = `${u}_${count[u] = (count[u] || 0) + 1}`, b = name[u] || [u, u, 1]; files.push([`crops/${key}.jpg`, pic(`crops/${key}.jpg`, "box of page " + (i + 1))]);
      crops[key] = { region_id: "gen", part_id: b[1], unit_id: u, part_source: "student", page_k: 1, is_drawing: false, max_points: b[2], crop_source: "registration", student_review: "signed_off", quality_flags: [], file: `crops/${key}.jpg`, width: 1325, height: 1381, page_file: f, part_page: count[u], part_pages: 1, ink: "present", ink_bbox: { x0: 34, y0: 108, x1: 906, y1: 525 } }; } });
  for (const n of ["q05_image_1.jpg", "q06_image_1.jpg"]) files.push([n, pic(n, n)]); for (const [n, b] of Object.entries(extra)) files.push([n, Buffer.from(b)]);
  const p = { format: "gradeloop-submission-1.0", assignment_fingerprint: FP, course_code: "ENG99", assignment_id: "ENG99_Homework_1", input_mode: "handwritten", ai_feedback: false,
    submission_data: { q00: { answer: null }, q01: { answer: null }, q02: { answer: null }, q03: { answer: null }, q04: { answer: "The first is larger.", images_submitted: 0 }, q05: { answer: null, images_submitted: 1 }, q06: { answer: "See my picture.", images_submitted: 1 } },
    pages, crops, fixed_layout: { file: STEM + "_answers.pdf", geometry: "GBHW-1", pages: 8, parts: [] }, last_saved: "2027-01-04T20:15:00.000Z", personal_info_confirmed: true, personal_info_wording: "pi-1", app_version: "0ac10db" };
  change(p); p.files = Object.fromEntries(files.map(([n, b]) => [n, sha(b)])); for (const [q, d] of Object.entries(p.submission_data)) if (typeof d.answer === "string") p.files[q + ".answer"] = sha(Buffer.from(d.answer, "utf8"));
  const entries = [[STEM + ".json", null], ...files]; after(p, entries); for (const e of entries) if (e[1] === null) e[1] = Buffer.from(JSON.stringify(p, null, 2));
  return zip(entries);
}
module.exports = { hand, HEXAM, HRECORD, zip, bsz, sha, EXAM, RECORD, PUBLISHED, FP, OLD, OTHER, STEM };
