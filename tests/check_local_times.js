// A time GradeLoop keeps in UTC ("...Z") is shown in the time of the person's computer (order of 27 December 2026, 16:42). humanDate
// (gl_record_of_use.js) printed its hours as they stood, so a check made at 4:20 PM in California read "12:20 AM" the next day.
//   node tests/check_local_times.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// Invented times and names; no assessment folder. Serves this folder on http://127.0.0.1:8841, GET only. Ends with PASS or FAIL.
"use strict";
process.env.TZ = "America/Los_Angeles";      // the time zone the test speaks of, whatever the machine's own
const http = require("http"), fs = require("fs"), path = require("path"), { chromium } = require("playwright"), GLR = require("../gl_record_of_use.js"), GLC = require("../gl_checkin.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8841, B = `http://127.0.0.1:${PORT}/`, T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css" };
const Z = "2026-12-28T00:20:00Z", SAYS = "Sunday 27 December 2026, 4:20 PM", read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0, ok = 0; const check = (name, good, why = "") => { n++; if (good) ok++; console.log(`${good ? "PASS" : "FAIL"}  ${name}${good ? "" : `  (${why})`}`); };
const srv = http.createServer((q, r) => { const f = path.normalize(path.join(ROOT, decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": T[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
(async () => {
  const h = GLR.humanDate;
  check("L1 a time kept in UTC is shown in local time, with its own day", h(Z) === SAYS && h("2026-12-28T00:20:00.123Z") === SAYS, h(Z));
  check("L2 summer time is counted: 2026-07-01T06:30:00Z is Tuesday 30 June, 11:30 PM", h("2026-07-01T06:30:00Z") === "Tuesday 30 June 2026, 11:30 PM", h("2026-07-01T06:30:00Z"));
  check("L3 a time kept with its own offset is shown as it was written, so a signed agreement still reads, and still matches, as it was signed", h("2026-12-15T19:02:31-08:00") === "Tuesday 15 December 2026, 7:02 PM" && h("2026-12-15T19:02:31+01:00") === "Tuesday 15 December 2026, 7:02 PM");
  check("L4 what is no time is returned as it is", h("") === "" && h(null) === "" && h("not a time") === "not a time" && h("2026-13-45T00:00:00Z") !== "Invalid Date");
  const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.course = "ZZ 999"; c.exam.title = "Quiz"; check("L5 the agreement's own words", GLC.agreementHTML(c, { signed_by: "A. Tester99", signed_at: Z }).includes(`Signed by <b>A. Tester99</b>, ${SAYS}.`));
  // every place that writes such a time for a person goes through humanDate
  const src = ["GradeLoop_checkin.html", "GradeLoop_print.html", "gl_checkin.js", "gl_record_of_use.js"].map(read).join("\n"), want = ["humanDate(C.agreement.signed_at)}: sign again", "humanDate(C.agreement.signed_at)}.`", "humanDate(signed_at)", "humanDate(PF.bringIn.checked_at)", "humanDate(last.published_at)", "humanDate(bedrockChecklist.at)", "humanDate(w.chosen_at)", "humanDate(f.checkin.checkin_saved_at)", "humanDate(f.checkin.agreement_signed_at)"];
  check(`L6 the ${want.length} places that show such a time use the one function`, want.every(w => src.includes(w)), want.filter(w => !src.includes(w)).join(" | "));
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r)); const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME } : {});
  try {
    const p = await (await b.newContext({ timezoneId: "America/Los_Angeles" })).newPage(); await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(800); const a = await p.evaluate(z => GLR.humanDate(z), Z);
    await p.goto(B + "GradeLoop_checkin.html"); await p.waitForTimeout(800); const d = await p.evaluate(z => GLC.humanDate(z), Z);
    check("L7 in the browser, on Typeset and on the check-in", a === SAYS && d === SAYS, `${a} | ${d}`);
    const q = await (await b.newContext({ timezoneId: "Asia/Tokyo" })).newPage(); await q.goto(B + "GradeLoop_print.html?noauto=1"); await q.waitForTimeout(800); const e = await q.evaluate(z => GLR.humanDate(z), Z);
    check("L8 the same time on a computer in Tokyo: Monday 28 December, 9:20 AM", e === "Monday 28 December 2026, 9:20 AM", e);
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 600)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
