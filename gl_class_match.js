// GradeLoop: does a typed answer name someone on the class list (E155, G20), or hold a label that points to a person (E156, G22)?
// Used by Check for names, on
// the instructor's computer, beside the local model's check. The class list and what matched stay in this function's caller:
// it returns yes or no, never a name. No request is made here.
//
//   parse(csvText)      classlist.csv -> { people: [{ words, joined, ids }] }, or null when it is missing, empty or unreadable
//   labels(text)        true when the text holds a label such as "Name:" or "Partner", whatever stands beside it (LABELS, below)
//   matches(text, list) true when the text holds a first name, a last name, a full name or an ID of anyone on the list
//
// A name counts as a whole word, in any case, accents aside. A name of two letters, or one that is also an ordinary word
// (COMMON), counts only when it starts with a capital letter: otherwise a class with a student called Will would have
// every "will" held. A name followed by 's ("Avery's figure") is a person's, so it counts in any case, these words too. A single letter (an initial) does not count. In the browser: window.GLN; in Node: require.
"use strict";
(function (root) {
  // COMMON: the published list. Names that are also ordinary words, or words of the subjects taught (ruling of 26 December 2026, 18:40)
  const COMMON = new Set([
    "all amber and any apple april are art august autumn baker ball bank banks basil bear bell berry best better bill",
    "bird bishop black blue bob bode body bond branch bridge bright brook brooks brown buck bush but butler",
    "carpenter case cases cash chance chase church cook copper cos cross crystal curie curry daisy",
    "dawn day days dean dollar drew drum early earnest east english euler even faith farmer",
    "field fields finch first fisher flower flowers foot for ford forest fourier fox frank french frost gardener gate",
    "gates gauss gene german gold good grace grant gray green grey guy had hall han hand hands hang hart has hawk",
    "head heart henry hertz high hill hills hope horn house hunter iris iron ivy",
    "joule joy june just key keys king knight knights lake lane laplace large last late law laws left light lights",
    "lily line lines lion little lock log long love low major mark marsh max may miles miller min model moon",
    "moss new newton nick night noble north norton not nyquist odd ode ohm old olive one page park parks part",
    "pascal pat pearl penny pepper point points pool pope porter post potter pound power powers price prince",
    "queen rain ram range ray read red reed rice rich right river rivers rob rock root rose ruby sage say see sergeant",
    "sharp shepherd short silver sin singer skip small snow son song south star stars state steel sterling stone storm",
    "street strong sue summer summers sun sung swan tan taylor temple ten tesla test tests the thevenin",
    "two unit violet volt was water waters watt weber week weeks well wells west white will winter",
    "winters wise wolf wood woods wright young",
  ].join(" ").split(" "));
  const fold = s => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").replace(/['\u2019\u02BC`]/g, "");
  const wordsOf = s => fold(s).match(/\p{L}+/gu) || [];
  const latin = w => /^[a-z]+$/i.test(w);
  // csv with quotes, as GLW.csvRows; kept here so that Node's tests need nothing else
  function rowsOf(t) { const rows = []; let row = [], c = "", q = false; t = String(t || "").replace(/^\uFEFF/, "");
    for (let i = 0; i < t.length; i++) { const ch = t[i];
      if (q) { if (ch === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
      else if (ch === '"') q = true; else if (ch === ",") { row.push(c); c = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; row.push(c); rows.push(row); row = []; c = ""; } else c += ch; }
    if (q) return []; if (c || row.length) { row.push(c); rows.push(row); } return rows.filter(r => r.some(x => x.trim())); }
  function parse(csvText) {
    const rows = rowsOf(csvText); if (rows.length < 2) return null;
    const head = rows[0].map(h => h.trim().toLowerCase()), iN = head.indexOf("name"), iS = head.indexOf("student_id"); if (iN < 0 || iS < 0) return null;
    const people = [];
    for (const r of rows.slice(1)) { const name = (r[iN] || "").trim(), id = (r[iS] || "").trim(); if (!name || !id) return null;      // a row that cannot be compared: the list is not usable
      const w = wordsOf(name), last = name.includes(",") ? wordsOf(name.split(",")[0]) : [], turned = last.length ? [...w.slice(last.length), ...last] : w;
      people.push({ words: [...new Set(w.filter(x => x.length > 1 || !latin(x)))], joined: [...new Set([w.join(""), turned.join(""), turned.length > 2 ? turned[0] + turned.at(-1) : ""])].map(x => x.toLowerCase()).filter(x => x.length >= 6), id: id.replace(/[\s.\-]/g, "").toLowerCase() }); }
    return people.length ? { people } : null;
  }
  // a run of letters (O'Brien with its own apostrophe), then a straight or curly apostrophe and an s that ends the word
  const OWNER = /(\p{L}[\p{L}\p{M}'\u2018\u2019\u02BC`]*?)['\u2018\u2019\u02BC\u2032\uFF07`]s(?![\p{L}\p{M}])/giu;
  function matches(text, list) {
    const owners = [];      // "Avery's figure": the name without its 's, read before the apostrophes go
    const t = fold(String(text || "").replace(/\\[a-zA-Z]+/g, m => " ".repeat(m.length))      // \min and \sin are mathematics, not names
      .replace(OWNER, (m, w) => { owners.push(...wordsOf(w)); return w + " "; }));
    const all = t.match(/\p{L}+/gu) || [], any = new Set(all.map(x => x.toLowerCase())), capital = new Set(all.filter(x => /^\p{Lu}/u.test(x)).map(x => x.toLowerCase()));
    for (const x of owners) { any.add(x.toLowerCase()); capital.add(x.toLowerCase()); }
    const run = all.map(x => x.toLowerCase()), glued = new Set(run), low = t.toLowerCase(), digits = low.replace(/(?<=\d)[\s.\-]+(?=\d)/g, "");
    // CamelCase: "PriyaShah" is one run of letters, two names
    for (const x of t.match(/\p{Lu}\p{Ll}+/gu) || []) { any.add(x.toLowerCase()); capital.add(x.toLowerCase()); }
    const wordHit = w => { const k = w.toLowerCase(); if (!latin(w)) return low.includes(k); return (k.length === 2 || COMMON.has(k) ? capital : any).has(k); };
    return list.people.some(p => p.words.some(wordHit)
      || p.joined.some(j => { for (const g of glued) if (g.includes(j)) return true; return false; })
      || (p.id.length >= 5 && digits.includes(p.id)));
  }
  // LABELS: the published list (order 1842 and the ruling of 19:05, 26 December 2026). Any case, as whole words.
  // WHEREVER: Partner, Partners, Student ID, SID and ID number point to a person wherever they stand. The others are also ordinary words of
  // a homework ("the name of the function", "worked with matrices"), so they count as a label with a colon or a dash after them,
  // at the start of a line, or before a word with a capital letter; "Name" also after "my", "his" and the like, and not before
  // an equals sign (code) or when it goes on "of", "for", "each"... An email address itself counts too.
  const LABELS = ["Name", "Partner", "Partners", "Student ID", "SID", "ID number", "Email", "E-mail", "Worked with", "Group members", "Teammate", "Lab partner"];
  const WHEREVER = /(?<![\p{L}\p{N}])(?:partners?|student[\s_-]*ids?|sid|id[\s_-]*(?:numbers?|nos?\.))(?![\p{L}\p{N}])/iu, ADDRESS = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[a-z]{2,}/i;
  const OTHERS = String.raw`(?:lab[\s_-]*partners?|e[\s\-\u2010-\u2015]?mails?|worked[\s_]+with|group[\s_-]*members?|team[\s-]?mates?|names?)`, L0 = String.raw`(?<![\p{L}\p{N}_])`, L1 = String.raw`(?![\p{L}\p{N}_])`;
  const COLON = new RegExp(L0 + OTHERS + String.raw`\s*[:\uFF1A\u2013\u2014-]`, "iu");
  const LINE = new RegExp(String.raw`^[\s>*#\d.()\[\]\-\u2022]*(?:(?:full|first|last|student|family|given|preferred|my|our)\s+)*` + OTHERS + L1 + String.raw`(?!\s*=)(?!\s+(?:of|for|each|every|all|any|the|these|those|two|three|one|a|an|that|which)\b)`, "imu");
  const MINE = /(?<![\p{L}])(?:my|our|his|her|their|your|student'?s?|partner'?s?)\s+(?:(?:full|first|last|family|given|preferred)\s+)?names?(?![\p{L}\p{N}_])(?!\s*=)/iu;
  const THEN_CAPITAL = new RegExp(L0 + OTHERS + String.raw`\s+(?=(\S+))`, "giu"), NOT_A_PERSON = /(?:^|[^\p{L}])(?:the|a|an|variable|function|file|field|class|method|parameter|column|same|new|this|that)\s+$/iu;
  function labels(text) {
    const t = String(text || "").normalize("NFKC").replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, "").replace(/\\(?!text|mathrm|textbf|emph)[a-zA-Z]+/g, " ");
    if (WHEREVER.test(t) || ADDRESS.test(t) || COLON.test(t) || LINE.test(t) || MINE.test(t)) return true;
    for (const m of t.matchAll(THEN_CAPITAL)) if (/^\p{Lu}\p{L}/u.test(m[1]) && !NOT_A_PERSON.test(t.slice(0, m.index))) return true;
    return false;
  }
  const GLN = { parse, matches, labels, LABELS, COMMON };
  if (typeof module !== "undefined" && module.exports) module.exports = GLN; else root.GLN = GLN;
})(typeof window !== "undefined" ? window : globalThis);
