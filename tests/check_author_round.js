// The chat-assistant round in Author: fields out of the text, the instructor's numbers, the assistants named (addendum 17, N1 to N4).
//
//   node tests/check_author_round.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print. Rulings register E6 (question numbers kept as written) and E7 (the chat assistants named from
// the check-in; the second opinion names a different one and lists differences only).
//   N1: a part whose text repeats its own points ("(2.5 points)") is sent back to the chat assistant, named; the prompt
//       tells the assistant to take the points and answer space out of the text.
//   N2: an author input whose first question is "## Question 2" is read, numbered 2; "No questions found" only when there
//       is no question at all; the prompt says to number each question as the exam does.
//   N3: step 0 says "Open a new chat in <the first assistant the check-in lists>".
//   N4: the content check's line: "Optional, a second opinion: ask a different chat assistant (<the second>) to compare
//       your exam with the author file. It lists only the differences; nothing is rewritten." With one assistant listed,
//       it says a second, different one is recommended.
// Fixtures: the demo exam's author input and invented check-ins, in the browser's private storage, removed at the end,
// pass or fail. Serves this folder on http://127.0.0.1:8803, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8803, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASES = ["ar99_one", "ar99_two"];
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pdf": "application/pdf", ".md": "text/plain", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let p = null;
  try {
    p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => {
      await LOADED; const out = {};
      const demo = await (await fetch("demo/DEMO101_exam/author/author_input.md")).text();
      // N1: the demo's first part with its points repeated in the text, as André Knoesen's walk had it
      const qs = demo.indexOf("## Question 1"), ps = demo.indexOf("points:", qs), pts = demo.slice(ps).match(/^points:\s*([\d.]+)/)[1];
      const eol = demo.indexOf("\n", demo.indexOf("answer space:", ps));
      const rep = demo.slice(0, eol + 1) + `\n(${pts} points) ` + demo.slice(eol + 1).replace(/^\n+/, "");
      out.n1 = GLA.read(rep).problems; out.n1clean = GLA.read(demo).problems; out.pts = pts;
      out.n1math = GLA.read(demo.slice(0, eol + 1) + `\nShow that $${pts} points$ lie on the line. ` + demo.slice(eol + 1).replace(/^\n+/, "")).problems;
      // N2: the first question numbered 2, as written in the exam
      let n = 1; const renum = demo.replace(/^## Question (\d+)\s*$/gm, () => `## Question ${++n}`);
      const R2 = GLA.read(renum); out.n2 = { problems: R2.problems, first: R2.questions[0] && R2.questions[0].qn, count: R2.questions.length, demoCount: GLA.read(demo).questions.length };
      out.n2none = GLA.read(demo.replace(/^## Question \d+\s*$/gm, "## Item")).problems;
      out.prompt = PROMPTS.author;
      // N3 and N4: one assistant, then two
      for (const [name, chats] of [["ar99_one", ["Claude"]], ["ar99_two", ["Claude", "Gemini"]]]) {
        const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
        const d = await o.getDirectoryHandle(name, { create: true }), a = await d.getDirectoryHandle("author", { create: true });
        const c = GLC.blank(); c.exam.course = "DEMO 101"; c.exam.title = "Final Exam"; c.exam.term = "Winter 2027"; c.exam.figures = false; c.persona.chat_assistants = chats;
        root = d; CK = GLC.load(JSON.parse(JSON.stringify(c))); CKV = GLS.prefill("print", CK);
        await step0(a); const s0 = document.getElementById("aFigs").textContent;
        const w = await (await a.getFileHandle("author_input.md", { create: true })).createWritable(); await w.write(demo); await w.close();
        const f = await a.getDirectoryHandle("figures", { create: true }), w2 = await (await f.getFileHandle("Q3.png", { create: true })).createWritable();
        await w2.write(await (await fetch("demo/DEMO101_exam/author/figures/Q3.png")).arrayBuffer()); await w2.close();
        await author(a);
        const sec = document.getElementById("aSecond");
        out[name] = { s0, title: document.getElementById("aTitle").textContent, second: sec ? sec.textContent.replace(/\s+/g, " ").trim() : null, button: !!(sec && sec.querySelector("#aCheckCopy")) };
      }
      return out;
    });
    check("N1 a part whose text repeats its own points is sent back, naming the words", r.n1.some(x => x.includes(`the text repeats its points ("(${r.pts} points)")`)), JSON.stringify(r.n1));
    check("N1 the demo, which does not repeat them, is not flagged", !r.n1clean.some(x => /repeats its points/.test(x)), JSON.stringify(r.n1clean));
    check("N1 a number of points inside mathematics is not taken for the points", !r.n1math.some(x => /repeats its points/.test(x)), JSON.stringify(r.n1math));
    check("N1 the prompt tells the chat assistant to take the points and answer space out of the text",
      r.prompt.includes('remove from the question text the words that state them, for example "(2.5 points)" or "(leave at least 1/3 page space)"'));
    check("N2 an author input that starts at Question 2 is read, its numbers kept", !r.n2.problems.some(x => /No questions found/.test(x)) && r.n2.first === "2" && r.n2.count === r.n2.demoCount, JSON.stringify(r.n2));
    check("N2 \"No questions found\" only when there is no question", r.n2none.some(x => /^No questions found/.test(x)), JSON.stringify(r.n2none));
    check("N2 the prompt says to number each question as the exam does", r.prompt.includes("Number each question as the exam numbers it"));
    check("N3 one assistant: step 0 says Open a new chat in Claude", /Open a new chat in Claude/.test(r.ar99_one.s0) && !/ChatGPT, Gemini, Copilot/.test(r.ar99_one.s0), r.ar99_one.s0.slice(0, 300));
    check("N3 two assistants: step 0 names the first", /Open a new chat in Claude/.test(r.ar99_two.s0));
    check("N3 and N4 two assistants: the content check's second opinion names the other one, in the order's words",
      /Check the content/.test(r.ar99_two.title) && (r.ar99_two.second || "").startsWith("Optional, a second opinion: ask a different chat assistant (Gemini) to compare your exam with the author file. It lists only the differences; nothing is rewritten.") && r.ar99_two.button,
      `${r.ar99_two.title} | ${r.ar99_two.second}`);
    check("N3 one assistant: a second, different assistant is recommended",
      /Check the content/.test(r.ar99_one.title) && (r.ar99_one.second || "").startsWith("Optional, a second opinion: ask a different chat assistant to compare your exam with the author file. It lists only the differences; nothing is rewritten. Your check-in lists only Claude; a second, different assistant is recommended."),
      `${r.ar99_one.title} | ${r.ar99_one.second}`);
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const n of names) try { await o.removeEntry(n, { recursive: true }); } catch (e) {} }, CASES); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
