// GradeLoop: the question check. A prepared folder's questions are read by these rules once, at Bring in (E166, 27 December 2026;
// gl_intake.js, GLI.gate). What follows, the chat assistant's reading and the sign-off, is for an exam written in Author or made
// from the instructor's own PDF: it runs in Typeset before the print file is approved.
//
// Step: 1 Typeset. Invariants: 1 and 2 (names and IDs never leave the instructor's computer; the online
// AI provider gets nothing identifying). A question that asks students for personal information puts that
// information into the answers, where the check for names may or may not catch it; GradeLoop is the one tool that
// sees the exam before it is printed, so the question itself is checked here, and the instructor signs off.
//
// The order, ruled by the lead maintainer (15 December 2026): these fixed rules first; then the instructor's own
// chat assistant, given prompts/question_check.md with this exam's questions filled in, as the final advice; then
// the instructor's sign-off on every flagged question. The instructor decides; GradeLoop flags and records.
//
// Two kinds of flag. FIRM: the question asks for a name (the student's or a partner's), a student ID, an email
// address, a phone number, an address or a date of birth. SOFT: the question may ask about personal circumstances (health, family,
// finances, where a student lives or grew up, how the student feels, the student's age). Both need sign-off; a soft flag is worded as
// a possibility.
//
// Three sign-off choices for a flagged question (lead maintainer, 15 December 2026): "confirmed" (it asks for no
// personal information), "changed" (the instructor will change it; the gate refuses until it is checked again), and
// "never send" (keep the question, but its answers never go to an AI provider). "Never send" marks the
// question's answer boxes "graded by people only" in Print; AI assistance never sends a people-only box, to read or
// to suggest. The question is mapped to its boxes by name ("Question 2" is "Q2", "2(a)", "2(b)") or, for a "Page k"
// item, by page; the gate checks that every one of those boxes is still people-only when the print file is approved.
//
// What the rules cannot do: they read words, so indirect wording ("tell us a little about yourself") can pass them.
// That is why the chat assistant's reading is required as well, and why the instructor signs off.
//
// The record is exam\question_check.json. Print's approval is refused while that record is missing, has a flagged
// question not confirmed, or holds a fingerprint (SHA-256 of a question's text) that no longer matches the exam:
// one gate, in Print's approval (QC.gate below, called by GradeLoop_print.html before anything is built).
//
// Runs in the browser (window.QC) and in Node (module.exports), unchanged; no outside library.
"use strict";
(function (root) {
  const FORMAT = "gradeloop-question-check-1";

  // ------------------------------------------------------------------------------------------- the rules
  // Each rule: an id, its kind (firm or soft), the words it looks for (one regular expression, read against the
  // question's plain text, ignoring case), and the reason shown to the instructor. One comment per rule says why.
  const RULES = [
    // The student's own name. "Name the three laws" is an ordinary instruction, so the rule needs "your" or "student".
    { id: "name", kind: "firm", re: /\b(your|student'?s?)\s+(full\s+|first\s+|last\s+|family\s+|given\s+|preferred\s+)?name\b|\b(write|print|sign)\s+(down\s+)?your\s+name\b/i,
      reason: "asks for the student's name" },
    // A partner's or group member's name: the student would write another student's name into the answer.
    { id: "partner", kind: "firm", re: /\b(partner|teammate|team\s*mate|group\s+members?|lab\s+mate|classmate)'?s?\s+(full\s+)?names?\b|\bnames?\s+of\s+(your|the)\s+(lab\s+)?(partners?|teammates?|group\s+members?|classmates?)\b|\bwho\s+(did\s+)?you\s+work(ed)?\s+with\b/i,
      reason: "asks for the name of a partner or group member" },
    // A student ID in any of its usual names.
    { id: "student_id", kind: "firm", re: /\b(student|sis|university|campus|uc\s*davis)\s*(id|i\.d\.|number|no\.?)\b|\byour\s+(id|i\.d\.)\b|\bid\s+number\b|\b(kerberos|login|user\s*name)\b/i,
      reason: "asks for a student ID or login" },
    // An email address. Mentioning email at all in an exam question is rare enough to flag firmly.
    { id: "email", kind: "firm", re: /\be-?mail\b/i,
      reason: "asks for an email address" },
    // A phone number. "Cell" alone is not enough: solar cells and battery cells are ordinary exam words.
    // "Phone" alone is not either: a lab about a phone's sensors names one in every question (R14, 27 December 2026).
    { id: "phone", kind: "firm", re: /\b(tele)?phone\s*(numbers?\b|nos?\.|#)|\bmobile\s+numbers?\b|(?<!\b(solar|battery|fuel|memory|storage|unit|photovoltaic|voltaic|array|table)\s+)\bcell\s+numbers?\b(?!\s*(\d|of\b|in\b|[a-z]\b))|\byour\s+(\w+\s+)?(tele)?phone\b(\W+\w+){0,2}?\W*(\bnumbers?\b|\bnos?\.|#)|\bwhat('s|\s+is)\s+your\s+(\w+\s+)?(tele)?phone\s*($|[?.!,;:)])/i,
      reason: "asks for a phone number" },
    // A postal address. "IP address" and "memory address" are ordinary exam words, so the rule needs a kind of address.
    { id: "address", kind: "firm", re: /\b(your|home|mailing|street|postal|campus|local|permanent)\s+address\b/i,
      reason: "asks for an address" },
    // Health, including mental health and disability.
    { id: "health", kind: "soft", re: /\b(your|their)\s+(own\s+)?(health|illness|disabilit(y|ies)|medical|medication|diagnosis|condition)\b|\b(mental\s+health|disabilit(y|ies)|diagnosed|anxiety|depression|illness|medical\s+(conditions?|history|issues?|problems?))\b/i,
      reason: "may ask about the student's health" },
    // Family and household.
    { id: "family", kind: "soft", re: /\b(your|their)\s+(own\s+)?(family|parents?|mother|father|siblings?|brothers?|sisters?|children|kids|household|spouse|husband|wife|relatives?)\b/i,
      reason: "may ask about the student's family" },
    // Money: income, debt, rent, what the student earns or owes.
    { id: "finances", kind: "soft", re: /\b(your|their)\s+(own\s+)?(income|finances?|financial|debts?|salary|wages?|rent|savings|loans?|bank)\b|\bhow\s+much\s+(money\s+)?(do\s+)?you\s+(earn|make|owe|spend)\b/i,
      reason: "may ask about the student's finances" },
    // Where the student lives or comes from. "Where you are from where you started" is dead reckoning, not a home (R16).
    { id: "home", kind: "soft", re: /\bwhere\s+(are\s+you|(do\s+|did\s+)?you\s+(are|come))\s+from(?!\s+(where|when|what|how|the|a|an|your|this|that|its?|any|each)\b)|\bwhere\s+(do\s+|did\s+)?you\s+(live|grew\s+up|grow\s+up|were\s+born)\b|\bwhere\s+were\s+you\s+born\b|\byour\s+(home\s*town|neighbou?rhood|birthplace|place\s+of\s+birth|country\s+of\s+origin|nationality|dorm|residence|apartment)\b/i,
      reason: "may ask where the student lives or grew up" },
    // Date of birth identifies a student, with a name or without (lead maintainer, 15 December 2026, 07:09: firm).
    { id: "birth_date", kind: "firm", re: /\b(date\s+of\s+birth|birth\s*day|birth\s*date|d\.?o\.?b\.?|when\s+were\s+you\s+born)\b/i,
      reason: "asks for the student's date of birth" },
    // Age is personal, but does not identify a student on its own (same ruling: soft).
    { id: "age", kind: "soft", re: /\b(your\s+age|how\s+old\s+are\s+you)\b/i,
      reason: "may ask for the student's age" },
    // A personal account: "describe a time when you ..." invites the student to write about their own life.
    { id: "personal_account", kind: "soft", re: /\b(describe|tell\s+(us|me)\s+about|write\s+about)\s+(a|an|one)\s+(personal\s+)?(time|experience|situation|moment|occasion)\s+(when|in\s+which|where)\s+you\b|\btell\s+(us|me)\s+about\s+yourself\b/i,
      reason: "may ask the student to write about their own life" },
    // Feelings and wellbeing: check-in questions ("How do you feel today?") are the ones most likely to draw out
    // health, mood, family or money matters (lead maintainer, 15 December 2026).
    { id: "wellbeing", kind: "soft", re: /\bhow\s+(are|do|have)\s+you\s+(been\s+)?(feel(ing)?|doing|coping)\b|\bhow\s+you\s+(feel|are\s+feeling|are\s+doing|are\s+coping)\b|\byour\s+(mood|well-?being|feelings?|stress(\s+levels?)?|mental\s+state|week)\b|\bwhat\s+(has\s+been|is|was|'s)\s+(hard|difficult|stressful|challenging|tough)\s+for\s+you\b|\b(anything|something)\s+(going\s+on\s+)?outside\s+(of\s+)?(class|school)\b|\boutside\s+(of\s+)?(class|school)\b[^.?!]*\b(affect|affects|affecting|affected)\b/i,
      reason: "This question may invite students to share personal matters, such as how they feel. Answers to it should not go to an AI provider." },
  ];
  const DECISIONS = { confirmed: "confirmed", changed: "changed", never: "never send" };

  // The question's plain text, for the rules and for the first words: the mathematics' markup removed
  // ($...$, \text{...}, \Omega), so that the words are read as a person reads them.
  function plain(text) {
    return String(text)
      .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")                  // figures
      .replace(/\\(text|mathrm|textbf|emph)\{([^}]*)\}/g, " $2 ")
      .replace(/\\[a-zA-Z]+/g, " ").replace(/[$\\{}^_]/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  // Each question against every rule: { flag: "firm" | "soft" | "none", reasons: [...], rules: [ids] }.
  function checkQuestion(text) {
    const t = plain(text), hit = RULES.filter(r => r.re.test(t));
    const flag = hit.some(r => r.kind === "firm") ? "firm" : hit.length ? "soft" : "none";
    return { flag, reasons: hit.map(r => r.reason), rules: hit.map(r => r.id) };
  }

  // ------------------------------------------------------------------------------------ where the text comes from
  // From GradeLoop Author: the author input (author\author_input.md). Each "## Question N" is one question, with its
  // parts ("### (a)") and its own text; the lines that only set layout (points, answer space) and figures are left out.
  function questionsFromAuthor(md) {
    const lines = String(md).replace(/\r\n?/g, "\n").split("\n"), out = [];
    let cur = null;
    for (const line of lines) {
      const h = line.match(/^##\s+Question\s+([^\s#].*?)\s*$/i);
      if (h) { cur = { label: "Question " + h[1], lines: [] }; out.push(cur); continue; }
      if (/^##\s+/.test(line) && !/^###/.test(line)) { cur = null; continue; }       // another section: the question ended
      if (!cur) continue;
      if (/^\s*(points|answer\s+space)\s*:/i.test(line) || /^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(line) || /^\s*-{3,}\s*$/.test(line)) continue;
      const part = line.match(/^###\s+(.*)$/);
      cur.lines.push(part ? part[1] : line);
    }
    return out.map((q, i) => ({ item: i + 1, label: q.label, text: q.lines.join("\n").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(), noText: false }));
  }

  // From a PDF made without Author: the PDF's text layer, page by page (pages: [{ page, text }], text "" when the page
  // has no text layer). Questions are split at "Question N" or "Problem N"; when no heading is found, each page is one
  // item. A page with no text layer becomes an item the instructor signs off by sight.
  function questionsFromPdf(pages) {
    const out = [], head = /(?:^|\n)\s*(Question|Problem)\s+(\d+[A-Za-z]?)\b/g;
    const anyHead = pages.some(p => { head.lastIndex = 0; return head.test(p.text || ""); });
    let cur = null;
    for (const p of pages) {
      const text = String(p.text || "").replace(/\r\n?/g, "\n");
      if (!text.trim()) { cur = null; out.push({ label: `Page ${p.page} (no text layer)`, text: "", noText: true, page: p.page }); continue; }
      if (!anyHead) { out.push({ label: `Page ${p.page}`, text: text.trim(), noText: false, page: p.page }); continue; }
      head.lastIndex = 0; let m, last = 0;
      const cuts = []; while ((m = head.exec(text))) cuts.push({ at: m.index, label: `${m[1]} ${m[2]}` });
      if (!cuts.length || cuts[0].at > 0) { const before = text.slice(0, cuts.length ? cuts[0].at : text.length).trim();
        if (before) { if (cur) cur.text += "\n" + before; else { cur = { label: `Page ${p.page}`, text: before, noText: false, page: p.page }; out.push(cur); } } }
      for (let i = 0; i < cuts.length; i++) {
        last = i + 1 < cuts.length ? cuts[i + 1].at : text.length;
        cur = { label: cuts[i].label, text: text.slice(cuts[i].at, last).trim(), noText: false, page: p.page }; out.push(cur);
      }
    }
    return out.map((q, i) => ({ item: i + 1, label: q.label, text: q.text.trim(), noText: q.noText }));
  }

  // The first words of a question, as given to the chat assistant and checked in its reply.
  const FIRST_WORDS = 6;
  function firstWords(text) { return plain(text).split(" ").filter(Boolean).slice(0, FIRST_WORDS).join(" "); }
  // A question as a person reads it on the screen: its own label, then its opening words (R15). The author input Bring in writes has
  // "label:" lines and the parts' letters on lines of their own; they are for Typeset. The fingerprint and the prompt keep the text whole.
  function shownAs(q) {
    const L = String(q.text).split("\n"), labels = L.map(l => (l.match(/^\s*label:\s*(.+?)\s*$/i) || [])[1]).filter(Boolean);
    const words = firstWords(L.filter(l => !/^\s*label:/i.test(l) && !/^\s*\([a-z0-9]+\)\s*$/i.test(l)).join("\n"));
    return { label: labels.find((l, i) => /\(/.test(l) || i === labels.length - 1) || q.label, words };
  }
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  // The fingerprint: SHA-256 of the question's text as printed, whitespace joined, so that a reflowed line does not
  // count as a change but any change of a word does. sha256 is the caller's (crypto.subtle in the browser, crypto in Node).
  const fingerprintText = text => String(text).replace(/\s+/g, " ").trim();
  async function fingerprints(questions, sha256) {
    const out = [];
    for (const q of questions) out.push({ item: q.item, label: q.label, noText: !!q.noText, fingerprint: await sha256(fingerprintText(q.text)) });
    return out;
  }

  // ------------------------------------------------------------------------------------ the chat assistant
  // The prompt, prompts/question_check.md, holds {{QUESTIONS}}; GradeLoop fills it with every question.
  function fillPrompt(template, questions) {
    const block = questions.map(q => q.noText
      ? `ITEM ${q.item}\nFIRST WORDS: (none: no text; the instructor checks this page by sight)\nTEXT:\n(no text)`
      : `ITEM ${q.item}\nFIRST WORDS: ${firstWords(q.text)}\nTEXT:\n${q.text}`).join("\n\n");
    return String(template).replace("{{QUESTIONS}}", block);
  }

  // The reply, pasted back by the instructor. Refused, with a plain message, when it is blank, not in the format,
  // missing a question, or when its first words do not match this exam. On success: one row per item.
  function parseReply(reply, questions) {
    const fail = message => ({ ok: false, message });
    const text = String(reply || "").replace(/\r\n?/g, "\n");
    if (!text.trim()) return fail("The reply is blank. Paste the chat assistant's whole reply into the box.");
    const lines = text.split("\n").map(l => l.trim().replace(/^`+|`+$/g, "").trim());   // a code fence around the block is allowed
    const begin = lines.findIndex(l => /^BEGIN QUESTION CHECK$/i.test(l)), end = lines.findIndex(l => /^END QUESTION CHECK$/i.test(l));
    if (begin < 0 || end < 0 || end < begin)
      return fail("The reply is not in the format GradeLoop asked for: it must contain a line BEGIN QUESTION CHECK, one line per item, and a line END QUESTION CHECK. Ask the chat assistant to answer again in exactly that format.");
    const body = lines.slice(begin + 1, end).filter(l => l && !/^[|\s:-]+$/.test(l));
    const rows = new Map();
    for (const l of body) {
      const cells = l.replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
      if (cells.length !== 5) return fail(`The reply is not in the format GradeLoop asked for: the line "${l.slice(0, 80)}" does not have five parts separated by |. Ask the chat assistant to answer again in exactly that format.`);
      const [num, words, yn, kind, reason] = cells;
      const n = +String(num).replace(/^item\s*/i, "");
      const ask = yn.toLowerCase(), k = kind.toLowerCase();
      if (!Number.isInteger(n) || n < 1 || !/^(yes|no)$/.test(ask) || !/^(firm|soft|none)$/.test(k) || (ask === "yes") !== (k !== "none") || !reason)
        return fail(`The reply is not in the format GradeLoop asked for: the line "${l.slice(0, 80)}" must read: item number | first words | yes or no | firm, soft or none | reason (yes goes with firm or soft, no with none). Ask the chat assistant to answer again in exactly that format.`);
      if (rows.has(n)) return fail(`The reply gives item ${n} twice. Ask the chat assistant to answer again, one line per item.`);
      rows.set(n, { item: n, words, asks: ask === "yes", flag: k, reason });
    }
    const missing = questions.filter(q => !rows.has(q.item)).map(q => q.item);
    if (missing.length) return fail(`The reply is missing ${missing.length === 1 ? "item" : "items"} ${missing.join(", ")}. Every item must be answered; ask the chat assistant to answer again for all ${questions.length} items.`);
    const extra = [...rows.keys()].filter(n => !questions.some(q => q.item === n));
    if (extra.length) return fail(`The reply answers ${extra.length === 1 ? "item" : "items"} ${extra.join(", ")}, which this exam does not have (it has ${questions.length}). The reply may be for another exam: paste the reply for this exam.`);
    for (const q of questions) {
      if (q.noText) continue;
      if (norm(rows.get(q.item).words) !== norm(firstWords(q.text)))
        return fail(`Item ${q.item}'s first words in the reply ("${rows.get(q.item).words}") do not match this exam ("${firstWords(q.text)}"). The reply may be for another exam or an older version: copy the prompt again and paste the new reply.`);
    }
    return { ok: true, rows: questions.map(q => rows.get(q.item)) };
  }

  // ------------------------------------------------------------------------------------ questions and answer boxes
  // The answer boxes a question owns: boxes [{ name, page }] as Print holds them (page: the exam PDF's page).
  // "Question N" or "Problem N": the box named QN, or N(a), N(b) ...; "Page k": every box on page k.
  function boxesFor(q, boxes) {
    const page = String(q.label).match(/^Page\s+(\d+)/i), num = String(q.label).match(/^(?:Question|Problem)\s+(\d+[A-Za-z]?)/i);
    if (page) return boxes.filter(b => +b.page === +page[1]).map(b => b.name);
    if (!num) return [];
    const n = num[1].toLowerCase();
    return boxes.filter(b => { const nm = String(b.name).trim().toLowerCase(); return nm === "q" + n || nm === n || nm.startsWith(n + "(") || nm.startsWith("q" + n + "("); }).map(b => b.name);
  }

  // ------------------------------------------------------------------------------------ the sign-off and the gate
  // A question needs a decision when either check flagged it, or when it has no text (checked by sight).
  const needsDecision = (q, rules, asst) => !!q.noText || rules.flag !== "none" || (asst && asst.flag !== "none");

  // E157, E160 (26 December 2026): a homework or a lab may not ask students for a name, a partner, a student ID, an email, a phone
  // number, an address or a date of birth. Such a question cannot be confirmed; it is reworded. By GradeLoop's own rules, or by
  // the chat assistant's firm flag when its reason names one of these.
  const IDENTITY = new Set(["name", "partner", "student_id", "email", "phone"]), SAYS = /\b(names?|partners?|team\s?mates?|classmates?|group\s+members?|(student\s+)?ids?|student\s+numbers?|logins?|user\s?names?|e-?mails?|phones?|address(es)?|births?|birth\s*(days?|dates?))\b/i;
  const MAY_NOT = "This homework or lab asks students for a name, partner, student ID, email, phone number, address or date of birth. It cannot ask for these. Reword it, then check again.", MAY_NOT_EXAM = MAY_NOT.replace("This homework or lab", "This exam");      // Bring in, on an exam (E166)
  // A phone number, an address, a date of birth, for a homework or a lab only. The exam's rules above flag every "local address"
  // and "birthday"; a refusal with no way past needs the request itself, so that a local address in a program and
  // the birthday problem stay the instructor's decision, as on an exam.
  const WORK_CONTACT = [/\b(write|give|state|enter|list|provide|include|what\s+is|what's)\s+(\w+\s+){0,3}your\s+((cell|mobile|home)\s+)?((tele|cell)?phone|cell|mobile)\s*(?=$|[.?!,;:)]|(and|or|so|below|here|above)\b)/i,
    /\b(your|home|mailing|street|postal|campus)\s+address(es)?\b/i, /\byour\s+((full|current|permanent|local|home|street|mailing|postal|campus|billing|own)\s+){1,3}address\b/i,
    /\b(date\s+of\s+birth|birth\s*date|d\.o\.b\b|dob\b|when\s+were\s+you\s+born)|\b(your|partner'?s|student'?s)\s+birth\s*day\b|\bwhen\s+is\s+your\s+birth\s*day\b/i];
  // more ways to ask for a name or a partner, for a homework or a lab only: the rules above are an exam's too, and stay as they are
  const WORK_ASKS = [/\bwho(m)?\s+(was|were|is|are)\s+(your|the\s+other|in\s+your)\s+(\w+\s+)?(partners?|team\s?mates?|group(\s+members?)?|classmates?|collaborators?|team)\b/i,
    /\b(list|give|state|write|name|identify|include|enter|provide|tell\s+(us|me))\s+(down\s+)?(who\s+)?(your|(all|each|every)(\s+of)?(\s+your)?)\s+((lab|group|team|project|study)\s+)?(partners?|team\s?mates?|(?<=(group|team|project|study|your)\s+)members?|classmates?|collaborators?)\b/i,
    /\bwho(m)?\s+(else\s+)?((did|have|had)\s+)?you\s+(\w+\s+)?(work|collaborat|partner|pair|team)\w*\b/i, /\bwho\s+(else\s+)?(helped|worked\s+with|assisted)\s+you\b/i, /\bnames?\s+of\s+(everyone|anyone|all|the\s+(people|person|students?))\b.*\b(you|your|group|team|lab)\b/i];
  // "Do not write your name" asks for nothing (ruling of 26 December 2026, 22:15): those words are passed over, and the rest is read
  const VERBS = String.raw`writ(?:e|ing)|put(?:ting)?|giv(?:e|ing)|includ(?:e|ing)|enter(?:ing)?|stat(?:e|ing)|add(?:ing)?|typ(?:e|ing)|sign(?:ing)?|print(?:ing)?|shar(?:e|ing)|mention(?:ing)?|provid(?:e|ing)`;
  const notTo = v => new RegExp(String.raw`\b(?:do\s+not|don'?t|never|must\s+not|should\s+not|shouldn'?t|please\s+avoid|avoid|without)\s+(?:ever\s+)?(?:${v})\b(?:(?!\b(?:but|and|then)\s+(?:\w+\s+)?(?:writ|put|giv|includ|enter|stat|add|typ|sign|print|provid|list)).)*`, "gi");
  const NOT_TO_ASK = notTo(VERBS), NOT_TO = notTo(VERBS + "|us(?:e|ing)");      // "Do not use email" is no request in the instructions; in a question it still mentions email
  const sentences = text => String(text || "").replace(/\b(e\.g|i\.e|d\.o\.b|i\.d)\./gi, m => m.replace(/\./g, "")).replace(/[\u2018\u2019]/g, "'").split(/(?<=[.?!;\n])/);
  // mention: a question that only mentions email counts too; false on an exam at Bring in (E169, askedAtBringIn)
  function mayNotAsk(rules, asst, text = "", mention = true) {
    const all = sentences(text), left = all.map(x => x.replace(NOT_TO_ASK, " ")), cut = left.some((x, i) => x !== all[i]), t = cut ? left.join("") : text, hit = cut ? checkQuestion(t).rules : (rules && rules.rules) || [];
    return [...WORK_ASKS, ...WORK_CONTACT].some(r => r.test(plain(t))) || hit.some(x => IDENTITY.has(x) && (mention || x !== "email")) || !!(asst && asst.flag === "firm" && SAYS.test(asst.reason || ""));
  }

  // The assignment's general instructions (E160). They are read sentence by sentence. "Do not write your name" asks for nothing, so
  // and passes here too. An email or a login counts when it is asked for: "Email the instructor" is an ordinary instruction.
  const ASK_VERB = String.raw`(?:write|give|state|include|provide|enter|add|list|put|print|type|fill\s+in|tell\s+(?:us|me)|sign)`, HANDLE = String.raw`(?:e-?mails?(?:\s+address(?:es)?)?|logins?|user\s*names?|kerberos(?:\s+id)?)`;
  const ASKS_HANDLE = [new RegExp(String.raw`\b${ASK_VERB}\s+(?:\w+[\s,]+){0,8}?(?:your|an|the|their|each|every|student'?s?)\s+(?:(?:own|uc|ucd|davis|campus|school|university|student|personal|full|partner'?s?)\s+)*${HANDLE}\b`, "i"),
    new RegExp(String.raw`\b${ASK_VERB}\s[^.?!]*(?:\band|\bor|,|/)\s*${HANDLE}\b(?!\s+(?:me|us|the|your|it|them|him|her|a|an|any|with)\b)`, "i"), new RegExp(String.raw`\bwhat(?:\s+is|'s)\s+your\s+(?:\w+\s+)?${HANDLE}\b`, "i"), new RegExp(String.raw`^\W*(?:your\s+)?(?:(?:full|first|last|student)\s+)?(?:${HANDLE}|names?|(?:lab\s+)?partners?|student\s+id|id|phone(?:\s+number)?|address|date\s+of\s+birth)\s*(?::\s*_*\s*$|:?\s*_{2,})`, "i")];      // a line to fill in; "Email: teacher@..." is not one
  function mayNotInstruct(text) {
    return sentences(text).map(x => x.replace(/[.?!;\n]+$/, "")).some(line => { const s = line.replace(NOT_TO, " "), r = checkQuestion(s);
      return mayNotAsk({ rules: r.rules.filter(x => x === "name" || x === "partner" || x === "phone" || (x === "student_id" && !/\b(kerberos|login|user\s*name)\b/i.test(s)) || (x === "student_id" && /\b(student|sis|university|campus|uc\s*davis)\s*(id|number|no)\b|\byour\s+id\b|\bid\s+number\b/i.test(s))) }, null, s) || ASKS_HANDLE.some(x => x.test(s)); });
  }
  // E169 (27 December 2026), an exam at Bring in: a question that asks students for their own email address stops; one that only
  // mentions email (an email server) brings MENTIONS_EMAIL. A homework or a lab stops at either, as before (E160). There are too many ways to
  // ask to list them, so the rule goes the other way: what is about email itself is set aside (ABOUT_EMAIL), and email that is left in a sentence
  // stops when the student or the group is tied to it (TIED). ASKS_EMAIL has the ways of asking that speak to no one: a blank, "Enter an email".
  const ABOUT_EMAIL = [/\b(?:e-?mails?)(?:\s+address(?:es)?)?(?:'s)?\s+(?:clients?|servers?|programs?|apps?|messages?|headers?|systems?|providers?|software|filters?|functions?|code|scripts?|services?|protocols?|traffic|attachments?|viruse?s?|thread|list|exchange)\b/gi,
    /\b(?:sen[dt]s?|sending|receiv(?:e|es|ed|ing)|opens?|opened|opening|deliver(?:s|ed|ing)?|reads?|reading|forwards?|forwarded|compos(?:e|es|ed|ing)|writes?|writing|wrote|drafts?|gets?|got)\s+(?:(?:you|us|me|him|her|them)\s+)?(?:(?:an?|the|one|this|that|these|those|new|two|three|many|several|\d+)\s+)*(?:(?!your\b|my\b|valid\b|working\b)\w+\s+)?e-?mails?\b(?!\s+(?:address|account|(?:that\s+)?(?:we|i)\s+(?:can|may|could)))/gi,
    /\be-?mails?\s+(?:(?:has|have|is|are|was|were|will|be|been|had)\s+)*(?:arriv\w+|delayed|sent|delivered|lost|routed|encrypted|received|bounce\w*)\b/gi, /\be-?mail(?:s|ed|ing)?\s+(?:its|their|the|this|a|all|every|his|her|your)\s+(?!address|account|(?:instructor|professor|teacher|grader|ta)\s+(?:should|can|may|could|will|must))(?=\w)/gi, /\be-?mails\s+you\b/gi, /\b(?:each|every|all|unwanted|spam|junk)\s+e-?mails?\b(?!\s+(?:address|of|for))/gi, /\b(?:in|an?)\s+(?:an?\s+|the\s+|this\s+|valid\s+|invalid\s+)(?:valid\s+|invalid\s+)?e-?mail(?:\s+address)?\b(?=\s*[.?!,;:]|\s*$)/gi,
    /\b(?:us(?:e|es|ed|ing)|by|via|through|over)\s+(?:the\s+|an\s+)?e-?mail\b(?!\s+(?:address|account|so|that|we|you))/gi, /\b(?:was|were|is|are|been)\s+e-?mailed\b/gi];
// Tied to the address itself; "your" or "you" elsewhere in the sentence ("in your own words", "your server") asks for none (27 December, 16:42).
  const OWN = String.raw`(?:(?:own|uc|ucd|davis|campus|school|university|college|student|personal|preferred|best|current|full|main|primary|work|regular|usual|valid|name|names|id|section|phone|number|and|or|&|,|/)[\s,]*)*`, LINK = String.raw`(?:that|which|is|are|do|does|did|should|can|could|would|will|may|best|good|reaches|goes|works|with|for|to|has|have|canvas|on|in)`;
  const TIED = [new RegExp(String.raw`\b(?:your|yours|my|(?:student|partner|member|person|(?:team|class|group|lab)\s?mate)(?:'s|s'|s|')?|everyone's|group's|team's)[\s,]+${OWN}e-?mails?\b`, "i"),
    new RegExp(String.raw`\be-?mails?(?:\s+(?:address(?:es)?|account))?\s+(?:${LINK}\s+){0,5}(?:you|us|we|i|me|your\s+(?:\w+\s+)?(?:account|record|file)|your\s+(?:instructor|professor|teacher|grader|ta)\s+(?:should|can|may|could|will|must))\b(?!\s+(?:think|say|know|believe|expect))`, "i"),
    /\be-?mails?(?:\s+address(?:es)?)?\s+(?:of|for|from)\s+(?:\w+\s+){0,4}?(?:you|yourself|group|team|partners?|members?|(?:team|class|group|lab)\s?mates?|students?|everyone|whoever|person|people)\b/i,
    /\b(?:you|yourself|team|group)\s+(?:shares?|has|have|uses?|by)\s+(?:(?:one|an?|the|this)\s+)?(?:\w+\s+)?e-?mail\b/i, /\b(?:giv(?:e|ing)|list|state|write|provide|include)\s+(?:down\s+)?(?:(?:us|me)\s+)?(?:both|all|the|an?|one)\s+e-?mails?\b(?=\s*(?:$|[.?!,;:]|to\s+(?:send|reach|use)\b|and\b))/i,
    /\b(?:name|give|state|share)\s+(?:us\s+)?(?:an?|one|the)\s+e-?mail\b[^.?!]*\b(?:you|your|we|us)\b/i];
  const ASKS_EMAIL = [/\bwhose\s+e-?mail\b/i, /\be-?mail(?:ed\s+(?:to|at)|s|\s+address(?:es)?)?(?:\s*\([^)]*\))?[)\]]?\s*(?:is\s*)?[:=]?\s*(?:(?:\\?_\s*){2,}|\.{4,}|\u2026|\[\s*\]|\\(?:underline|rule|hrulefill)\b)/i, /\be-?mail(?:ed\s+to|\s+address(?:es)?)?(?:\s*\([^)]*\))?[)\]]?\s*:\s*(?:\([^)]*\)\s*)?(?:\n|$)/i, /_{2,}\s*@/,
    /(?:^|[\n.?!;])[^\w\n]*(?:\w+\s+)?e-?mail(?:\s+address)?\s*[.?!]*\s*(?=\n|$)/i,      // a line of its own: "Email?"
    /\b(?:giv(?:e|ing)|provid(?:e|ing)|enter|state|includ(?:e|ing)|leave|supply|specify|fill\s+in|type|need|requires?|record|submit)\s+(?:(?:an?|the|one|any|at\s+least|valid|working|current)\s+)*e-?mails?(?:\s+address(?:es)?)?\s*(?=$|[.?!,;:)\n]|(?:so|where|below|here|above)\b)/i, /\b(?:writ(?:e|ing)|put|print|list|add|note)\s+(?:down\s+)?(?:(?:an?|the|one)\s+)?(?:\w+\s+)?e-?mail\s+address(?:es)?\s*(?=$|[.?!,;:)\n]|(?:so|where|below|here|above)\b|for\s+(?:\w+\s+){0,2}(?:grades?|results?|scores?|reports?|feedback)\b)/i];
  // where to reach the student or send the results, in a question that speaks of email anywhere
  const WE = String.raw`(?:we|i|(?:the|your|an?)\s+(?:instructor|professor|teacher|grader|ta|staff|course))`, REACH = String.raw`(?:reach|contact|e-?mail|send|write|reply|return|notify)`;
  const ASKS_WHERE = [new RegExp(String.raw`\b(?:can|could|should|shall|may|do|would|will|must)\s+${WE}\s+(?:\w+\s+)?${REACH}\b[^.?!]*\byou(?:rs?)?\b`, "i"), new RegExp(String.raw`\b${WE}\s+(?:can|could|should|may|will|must|would)\s+(?:\w+\s+)?${REACH}\b[^.?!]*\byou(?:rs?)?\b`, "i"),
    /\b(?:to|for)\s+(?:reach|contact|e-?mail)(?:ing)?\s+you\b/i, /\b(?:we|i)\s+(?:will|can|shall|may|could)\s+(?:\w+\s+)?(?:return|send|reply)\b[^.?!]*\bby\s+e-?mail\b/i, /\bwhere\b[^.?!]*\b(?:you|your)\b[^.?!]*\b(?:results?|grades?|scores?|marks?|feedback|reply|copy|solutions?|exam)\b/i, /\b(?:which|what|the)\s+(?:\w+\s+)?address(?:es)?\s+(?:that\s+)?(?:(?:do|does|should|can|would)\s+)?(?:you|we)\b/i, /\byou\s+(?:can|may|could)\s+be\s+(?:reached|contacted)\b/i,
    /\byou\b[^.?!]*\b(?:give|write|state|provide)\s+(?:us\s+)?(?:the|an)\s+address\s*(?:[.?!,;]|$)/i];
  const MENTIONS_EMAIL = "This question mentions email. If it asks students for their own email address, reword it.";
  function askedAtBringIn(exam, text) {      // "stop", "note" or ""
    const cut = sentences(text).map(x => x.replace(NOT_TO_ASK, " ")), t = cut.join(""), MAIL = /\be-?mail(?:s|ed|ing)?\b/i, mail = MAIL.test(t);
    const left = x => ABOUT_EMAIL.reduce((v, r) => v.replace(r, " "), plain(x));
    const asks = mail && ([...ASKS_EMAIL, ...ASKS_WHERE].some(r => r.test(t) || r.test(plain(t))) || cut.map(left).some(x => TIED.some(r => r.test(x))));
    if (asks || mayNotAsk(checkQuestion(text), null, text, !exam)) return "stop";
    return exam && mail ? "note" : "";
  }
  // The record written to exam\question_check.json at sign-off. decisions: { item: "confirmed" | "changed" | "never send" };
  // neverBoxes: { item: [box names] } for each "never send" question.
  function record({ source, questions, prints, rulesFlags, reply, parsed, decisions, by, at, neverBoxes = {} }) {
    return { format: FORMAT, source, signed_by: by, signed_at: at,
      questions: questions.map((q, i) => {
        const r = rulesFlags[i], a = parsed.rows[i], need = needsDecision(q, r, a);
        return { item: q.item, label: q.label, first_words: q.noText ? "" : firstWords(q.text), no_text: !!q.noText,
          fingerprint: prints[i].fingerprint,
          rules: { flag: r.flag, reasons: r.reasons },
          assistant: { flag: a.flag, reason: a.reason },
          decision: need ? (decisions[q.item] || null) : "no flag", decided_by: need ? by : null, decided_at: need ? at : null,
          ...(need && decisions[q.item] === DECISIONS.never ? { never_send_boxes: neverBoxes[q.item] || [] } : {}) };
      }),
      assistant_reply: reply };
  }

  // The gate, in Print's approval: { ok, problems: [plain sentences] }. current: the exam's questions now, from
  // fingerprints(); source: "author" or "pdf", as now; boxes: Print's answer boxes now, [{ name, people }].
  // Refuses on a missing record, a record from the other source, a question added, removed or changed since
  // sign-off, a missing assistant reply, a decision that is neither "confirmed" nor "never send", or a "never send"
  // question whose boxes are not all graded by people only.
  // A prepared folder's questions never come here (E166): Bring in reads them, and Publish reads them again (gl_intake.js, GLI.gate).
  function gate(rec, current, source, boxes = []) {
    const p = [];
    if (!rec || rec.format !== FORMAT || !Array.isArray(rec.questions))
      return { ok: false, problems: ["The questions have not been checked. Run the question check (Questions) and sign off first."] };
    if (rec.source !== source) p.push(`The questions were checked from ${rec.source === "author" ? "the author input" : "the PDF's text"}, but the exam now comes from ${source === "author" ? "the author input" : "the PDF"}. Run the question check again.`);
    if (!String(rec.assistant_reply || "").trim()) p.push("The chat assistant's reply is missing from the record. Run the question check again and paste the reply.");
    if (rec.questions.length !== current.length) p.push(`The exam now has ${current.length} questions; the check covered ${rec.questions.length}. Run the question check again.`);
    for (const c of current) {
      const r = rec.questions.find(x => x.item === c.item);
      if (!r) continue;
      if (r.fingerprint !== c.fingerprint) p.push(`${c.label} has changed since the check. Run the question check again.`);
      else if (r.decision === DECISIONS.never) {
        const names = r.never_send_boxes || [], loose = names.filter(n => !boxes.some(b => b.name === n && b.people));
        if (!names.length) p.push(`${c.label} is to keep its answers from the AI provider, but no answer box was marked for it. Run the question check again.`);
        else if (loose.length) p.push(`${c.label}'s answers must never be sent, but ${loose.join(", ")} ${loose.length === 1 ? "is" : "are"} not graded by people only. Tick "people only" for ${loose.length === 1 ? "it" : "them"} in the boxes, or run the question check again.`);
      }
      else if (r.decision !== "no flag" && r.decision !== DECISIONS.confirmed)
        p.push(r.decision === DECISIONS.changed ? `${c.label} was marked to be changed. Change it, then run the question check again.` : `${c.label} is flagged and has no sign-off.`);
    }
    return { ok: p.length === 0, problems: p };
  }

  const QC = { FORMAT, RULES, DECISIONS, boxesFor, FIRST_WORDS, plain, checkQuestion, questionsFromAuthor, questionsFromPdf, firstWords, fingerprintText, fingerprints, fillPrompt, parseReply, needsDecision, mayNotAsk, mayNotInstruct, askedAtBringIn, MENTIONS_EMAIL, MAY_NOT, MAY_NOT_EXAM, shownAs, record, gate };
  if (typeof module !== "undefined" && module.exports) module.exports = QC; else root.QC = QC;
})(typeof window !== "undefined" ? window : globalThis);
