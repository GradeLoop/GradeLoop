// Every test in one go, with its progress (31 December 2026). From a copy of the GradeLoop folder, with Playwright installed (VERIFYING.md, check H):
//   node tests/run_all.js                    every test file, two at a time
//   node tests/run_all.js check_tabs ...     only the files named
// A line as each file starts and as it ends, with the seconds it took. Each file has its own time limit: twice its normal time (tests/normal_times.json),
// at least 60 seconds; 300 for a file not listed there yet. Over it, the file is stopped and the run fails, naming the file and what it was waiting on.
// The whole run has a limit too, twice its normal time and never below that of a file in it. A limit is never raised to let a slow test pass: a slow test is a finding.
// --limit <seconds> lowers the limits, to test this file (tests/check_run_all.js); it cannot raise one. --tree <folder> runs the tests of another folder.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), { spawn, spawnSync } = require("child_process");
const args = process.argv.slice(2), opt = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; };
const LOWER = +opt("--limit") || Infinity, ROOT = path.resolve(opt("--tree") || path.join(__dirname, "..")), WIN = process.platform === "win32", WORKERS = 2;
const NORMAL = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "normal_times.json"), "utf8")); } catch (e) { return {}; } })();
const key = f => f.endsWith(".py") ? path.basename(f) : path.basename(f, ".js"), limit = k => Math.min(LOWER, NORMAL[k] ? Math.max(60, 2 * NORMAL[k]) : 300);
const all = [...fs.readdirSync(path.join(ROOT, "tests")).filter(f => /^check_.*\.(js|py)$/.test(f) || f === "intake_fixture.js").sort().map(f => "tests/" + f), "tools/check_privacy.py"].filter(f => fs.existsSync(path.join(ROOT, f)));
const unknown = args.filter(a => !all.some(f => key(f) === a)); if (unknown.length) { console.error("No such test: " + unknown.join(", ")); process.exit(2); }
const files = all.filter(f => !args.length || args.includes(key(f))), last = files.filter(f => key(f) === "check_accessibility"), pair = files.filter(f => !last.includes(f));      // the longest one runs by itself, at the end
const NORMAL_ALL = files.reduce((s, f) => s + (NORMAL[key(f)] || 60) / (last.includes(f) ? 1 : WORKERS), 0), WHOLE = Math.max(Math.min(LOWER * files.length, Math.max(120, 2 * NORMAL_ALL)), ...files.map(f => limit(key(f)) + 10));      // never below a file's own limit: a stuck file is stopped, and named, by its own
const out = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_tests_")), T0 = Date.now(), failed = [], live = new Map();
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.round(s) % 60).padStart(2, "0")}`, say = t => console.log(`${mmss(Math.floor((Date.now() - T0) / 1000))}  ${t}`);
const lines = p => { try { return fs.readFileSync(p, "utf8").replace(/\x1b\[[0-9;]*m/g, "").split(/\r?\n/).filter(x => x.trim()); } catch (e) { return []; } };
// the test's own process with everything it started: the browser is a child of it
function stop(c) {
  if (WIN) return void spawnSync("taskkill", ["/pid", String(c.pid), "/T", "/F"], { stdio: "ignore" });
  const send = s => { try { process.kill(-c.pid, s); } catch (e) {} }; send("SIGTERM"); setTimeout(() => send("SIGKILL"), 5000).unref();      // SIGTERM first: Playwright then closes its browser
}
let n = 0, whole = false, you = false;
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { you = true; say("Stopped by you. Still running: " + [...live.keys()].join(", ")); for (const s of live.values()) s(); setTimeout(() => { fs.rmSync(out, { recursive: true, force: true }); process.exit(130); }, 500); });
const one = f => new Promise(done => {
  const k = key(f), no = `${++n}/${files.length}`, t = Date.now(), lim = limit(k), py = f.endsWith(".py"), txt = path.join(out, k + ".txt"), err = path.join(out, k + ".err");
  say(`START ${no} ${k} (normal ${NORMAL[k] ? NORMAL[k] + " s" : "not known"}, limit ${lim} s)`);
  const o = fs.openSync(txt, "w"), e = fs.openSync(err, "w"), env = { ...process.env, ...(py ? { PYTHONUNBUFFERED: "1", PYTHONIOENCODING: "utf-8" } : { DEBUG: "pw:api" }) };      // pw:api: each browser step is written as it starts, so the last one is what a stuck test waits on
  const c = spawn(py ? (WIN ? "python" : "python3") : process.execPath, [f], { cwd: ROOT, detached: !WIN, stdio: ["ignore", o, e], env });
  let stood = null, ended = false; live.set(k, () => { stood = [lines(txt).pop(), lines(err).filter(x => x.includes("pw:api")).pop()]; stop(c); });
  const timer = setTimeout(() => live.get(k)(), lim * 1000);
  const end = (code, why) => { if (ended) return; ended = true; clearTimeout(timer); live.delete(k); fs.closeSync(o); fs.closeSync(e);
    const s = Math.round((Date.now() - t) / 1000), ok = !stood && code === 0; if (!ok) failed.push(k);
    say(`END   ${no} ${k} ${ok ? "pass" : stood ? you ? "stopped by you" : whole ? "STOPPED: the whole run is over its limit" : `STOPPED at its limit of ${lim} s` : `FAIL (${why || "exit " + code})`}, ${s} s`);
    if (stood) { say(`      last line it wrote: ${stood[0] || "none"}`); say(`      waiting on: ${stood[1] ? stood[1].replace(/^.*?pw:api\s*/, "") : "not a browser step"}`); }
    else if (!ok) for (const x of [...lines(txt).filter(x => /FAIL/.test(x)), ...lines(err).filter(x => !x.includes("pw:api")).slice(-8)].slice(0, 20)) console.log("         " + x.slice(0, 400));
    else if (NORMAL[k] && s > 30 && s > 1.5 * NORMAL[k]) say(`      SLOW: normal ${NORMAL[k]} s. A slow test is a finding`);
    done(); };
  c.on("error", x => end(1, x.message)); c.on("close", code => end(code));
});
(async () => {
  say(`${files.length} test files, ${WORKERS} at a time; normal time about ${Math.max(1, Math.round(NORMAL_ALL / 60))} min, limit ${Math.ceil(WHOLE)} s for the whole run`);
  const over = setTimeout(() => { whole = true; say(`The whole run is over its limit of ${Math.ceil(WHOLE / 60)} min. Still running: ${[...live.keys()].join(", ")}`); for (const s of live.values()) s(); }, WHOLE * 1000);
  const q = [...pair], worker = async () => { while (q.length && !whole) await one(q.shift()); };
  await Promise.all(Array.from({ length: WORKERS }, worker)); for (const f of last) if (!whole) await one(f);
  clearTimeout(over); fs.rmSync(out, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  say(failed.length || whole ? `FAIL: ${failed.length} of ${files.length} files: ${failed.join(", ")}${n < files.length ? `; ${files.length - n} not run` : ""}` : `PASS (${files.length} of ${files.length} files)`);
  process.exitCode = failed.length || whole ? 1 : 0;
})();
