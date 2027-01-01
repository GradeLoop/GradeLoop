// GradeLoop: the rules for taking in an assignment's submissions (the GradeLoop Submission File, version 1.0.1, section 4).
//
// GradeLoop_submissions.html reads the learning system's download with these rules; the tests run them in Node.
//   openZip        a zip read one entry at a time from the disk: the download, and each .bsz inside it
//   checkFile      one student's file, checked in the format's order; the first check that fails holds it
//   sortOut        which file counts for each student, against what was taken in before
//   drawNumber     a booklet number at random, so nothing in it says who the student is
//   splitMath      what is mathematics in a typed answer: the GradeLoop Student Submission app's own rule
// Every result is a code and a place (an entry, a unit, a key), never a value a student wrote and never a sentence: the
// page has the words. Runs in a browser (window.GLU) and in Node (module.exports), unchanged.
"use strict";
(function (root) {
  const FORMAT = "gradeloop-submission-1.0";
  const LIMIT = { bytes: 200 * 1024 * 1024, entries: 200 };        // one submission, unpacked
  const MAX_CHARACTERS = 4000;                                     // E140, when the exam record does not say
  const TYPED_FP = /\.answer$/;                 // a typed answer's name in the list of fingerprints
  const IMAGE = /^(.+)_image_([1-9]\d*)\.jpg$/;                      // an image's entry: its unit and its number
  // the answer pages students may write on, and each one's layout: a page of any other pair is held (step 6a)
  const ANSWER_PAGES = { GBGEN1: "5F0B10BC", GBGEN2: "0019F273" };
  const CROP = /^crops\/[^/]+\.jpg$/;                                // the picture of one page of one handwritten answer
  // The checks, in order. Step 5 holds nothing: it drops and records.
  const STEPS = [["0", "student"], ["1a", "ending"], ["1b", "payload"], ["2", "format"], ["3", "assignment"], ["4", "files"], ["6", "unit"], ["6", "crop"], ["6+", "picture"], ["6+", "piece"], ["6+", "length"], ["6a", "template"], ["6b", "shared"], ["6c", "pages"]];
  const STEP_OF = Object.fromEntries(STEPS.map(([s, c]) => [c, s]));
  const CANNOT_LET_IN = new Set(["payload"]);                      // nothing in it can be read
  // Format 1.0, step 5: a closed list, matched on whole keys, capitals and - _ and spaces ignored
  const IDENTITY_KEYS = new Set(["name", "studentname", "firstname", "lastname", "fullname", "email", "emailaddress", "sid", "studentid", "studentnumber", "sisid", "sisuserid", "netid", "userid", "loginid", "canvasid"]);
  const isIdentityKey = k => IDENTITY_KEYS.has(String(k).toLowerCase().replace(/[-_\s]/g, ""));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

  async function sha256Hex(bytes) {
    const h = await root.crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
  }

  // ---------------------------------------------------------------- a zip, one entry at a time
  // blob: a Blob or File; only its directory is read here. An entry's bytes are read when asked for.
  const u64 = (dv, at) => { const n = dv.getBigUint64(at, true); if (n > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("zip"); return Number(n); };
  const view = async (blob, from, to) => new DataView(await blob.slice(from, to).arrayBuffer());
  async function openZip(blob) {
    const tailAt = Math.max(0, blob.size - 65557), tail = await view(blob, tailAt, blob.size);
    let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("zip");
    let count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true);
    if ((count === 0xFFFF || size === 0xFFFFFFFF || at === 0xFFFFFFFF) && e >= 20 && tail.getUint32(e - 20, true) === 0x07064b50) {   // a zip over 4 GB
      const z = u64(tail, e - 12), d = await view(blob, z, z + 56);
      if (d.byteLength < 56 || d.getUint32(0, true) !== 0x06064b50) throw new Error("zip");
      count = u64(d, 32); size = u64(d, 40); at = u64(d, 48);
    }
    if (at + size > blob.size) throw new Error("zip");
    const dv = await view(blob, at, at + size), entries = []; let c = 0;
    for (let i = 0; i < count; i++) {
      if (c + 46 > dv.byteLength || dv.getUint32(c, true) !== 0x02014b50) throw new Error("zip");
      const nlen = dv.getUint16(c + 28, true), xlen = dv.getUint16(c + 30, true), klen = dv.getUint16(c + 32, true);
      if (c + 46 + nlen + xlen + klen > dv.byteLength) throw new Error("zip");
      const rawName = new Uint8Array(dv.buffer, dv.byteOffset + c + 46, nlen);
      const en = { name: new TextDecoder().decode(rawName), flags: dv.getUint16(c + 8, true), method: dv.getUint16(c + 10, true), crc: dv.getUint32(c + 16, true),
        packed: dv.getUint32(c + 20, true), size: dv.getUint32(c + 24, true), off: dv.getUint32(c + 42, true) };
      for (let x = c + 46 + nlen, end = x + xlen; x + 4 <= end;) {       // the long sizes, when the short ones are full
        const id = dv.getUint16(x, true), len = dv.getUint16(x + 2, true); let p = x + 4; if (p + len > end) break;
        if (id === 1) for (const k of ["size", "packed", "off"]) if (en[k] === 0xFFFFFFFF && p + 8 <= x + 4 + len) { en[k] = u64(dv, p); p += 8; }
        x += 4 + len;
      }
      en.dir = en.name.endsWith("/"); entries.push(en); c += 46 + nlen + xlen + klen;
    }
    return { entries, read: (en, most) => readEntry(blob, en, most), slice: en => entryBlob(blob, en) };
  }
  async function entryBlob(blob, en) {                               // the entry's packed bytes, still on the disk
    if (en.flags & 1) throw new Error("zip");                        // encrypted
    const h = await view(blob, en.off, en.off + 30);
    if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error("zip");
    const nlen = h.getUint16(26, true), start = en.off + 30 + nlen + h.getUint16(28, true);
    // the name beside the bytes must be the name in the directory: two programs must not see two different files
    if (new TextDecoder().decode(await blob.slice(en.off + 30, en.off + 30 + nlen).arrayBuffer()) !== en.name) throw new Error("zip");
    if (start + en.packed > blob.size) throw new Error("zip");
    return blob.slice(start, start + en.packed);
  }
  async function readEntry(blob, en, most = LIMIT.bytes) {
    if (en.size > most) throw new Error("size");
    const raw = await entryBlob(blob, en);
    if (en.method === 0) { if (en.packed !== en.size) throw new Error("zip"); return new Uint8Array(await raw.arrayBuffer()); }
    if (en.method !== 8) throw new Error("zip");
    const out = new Uint8Array(en.size), rd = raw.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(); let n = 0;
    for (;;) {                                                       // never more than the entry says it holds
      const { done, value } = await rd.read(); if (done) break;
      if (n + value.length > en.size) { rd.cancel().catch(() => {}); throw new Error("size"); }
      out.set(value, n); n += value.length;
    }
    if (n !== en.size) throw new Error("zip");
    return out;
  }
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

  // ---------------------------------------------------------------- the assignment, as the checks need it
  // exam: exam\exam.json; record: the exam record of its version (word counts and character limits), or null;
  // published: exam\publish.json, the oldest first.
  function assignmentOf(exam, record, published) {
    const units = exam.boxes.map((b, n) => {
      const u = ((record && record.units) || [])[n] || {}, pieces = b.pieces || [];
      return { n, id: b.unit_id, name: b.name, typed: pieces.some(p => p.kind === "typed"), images: pieces.filter(p => p.kind === "image").length, pages: pieces.filter(p => p.kind === "page").length, group: b.page_group || null,
        max_characters: u.max_characters || MAX_CHARACTERS, min_words: u.min_words || 0 };
    });
    return { units, versions: (published || []).map(p => ({ version: p.version, fingerprint: p.fingerprint })) };
  }

  // Identity-shaped keys taken out of the payload, at any depth, each recorded by its place. The names in `files` are entry
  // names, not keys: step 4 has already matched them.
  function dropIdentity(payload) {
    const dropped = [], todo = [[payload, ""]];
    while (todo.length) {
      const [o, at] = todo.pop();
      for (const k of Object.keys(o)) {
        const place = at ? at + "." + k : k;
        if (!Array.isArray(o) && isIdentityKey(k)) { dropped.push({ key: place }); delete o[k]; continue; }
        if (place !== "files" && o[k] && typeof o[k] === "object") todo.push([o[k], place]);
      }
    }
    return dropped.sort((a, b) => a.key < b.key ? -1 : 1);
  }

  // the units of a payload with a whole photo, not cut to the writing area (E236, E237); the one reading of it. The app says so of the page
  // (kept_by_student, or registration "failed"), or of the picture (crop_source "direct_capture"); a picture whose page is not in the file is
  // one nobody can say was cut, so it counts too
  const marked = v => v !== undefined && v !== null && v !== false;
  function photoOf(payload) { const pages = new Map((Array.isArray(payload.pages) ? payload.pages.filter(isObj) : []).map(s => [s.file, s]));
    return new Set((isObj(payload.crops) ? Object.values(payload.crops) : []).filter(c => { if (!isObj(c)) return false; const s = pages.get(c.page_file); return !s || marked(s.kept_by_student) || s.registration === "failed" || c.crop_source === "direct_capture"; }).map(c => c.unit_id)); }
  // the same, from a student's file as it was handed in: the units with such a photo. For a class taken in before GradeLoop 1.6.1, which
  // made no mark. Throws when the file cannot be read
  async function photoUnits(blob) {
    const zip = await openZip(blob), js = zip.entries.filter(e => !e.dir && /\.json$/i.test(e.name)); if (js.length !== 1) throw new Error("payload");
    return [...photoOf(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await zip.read(js[0]))))];
  }

  // ---------------------------------------------------------------- one file, in the format's order
  // file: { name, size, blob: async () => Blob }; asg: assignmentOf(); o.letIn: the codes the instructor let in;
  // o.image(bytes): resolves when the image can be read; o.fits(text, unit): whether typed text fits its page (E140).
  // Gives { held: code | null, faults, dropped, answers: { unit id: { text, images } }, unanswered, short, stated, version, earlier }.
  // answers is there only when nothing holds the file.
  async function checkFile(file, asg, o = {}) {
    const letIn = new Set(o.letIn || []), r = { held: null, faults: [], dropped: [], unanswered: [], short: [], stated: {}, version: null, earlier: false };
    // the faults of one check, recorded together; true: the file stops here
    const fault = (code, list) => { for (const f of list) r.faults.push({ step: STEP_OF[code], code, ...f }); if (list.length && (CANNOT_LET_IN.has(code) || !letIn.has(code))) r.held = code; return !!r.held; };

    // 1a the ending
    if (!/\.bsz$/i.test(file.name) && fault("ending", [{}])) return r;

    // 1b one payload, plain JSON
    let zip, payload, payloadEntry, entries;
    const cannot = what => { fault("payload", [{ what }]); return r; };
    if (file.size > LIMIT.bytes) return cannot("size");
    try { zip = await openZip(await file.blob()); } catch (e) { return cannot("zip"); }
    const most = LIMIT.entries + asg.units.reduce((a, u) => a + 2 * (u.pages || 0), 0);      // a photograph and a crop for each page a handwritten unit may have
    if (zip.entries.length > most || zip.entries.reduce((a, e) => a + e.size, 0) > LIMIT.bytes) return cannot("size");
    entries = zip.entries.filter(e => !e.dir);
    if (new Set(entries.map(e => e.name)).size !== entries.length) return cannot("twice");
    const js = entries.filter(e => /\.json$/i.test(e.name));
    if (js.length !== 1) return cannot(js.length ? "several" : "none");
    payloadEntry = js[0];
    try {
      const b = await zip.read(payloadEntry); if (crc32(b) !== payloadEntry.crc) throw new Error("zip");
      payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(b));
    } catch (e) { return cannot("json"); }
    if (!isObj(payload)) return cannot("json");

    // 2 the format
    if (payload.format !== FORMAT && fault("format", [{ carries: typeof payload.format === "string" ? payload.format.slice(0, 60) : null }])) return r;

    // 3 the assignment: the version published last, or an earlier one, then marked with which
    const vi = asg.versions.map(v => v.fingerprint).lastIndexOf(payload.assignment_fingerprint);
    if (vi < 0) { if (fault("assignment", [{}])) return r; }
    else { r.version = asg.versions[vi].version; r.earlier = asg.versions[vi].fingerprint !== asg.versions.at(-1).fingerprint; }

    // 4 the fingerprints
    const others = entries.filter(e => e !== payloadEntry), bytes = new Map(), bad = [], listed = isObj(payload.files) ? payload.files : null;
    if (!listed) bad.push({ what: "none" });
    for (const e of others) {
      let b = null; try { b = await zip.read(e); } catch (x) {}
      if (b) bytes.set(e.name, b);
      if (!listed) continue;
      if (!has(listed, e.name)) bad.push({ entry: e.name, what: "extra" });
      else if (!b || await sha256Hex(b) !== listed[e.name]) bad.push({ entry: e.name, what: "changed" });
    }
    for (const n of Object.keys(listed || {})) if (!TYPED_FP.test(n) && !others.some(e => e.name === n)) bad.push({ entry: n, what: "missing" });
    // each typed answer against its own entry, "<unit>.answer": the SHA-256 of the answer's exact text in UTF-8 (E159, G24). This
    // finds a file altered outside the app, unless its fingerprints were made again on purpose; it is not a signature.
    const said = isObj(payload.submission_data) ? Object.entries(payload.submission_data).filter(([, d]) => isObj(d) && typeof d.answer === "string") : [], typedFp = Object.keys(listed || {}).filter(n => TYPED_FP.test(n));
    if (typedFp.length) {
      for (const [q, d] of said) { const n = q + ".answer"; if (!has(listed, n)) bad.push({ entry: n, what: "extra", unit: q }); else if (await sha256Hex(new TextEncoder().encode(d.answer)) !== listed[n]) bad.push({ entry: n, what: "changed", unit: q }); }
      for (const n of typedFp) if (!said.some(([q]) => q + ".answer" === n)) bad.push({ entry: n, what: "missing", unit: n.replace(TYPED_FP, "") });
    } else if (listed && said.length) r.typed_unchecked = true;      // made before the app wrote them: taken in, and marked
    for (const x of bad) { const m = String(x.entry || "").match(IMAGE); if (m && asg.units.some(u => u.id === m[1])) x.unit = m[1]; }   // an image's unit, beside its entry (interface 3.5)
    if (fault("files", bad)) return r;

    // 5 identity-shaped keys and entries the format does not name: dropped and recorded, never held
    r.dropped = dropIdentity(payload);
    const images = {};                                               // unit id: { n: entry name }
    for (const e of others) {
      const m = e.name.match(IMAGE);
      if (m) { (images[m[1]] ||= {})[m[2]] = e.name; continue; }
      // the app's own PDFs and the photographs of the pages are named by the format and not read; the crops are read in step 6
      if (/_submission(_\d{8}-\d{4})?\.pdf$|_answers\.pdf$|^page_\d+\.jpg$/.test(e.name) || CROP.test(e.name)) continue;
      r.dropped.push({ entry: e.name });
    }

    // 6 the units
    const data = isObj(payload.submission_data) ? payload.submission_data : null, known = new Map(asg.units.map(u => [u.id, u]));
    const unknown = data ? [...new Set([...Object.keys(data), ...Object.keys(images)])].filter(k => !known.has(k)).map(unit => ({ unit })) : [{ what: "none" }];
    const crops = isObj(payload.crops) ? Object.entries(payload.crops).map(([key, c]) => ({ key, unit: isObj(c) && typeof c.unit_id === "string" && c.unit_id ? c.unit_id : null, file: isObj(c) && typeof c.file === "string" ? c.file : "crops/" + key + ".jpg", page: isObj(c) && typeof c.page_file === "string" ? c.page_file : null, said: c })) : [];
    for (const c of crops) if (c.unit && !known.has(c.unit) && !unknown.some(x => x.unit === c.unit)) unknown.push({ unit: c.unit });
    if (fault("unit", unknown)) return r;

    // 6 the crops: each one's unit is a handwritten one. 6+: its picture is there and can be opened. A picture that no crop names
    // may be a student's work, so it is held and not dropped (E200)
    const nowhere = [], lost = [], good = [];
    for (const c of crops) {
      if (c.unit && !known.has(c.unit)) continue;                      // let in: recorded with the units
      const b = bytes.get(c.file); let what = !c.unit ? "unlabelled" : !known.get(c.unit).pages ? "not_handwritten" : !b || !CROP.test(c.file) ? "no_picture" : "";
      if (!what && o.image) try { await o.image(b); } catch (e) { what = "image_unreadable"; }
      if (what) (what === "unlabelled" || what === "not_handwritten" ? nowhere : lost).push({ ...(c.unit ? { unit: c.unit } : {}), entry: c.file, what }); else good.push({ ...c, n: +((c.key.match(/_(\d+)$/) || [])[1] || 0) });
    }
    for (const e of others) if (CROP.test(e.name) && !crops.some(c => c.file === e.name)) lost.push({ entry: e.name, what: "no_crop" });
    if (fault("crop", nowhere) || fault("picture", lost)) return r;
    for (const x of [...nowhere, ...lost]) r.dropped.push({ entry: x.entry });          // let in: left out of the answers, and listed
    good.sort((a, b) => a.n - b.n);
    const cropsOf = u => good.filter(c => c.unit === u.id), pagesOf = u => [...new Set(cropsOf(u).map(c => c.page))];

    // 6+ the pieces: only what the unit's type takes, every image readable
    const answers = {}, off = [];
    for (const u of asg.units) {
      const d = data && has(data, u.id) ? data[u.id] : null, mine = images[u.id] || {}, nums = Object.keys(mine).map(Number).sort((a, b) => a - b), a = { text: null, images: [] };
      if (d !== null && !isObj(d)) off.push({ unit: u.id, what: "answer" });
      const t = isObj(d) && d.answer !== undefined ? d.answer : null, said = isObj(d) && d.images_submitted !== undefined ? d.images_submitted : 0;
      if (t !== null && typeof t !== "string") off.push({ unit: u.id, what: "answer" });
      else if (t !== null && t.trim()) { if (u.typed) a.text = t.replace(/\r\n?/g, "\n"); else off.push({ unit: u.id, what: "text_not_taken" }); }
      if (nums.length && !u.images) off.push({ unit: u.id, what: "image_not_taken" });
      else if (nums.length > u.images) off.push({ unit: u.id, what: "too_many_images", images: nums.length, takes: u.images });
      if (said !== nums.length || nums.some((n, i) => n !== i + 1)) off.push({ unit: u.id, what: "image_count" });
      for (const n of nums) {
        const b = bytes.get(mine[n]);
        try { if (!b) throw new Error("zip"); if (o.image) await o.image(b); } catch (e) { off.push({ unit: u.id, what: "image_unreadable", entry: mine[n] }); continue; }
        if (a.images.length < u.images) a.images.push(b);
      }
      answers[u.id] = a;
    }
    if (fault("piece", off)) return r;

    // 6+ the length: the characters, then the page
    const long = [];
    for (const u of asg.units) {
      const t = answers[u.id].text; if (t === null) continue;
      const n = characters(t);
      if (n > u.max_characters) long.push({ unit: u.id, what: "characters", characters: n, most: u.max_characters });
      else if (o.fits && !(await o.fits(t, u))) long.push({ unit: u.id, what: "page" });
    }
    if (fault("length", long)) return r;

    // 6a the answer pages; a photograph the app could not place on one, and that no answer uses, says nothing of its page (spec 1.0.2)
    const sheets = Array.isArray(payload.pages) ? payload.pages.filter(isObj) : [], strange = sheets.filter(s => !(s.registration === "failed" && !crops.some(c => c.page === s.file)) && (!has(ANSWER_PAGES, s.template) || ANSWER_PAGES[s.template] !== s.layout_id))
      .map(s => ({ entry: String(s.file || "").slice(0, 60), carries: [s.template, s.layout_id].filter(x => typeof x === "string").join(" ").slice(0, 60) }));
    for (const f of new Set(good.map(c => c.page))) if (!sheets.some(s => s.file === f)) strange.push({ entry: String(f || "").slice(0, 60), what: "not_listed" });
    if (fault("template", strange)) return r;

    // 6b one page under several units: only the parts of one page group (E193, E194), as the approved assignment has them
    const both = [];
    for (const f of new Set(good.map(c => c.page))) { const us = [...new Set(good.filter(c => c.page === f).map(c => c.unit))].map(q => known.get(q)); if (us.length > 1 && !(us[0].group && us.every(u => u.group === us[0].group))) for (const u of us) both.push({ unit: u.id, entry: f }); }
    if (fault("shared", both)) return r;
    // let in: for this student, the parts on such a page share it (H2). Which parts, in the assignment's order, by unit
    if (both.length) { r.holds = {}; for (const u of asg.units) { const on = new Set(cropsOf(u).map(c => c.page)), ids = new Set(good.filter(c => on.has(c.page)).map(c => c.unit)); if (u.group) for (const x of asg.units) if (x.group === u.group) ids.add(x.id); if (ids.size > 1 && on.size) r.holds[u.id] = asg.units.filter(x => ids.has(x.id)).map(x => x.name); } }

    // a photo the student kept though the app could not read the page (E236): it was not cut to the writing area, so no answer on it
    // goes to an AI provider (E237). The app says so (kept_by_student); a page it could not place (registration "failed") is the same photo
    { const whole = photoOf(payload); r.photo = asg.units.filter(u => whole.has(u.id) && cropsOf(u).length).map(u => u.id); }

    // 6c the most pages: a unit's crops; a group's pages, each counted once, and the same pages under each of its parts
    const over = [];
    for (const u of asg.units.filter(u => u.pages)) { const n = cropsOf(u).length; if (n > u.pages) over.push({ unit: u.id, what: "too_many_pages", images: n, takes: u.pages }); }
    for (const g of new Set(asg.units.map(u => u.group).filter(Boolean))) {
      const us = asg.units.filter(u => u.group === g), all = [...new Set(us.flatMap(pagesOf))];
      if (all.length > us[0].pages && !over.some(x => us.some(u => u.id === x.unit))) over.push({ unit: us[0].id, what: "too_many_pages", images: all.length, takes: us[0].pages });
      for (const u of us) if (pagesOf(u).length !== all.length) over.push({ unit: u.id, what: "not_the_same_pages" });
    }
    if (fault("pages", over)) return r;
    // every page handed in, also those over the maximum that the instructor let in (H1)
    for (const u of asg.units) for (const c of cropsOf(u)) answers[u.id].images.push(bytes.get(c.file));

    for (const u of asg.units) {
      const a = answers[u.id]; if (a.text === null && !a.images.length) { r.unanswered.push(u.id); continue; }
      if (a.text !== null && words(a.text) < u.min_words) r.short.push({ unit: u.id, asked: u.min_words, words: words(a.text) });
    }
    // what the file says about itself: recorded, never trusted
    for (const [k, t] of [["personal_info_confirmed", "boolean"], ["personal_info_wording", "string"], ["app_version", "string"], ["last_saved", "string"]])
      if (typeof payload[k] === t) r.stated[k] = t === "string" ? payload[k].slice(0, 60) : payload[k];
    const num = x => typeof x === "number" && isFinite(x) ? x : null;
    if (sheets.length) r.stated.pages = sheets.map(s => ({ file: String(s.file || "").slice(0, 60), template: String(s.template || "").slice(0, 20), residual_mm: num(s.residual_mm), ...(marked(s.kept_by_student) ? { kept_by_student: true } : {}) }));
    if (good.length) r.stated.crops = Object.fromEntries(good.map(c => [c.file.slice(0, 60), { ink: ["present", "none", "uncertain"].includes(c.said.ink) ? c.said.ink : null, ink_bbox: isObj(c.said.ink_bbox) ? ["x0", "y0", "x1", "y1"].map(k => num(c.said.ink_bbox[k])) : null }]));
    r.answers = answers; return r;
  }
  const characters = t => [...t.replace(/\r\n?/g, "\n")].length;     // Unicode characters; a line break is one
  const words = t => t.trim() ? t.trim().split(/\s+/).length : 0;    // as the app counts them

  // ---------------------------------------------------------------- which file counts
  // rows: one for each file of this download, { file, student_id, late, upload, why }; why is "" when the student is known.
  // prior: the record's files so far; graded: an AI reading or a grade exists in grading.
  // Gives each row's fate: "check"; "held" (step 0); "same" (already recorded); or "not_used" with why:
  // "earlier" (a later one from this student is there) or "being_graded" (Q2).
  const later = (a, b) => a.length !== b.length ? a.length > b.length : a > b;     // upload numbers can be longer than a number holds exactly
  const up = x => String(x || "").replace(/^0+(?=\d)/, "");
  const isIn = f => f.outcome === "taken_in" || f.outcome === "let_in";
  function sortOut(rows, prior, graded) {
    const out = rows.map(row => ({ row, fate: "held" })), by = new Map();
    for (const x of out) {
      if (prior.some(f => f.file === x.row.file && up(f.upload) === up(x.row.upload) && (x.row.upload || f.bytes === x.row.bytes))) { x.fate = "same"; }
      if (x.row.why) continue;
      if (!by.has(x.row.student_id)) by.set(x.row.student_id, []); by.get(x.row.student_id).push(x);
    }
    for (const [sid, list] of by) {
      const before = prior.filter(f => f.student_id === sid), best = list.reduce((a, b) => later(up(b.row.upload), up(a.row.upload)) ? b : a);
      for (const x of list) {
        if (x.fate === "same") continue;
        if (x !== best || before.some(f => later(up(f.upload), up(x.row.upload)))) { x.fate = "not_used"; x.why = "earlier"; }
        else if (graded && before.some(isIn)) { x.fate = "not_used"; x.why = "being_graded"; }
        else x.fate = "check";
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- the booklet numbers
  // At random from the numbers not used, three digits, four for a class above 500. A number once given stays with its student.
  function below(n) { const lim = Math.floor(0x100000000 / n) * n, b = new Uint32Array(1); do root.crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n; }
  function drawNumber(used, classSize) {
    const [lo, hi] = classSize > 500 ? [1000, 9999] : [1, 999], free = [];
    for (let n = lo; n <= hi; n++) { const t = String(n).padStart(3, "0"); if (!used.has(t)) free.push(t); }
    if (!free.length) throw new Error("numbers");
    return free[below(free.length)];
  }
  // a new order, at random: the files in grading are written in it, so their times do not follow the class list
  function shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------------------------------------------------------------- the name map, identity\matches.csv, in the exam route's form
  const cell = s => /[",\r\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s);
  function matchesCsv(files, nameOf) {
    const rows = files.filter(isIn).map(f => [f.number, f.student_id, nameOf(f.student_id), "matched"]).sort((a, b) => a[0] < b[0] ? -1 : 1);
    return ["exam_number,student_number,name,outcome", ...rows.map(r => r.map(cell).join(","))].join("\n") + "\n";
  }

  // ---------------------------------------------------------------- mathematics in a typed answer (E142)
  // The app's rule, services/mathDelimiters.ts: $$...$$ and $...$; a lone $ is text. The two must not differ.
  function splitMath(t) {
    const out = [];
    for (const p of String(t || "").split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g)) {
      if (!p) continue;
      if (p.length >= 4 && p.startsWith("$$") && p.endsWith("$$")) out.push({ kind: "display", tex: p.slice(2, -2), source: p });
      else if (p.length >= 3 && p.startsWith("$") && p.endsWith("$")) out.push({ kind: "inline", tex: p.slice(1, -1), source: p });
      else out.push({ kind: "text", source: p });
    }
    return out;
  }

  // ---------------------------------------------------------------- the reasons, and who hands in again (rulings of 26 December 2026, items 4 to 6)
  // The reasons an instructor picks from, word for word as ruled; "other" is typed. The list follows the button: a Let in reason
  // cannot be given for a Keep out, nor the other way round.
  const REASONS = {
    let_in: [["file_type", "Right work, wrong file type"], ["permission", "Late, with permission"], ["grace", "Late, within the grace period"], ["other_way", "Handed in by email or another way, added by the instructor"], ["other", "Other (type a reason)"]],
    kept_out: [["wrong", "Wrong file (not this assignment)"], ["cannot_open", "File cannot be opened"], ["empty", "Empty, or no answers in it"], ["damaged", "Damaged or changed"], ["newer", "A newer file from the same student replaces it"], ["too_late", "Too late, no permission"], ["other", "Other (type a reason)"]] };
  // the same reason as the email to the student says it; "other" is the instructor's own words
  const AGAIN = { wrong: "the file you handed in is for a different assignment", cannot_open: "the file cannot be opened", empty: "the file has no answers in it", damaged: "the file cannot be opened" };
  // The "Hand in again" list, from the record: a student whose file was kept out for a reason that a new file mends. One that is
  // damaged or changed is on it only once the instructor asks (f.ask_again). again: the booklet number of a file taken in since.
  // A file kept out before the reasons were a list has only its typed words: they are used as "other".
  function handAgain(files) {
    const by = new Map();
    for (const f of files) {
      if (f.outcome !== "kept_out" || !f.student_id) continue;
      const d = f.decisions.filter(x => x.what === "kept_out").at(-1); if (!d) continue;
      const pick = d.pick || "other"; if (pick !== "other" && (!AGAIN[pick] || (pick === "damaged" && !f.ask_again))) continue;
      const since = files.find(x => x.student_id === f.student_id && isIn(x) && x.take > f.take), before = files.some(x => x.student_id === f.student_id && isIn(x) && x.take <= f.take);
      if (before) continue;                                            // a good file of this student is in already: nothing to hand in again
      by.set(f.student_id, { student_id: f.student_id, file: f.file, why: pick === "other" ? d.reason : AGAIN[pick], again: since ? since.number : null });
    }
    return [...by.values()];
  }

  // The email to a student who hands in again (André Knoesen's ruling of 26 December 2026, item 6, word for word). GradeLoop
  // sends nothing: the instructor copies it. What is not known yet stays in square brackets for the instructor to fill in.
  const givenName = name => { const s = String(name || "").trim(), k = s.indexOf(","); return (k >= 0 ? s.slice(k + 1).trim() : s.split(/\s+/)[0]) || s; };
  function againEmail(v) {
    const or = (x, t) => String(x || "").trim() || `[${t}]`;
    return { subject: `${v.course}: please hand in ${v.assignment} again`, body: `Dear ${givenName(v.name)},

Your file for ${v.assignment} could not be graded: ${String(v.why).trim().replace(/\.$/, "")}.

Please hand it in again in Canvas by ${or(v.by, "date and time")}, using the same assignment. Only your new file will be graded; nothing else in your record changes.

As a reminder, here is how to hand it in:

1. In the GradeLoop Student Submission app, open the file for ${v.assignment} (not another assignment's) and check your answers are there.
2. Press Download. The app saves a file whose name ends in .bsz.
3. In Canvas, open ${v.assignment} and upload that .bsz file.

If you have trouble doing this, contact your TA (${or(v.ta, "TA contact")}).

If you think this is a mistake, reply to this email.

${or(v.instructor, "instructor name")}
${v.course}
` };
  }

  // What each student typed, as text: submissions\typed\<number>.json, { unit id: text }. Grade shows this, and not a picture of
  // the page (W30). A unit left empty has "". It is kept with the student files, and never in grading or output: a student can
  // type a name in an answer, and nothing in those two folders may say who.
  const typedOf = (asg, number, answers) => ({ gradeloop_answers: 1, number, text: Object.fromEntries(asg.units.filter(u => u.typed).map(u => [u.id, (answers[u.id] && answers[u.id].text) || ""])) });

  const GLU = { againEmail, REASONS, AGAIN, handAgain, typedOf, FORMAT, LIMIT, ANSWER_PAGES, STEPS, CANNOT_LET_IN, openZip, photoUnits, checkFile, assignmentOf, isIdentityKey, characters, words, sortOut, isIn, drawNumber, shuffle, matchesCsv, splitMath, sha256Hex };
  if (typeof module !== "undefined" && module.exports) module.exports = GLU; else root.GLU = GLU;
})(typeof window !== "undefined" ? window : globalThis);
