// tests/run_all.js shows its progress and never waits for ever (31 December 2026): run on a small folder of invented tests, one of which hangs on purpose.
//   node tests/check_run_all.js      no browser, about 15 seconds
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
// running: a process that has ended and was not yet collected by the system (state Z) is not
const running = pid => { try { process.kill(pid, 0); } catch (e) { return false; } return process.platform === "win32" || !/^\s*(Z|$)/.test(spawnSync("ps", ["-o", "stat=", "-p", String(pid)], { encoding: "utf8" }).stdout); };
let n = 0, bad = 0; const check = (what, ok, more = "") => { n++; if (!ok) bad++; console.log(`${ok ? "PASS" : "FAIL"}  ${what}${ok ? "" : "\n      " + String(more).slice(0, 1500)}`); };
const D = fs.mkdtempSync(path.join(os.tmpdir(), "gl_run_all_")); fs.mkdirSync(path.join(D, "tests")); const put = (f, t) => fs.writeFileSync(path.join(D, "tests", f), t);
const run = (...a) => { const t = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, "run_all.js"), "--tree", D, ...a], { encoding: "utf8", timeout: 60000, env: { ...process.env, TMPDIR: D, TEMP: D, TMP: D } }); return { code: r.status, out: r.stdout + r.stderr, s: (Date.now() - t) / 1000 }; };
try {
  put("check_good.js", 'console.log("PASS  G1");'); put("check_good2.js", 'setTimeout(() => console.log("PASS  G2"), 1100);'); put("check_bad.js", 'console.log("FAIL  B1 on purpose"); process.exit(1);');
  // the hang keeps a child of its own, as a browser is; what it waits on is written as Playwright writes it
  put("check_hang.js", 'console.log("PASS  H1 the page opened"); console.error("2026 pw:api waiting for locator(\'#never\')"); const c = require("child_process").spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "ignore" }); require("fs").writeFileSync("child.pid", String(c.pid)); setInterval(() => {}, 1000);');
  put("normal_times.json", JSON.stringify({ check_good: 1, check_good2: 1, check_bad: 1, check_hang: 1 }));
  const ok = run("check_good", "check_good2");
  check("R1 a run that passes ends 0; every file has a START line with its limit and an END line with its seconds", ok.code === 0 && ["check_good", "check_good2"].every(k => new RegExp(`START \\d/2 ${k} \\(normal 1 s, limit 60 s\\)`).test(ok.out) && new RegExp(`END   \\d/2 ${k} pass, \\d+ s`).test(ok.out)) && /PASS \(2 of 2 files\)/.test(ok.out), ok.out);
  const f = run("check_bad", "check_good"); check("R2 a file that fails makes the run fail, and its FAIL line is shown", f.code === 1 && /check_bad FAIL \(exit 1\)/.test(f.out) && /FAIL  B1 on purpose/.test(f.out) && /FAIL: 1 of 2 files: check_bad/.test(f.out), f.out);
  const h = run("--limit", "3", "check_hang", "check_good");
  check("R3 a test that hangs is stopped at its limit; the run fails and names it", h.code === 1 && h.s < 12 && /check_hang STOPPED at its limit of 3 s/.test(h.out) && /FAIL: 1 of 2 files: check_hang/.test(h.out), h.s + "\n" + h.out);
  check("R4 it says the last line the test wrote and what it was waiting on", /last line it wrote: PASS  H1 the page opened/.test(h.out) && /waiting on: waiting for locator\('#never'\)/.test(h.out), h.out);
  let alive = true; const pid = +fs.readFileSync(path.join(D, "child.pid"), "utf8"); for (let k = 0; k < 40 && alive; k++) { alive = running(pid); if (alive) spawnSync(process.execPath, ["-e", "setTimeout(() => {}, 100)"]); }
  check("R5 what the hanging test had started is stopped with it", !alive, "still running: " + pid);
  const up = run("--limit", "9999", "check_good"); check("R6 --limit cannot raise a limit", /limit 60 s/.test(up.out), up.out);
  // the whole run's limit is never below a file's own (CERTIFIER, 31 December 2026, 08:31): one file by name, normal 100 s, has 200 s of its own
  fs.writeFileSync(path.join(D, "tests", "normal_times.json"), JSON.stringify({ check_good: 100, check_hang: 1 })); const g = run("check_good"), h1 = run("--limit", "3", "check_hang"), w = +(/limit (\d+) s for the whole run/.exec(g.out) || [])[1], own = +(/limit (\d+) s\)/.exec(g.out) || [])[1];
  check("R10 one file run by name: the whole run's limit is above the file's own, so a hang stops at the file's own limit", own === 200 && w > own && /check_hang STOPPED at its limit of 3 s/.test(h1.out) && !/whole run is over/.test(h1.out), `${own} ${w}\n${h1.out}`);
  if (process.platform !== "win32") {      // stopped by the person (Ctrl+C) in the middle: nothing goes on running, and nothing is left. On Windows Ctrl+C reaches every process of the window
    fs.rmSync(path.join(D, "child.pid")); const sh = `"${process.execPath}" "${path.join(__dirname, "run_all.js")}" --tree "${D}" check_hang & P=$!; while [ ! -s "${D}/child.pid" ]; do sleep 0.1; done; kill -INT $P; wait $P; echo "code $?"`, i = spawnSync("bash", ["-c", "set -m; " + sh], { encoding: "utf8", timeout: 20000, env: { ...process.env, TMPDIR: D } }), p = +fs.readFileSync(path.join(D, "child.pid"), "utf8"); spawnSync("sleep", ["1"]);
    const on = running(p); if (on) process.kill(p); check("R11 a run stopped by the person stops its tests too, and says so", !on && /code 130/.test(i.stdout) && /Stopped by you/.test(i.stdout) && !/STOPPED at its limit/.test(i.stdout), `${on} ${i.stdout}${i.stderr}`);
  }
  check("R7 a name that is no test is refused", run("check_nothing").code === 2);
  check("R8 nothing is left in the temporary folder", !fs.readdirSync(D).some(x => x.startsWith("gradeloop_tests_")), fs.readdirSync(D).join(", "));
  const T = JSON.parse(fs.readFileSync(path.join(__dirname, "normal_times.json"), "utf8")), have = fs.readdirSync(__dirname).filter(x => /^check_.*\.(js|py)$/.test(x) || x === "intake_fixture.js").map(x => x.endsWith(".py") ? x : x.slice(0, -3)).concat("check_privacy.py");
  check("R9 normal_times.json lists every test file, and no other", have.every(k => T[k] > 0) && Object.keys(T).every(k => have.includes(k)), [have.filter(k => !T[k]), Object.keys(T).filter(k => !have.includes(k))].join(" | "));
} finally { fs.rmSync(D, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
console.log(`\n${bad ? "FAIL" : "PASS"} (${n - bad} of ${n} checks)`); process.exit(bad ? 1 : 0);
