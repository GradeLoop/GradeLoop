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
module.exports = { zip, bsz, sha, EXAM, RECORD, PUBLISHED, FP, OLD, OTHER, STEM };
