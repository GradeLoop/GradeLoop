// GradeLoop transformers: running a learning-system transformer (transformers/*.py) inside the page.
//
// GradeLoop reads one generic class list (classlist\classlist.csv: student_id, name, section) and writes one generic
// grades file (return\grades.csv: student_id, name, status, one column per question, total). A transformer converts
// between those files and one learning management system (LMS). It is an ordinary Python file that also runs from a
// command line; here it runs in the browser's own Python (Pyodide, shipped in lib\pyodide), so nothing is installed
// and no file leaves the computer. See transformers\TRANSFORMERS.md for the contract.
//
// GLT.panel(el, opts) draws the "from / to your learning system" box:
//   kind        "classlist" or "grades"
//   getPy       optional: async () => a Pyodide already loaded by the page
//   exports     async () => [{ name, text }] the LMS export files already in the assessment folder (classlist), or none
//   files       async () => { "grades.csv": text } files the command reads besides the export
//   pdfNames    async () => [names] the per-student PDFs (for a transformer whose GRADELOOP.grades.pdfs is true)
//   write       async (name, bytes) => void, where the transformer's output files go
//   done        (result) => void, after a run that exited 0
//   key         a name to remember option values under (the exam's code)
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let pyP = null, runN = 0;

  const RUNNER = `
import sys, os, io, runpy, json, contextlib, traceback
def _glt_meta(path):
    g = runpy.run_path(path, run_name="gl_meta")
    return json.dumps(g.get("GRADELOOP") or {})
def _glt_run(path, argv, work):
    old, oldargv, out, code = os.getcwd(), sys.argv, io.StringIO(), 0
    os.chdir(work); sys.argv = argv
    try:
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(out):
            try:
                runpy.run_path(path, run_name="__main__")
            except SystemExit as e:
                if e.code is None: code = 0
                elif isinstance(e.code, int): code = e.code
                else: print(e.code); code = 1
            except Exception:
                traceback.print_exc(); code = 1
    finally:
        os.chdir(old); sys.argv = oldargv
    return json.dumps({"code": code, "out": out.getvalue()})
`;

  async function python(getPy) {
    if (!pyP) pyP = (async () => {
      const py = getPy ? await getPy() : await loadPyodide({ indexURL: new URL("lib/pyodide/", location.href).href });
      py.runPython(RUNNER);
      return py;
    })();
    return pyP;
  }

  async function list() {           // the transformers shipped with GradeLoop
    try { return (await (await fetch("transformers/index.json", { cache: "no-store" })).json()).transformers || []; } catch (e) { return []; }
  }

  async function meta(py, name, text) {
    const dir = "/glt/meta" + (++runN); py.FS.mkdirTree(dir); py.FS.writeFile(dir + "/" + name, text);
    return JSON.parse(py.globals.get("_glt_meta")(dir + "/" + name));
  }

  // runs one command; inputs { name: string | Uint8Array }, dirs { dirname: [file names, written empty] }
  async function run(py, name, text, args, inputs, dirs) {
    const work = "/glt/run" + (++runN); py.FS.mkdirTree(work);
    py.FS.writeFile(work + "/" + name, text);
    for (const [n, v] of Object.entries(inputs || {})) py.FS.writeFile(work + "/" + n, v);
    for (const [d, names] of Object.entries(dirs || {})) { py.FS.mkdirTree(work + "/" + d); for (const n of names) py.FS.writeFile(work + "/" + d + "/" + n, ""); }
    const before = new Set(py.FS.readdir(work));
    const r = JSON.parse(py.globals.get("_glt_run")(work + "/" + name, py.toPy([name, ...args]), work));
    r.outputs = {};
    for (const n of py.FS.readdir(work)) if (!before.has(n) && py.FS.isFile(py.FS.stat(work + "/" + n).mode)) r.outputs[n] = py.FS.readFile(work + "/" + n);
    return r;
  }

  const remember = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("glt:" + k) || "{}"); localStorage.setItem("glt:" + k, JSON.stringify(v)); } catch (e) { return {}; } };

  // what a transformer asks for, in its own words; for homework or a lab (work), "the assignment" (coordinator, 25 December 2026, 00:30)
  const wants = (C, work) => { const t = C.input || "the export from your learning system"; return work ? t.replace("the exam's assignment", "the assignment") : t; };
  const MINE = `<button type="button" class="glt-mine quiet">Use my own transformer (.py)…</button>`;
  function panel(el, o) {
    const id = "glt" + Math.random().toString(36).slice(2, 7), $ = s => el.querySelector(s);
    let chosen = null, mine = null, exportFile = null, M = null, was = false;      // was: the file is there from before
    el.innerHTML = `<div class="glt">
      <p class="glt-row"><label>Your learning system: <select class="glt-sel" data-req="transformer"><option value="">loading…</option></select></label>
${o.kind === "grades" ? "" : MINE}</p>
      <p class="glt-in"></p>
      <div class="glt-opts"></div>
      <p><button type="button" class="glt-go" data-req="lmsGo">${o.kind === "classlist" ? "Make the class list" : "Make the file for your learning system"}</button></p>
      <pre class="glt-out hide"></pre>
      <div class="glt-next"></div>
${o.kind === "grades" ? `      <details class="glt-other"><summary>Another learning system or your own transformer</summary><p>${MINE}</p></details>\n` : ""}    </div>`;
    const sel = $(".glt-sel");
    (async () => {
      const L = await list();
      sel.innerHTML = L.length ? L.map(t => `<option value="${esc(t.file)}">${esc(t.lms)}</option>`).join("") : `<option value="">none shipped: use your own</option>`; if ($(".glt-other") && (!L.length || o.prefer === "")) $(".glt-other").open = true;
      const last = remember(o.key || "any").tr; if (last && L.some(t => t.file === last)) sel.value = last;
      // the check-in's learning system (phase 2b): it starts there, marked; another learning system has no transformer shipped
      if (o.prefer && L.some(t => t.file === o.prefer)) { sel.value = o.prefer; if (window.GLW && GLW.fromCheckin) GLW.fromCheckin(sel); }
      else if (o.prefer === "" && window.GLW && GLW.fromCheckin) GLW.fromCheckin(sel, "Your check-in: another learning system. Import return\\grades.csv as it is, or use your own transformer.");
      await pick();
    })();
    sel.onchange = () => { mine = null; pick(); };
    $(".glt-mine").onclick = async () => {
      const [h] = await GLW.pick("file", { id: "gradeloop-transformer", types: [{ description: "transformer", accept: { "text/x-python": [".py"] } }] }) || []; if (!h) return;
      mine = { file: h.name, text: await (await h.getFile()).text() }; pick();
    };

    // red until done, then green; grey says what comes first (work order of 16 December 2026, 22:00): GLW.need, gl_style.css
    const goState = (st, why) => { if (window.GLW && GLW.need) GLW.need($(".glt-go"), st, why); else $(".glt-go").disabled = st === "grey"; };
    async function pick() {
      goState("grey", "Wait: the transformer is starting."); $(".glt-out").classList.add("hide"); $(".glt-next").innerHTML = "";
      try {
        chosen = mine || (sel.value ? { file: sel.value, text: await (await fetch("transformers/" + sel.value, { cache: "no-store" })).text() } : null);
        if (!chosen) { $(".glt-in").textContent = "Choose a transformer."; goState("grey", "First choose your learning system above."); return; }
        $(".glt-in").innerHTML = '<span class="muted">Starting Python in this page (a few seconds the first time)…</span>';
        const py = await python(o.getPy);
        M = await meta(py, chosen.file, chosen.text);
        const C = M[o.kind];
        if (!C) { $(".glt-in").innerHTML = `<span class="err">${esc(chosen.file)} has no ${o.kind} command in its GRADELOOP settings.</span>`; return; }
        await inputBox(C); was = !!(o.made && await o.made());
        const saved = remember(o.key || "any");
        $(".glt-opts").innerHTML = (C.options || []).map((op, k) => `<p class="glt-opt"><label>${esc(op.label)}${op.required ? "" : " (optional)"}<br>
          <input type="text" data-k="${k}" value="${esc((saved.opts || {})[chosen.file + op.flag] || "")}" style="width:100%;font:inherit;padding:6px"></label></p>`).join("");
        $(".glt-opts").oninput = ready;
        ready();
      } catch (e) { $(".glt-in").innerHTML = `<span class="err">${esc(e.message || e)}</span>`; }
    }

    async function inputBox(C) {
      const ex = o.exports ? await o.exports() : [];
      exportFile = ex.length === 1 ? ex[0] : null;
      const want = esc(wants(C, o.work)), give = `<br><span class="muted">${o.kind === "grades" && /canvas/i.test(M.lms || "") ? "The gradebook export you download from Canvas, so the grades file matches your class." : `It takes ${want}.`}</span>`;
      if (ex.length > 1) {
        $(".glt-in").innerHTML = `From: <select class="glt-ex" aria-label="From">${ex.map((f, k) => `<option value="${k}">${esc(f.name)}</option>`).join("")}</select>${give}`;
        exportFile = ex[0]; $(".glt-ex").onchange = e => { exportFile = ex[+e.target.value]; };
      } else if (exportFile) {
        $(".glt-in").innerHTML = `From: <code>${esc(exportFile.name)}</code>${give}`;
      } else {
        $(".glt-in").innerHTML = `<button type="button" class="glt-pick">Choose the export…</button> <span class="glt-picked"></span>${give}`;
        $(".glt-pick").onclick = async () => {
          const [h] = await GLW.pick("file", { id: "gradeloop-lms-export", types: [{ description: "export", accept: { "text/csv": [".csv"] } }] }) || []; if (!h) return;
          exportFile = { name: h.name, text: await (await h.getFile()).text() }; $(".glt-picked").textContent = h.name; $(".glt-pick").classList.add("quiet"); ready();
        };
      }
    }

    function ready() {
      const C = M && M[o.kind]; if (!C) return;
      if (!exportFile && was) return goState("isdone");      // made before this page was opened again (30 December 2026)
      const ok = !!exportFile && (C.options || []).every((op, k) => !op.required || el.querySelector(`[data-k="${k}"]`).value.trim());
      goState(ok ? "need" : "grey", !exportFile ? "First choose the export from your learning system." : "First fill in the boxes above that are not marked optional.");
    }

    $(".glt-go").onclick = async () => {
      if (!exportFile) { was = false; return ready(); }      // to make it again, the export is chosen again: the line says so
      const C = M[o.kind], go = $(".glt-go"), out = $(".glt-out");
      goState("grey", "Running the transformer: wait a moment."); out.classList.remove("hide", "bad"); out.textContent = "Running " + chosen.file + "…"; $(".glt-next").innerHTML = "";
      try {
        const py = await python(o.getPy), exName = "lms_export_" + exportFile.name.replace(/[^A-Za-z0-9._-]+/g, "_");
        const inputs = { [exName]: exportFile.text, ...(o.files ? await o.files() : {}) }, dirs = {};
        let args;
        if (o.kind === "classlist") args = ["classlist", exName, "-o", "classlist.csv"];
        else {
          args = ["grades", "grades.csv", exName];
          const vals = {}, saved = remember(o.key || "any"); saved.opts = saved.opts || {};
          (C.options || []).forEach((op, k) => { const v = el.querySelector(`[data-k="${k}"]`).value.trim(); if (v) { args.push(op.flag, v); vals[op.flag] = v; } saved.opts[chosen.file + op.flag] = v; });
          remember(o.key || "any", saved);
          if (C.pdfs && o.pdfNames) { dirs.pdfs = await o.pdfNames(); args.push("--pdf-dir", "pdfs"); }
        }
        const r = await run(py, chosen.file, chosen.text, args, inputs, dirs);
        const s = remember(o.key || "any"); if (!mine) { s.tr = chosen.file; remember(o.key || "any", s); }
        const names = Object.keys(r.outputs);
        if (o.kind === "classlist" && r.code === 0 && !names.includes("classlist.csv")) { r.code = 1; r.out += "\nThe transformer wrote no classlist.csv."; }
        if (r.code === 0 || o.kind === "grades") for (const n of names) await o.write(n, r.outputs[n]);
        out.textContent = (r.out.trim() || "(no messages)") + (names.length ? `\n\nWritten${o.where ? " in " + await o.where() : ""}: ` + names.join(", ") : "\n\nNothing written.");
        out.classList.toggle("bad", r.code !== 0);
        if (o.kind === "grades" && r.code === 0 && (C.next || []).length) $(".glt-next").innerHTML = `<div class="glt-howto"><b>Then, in ${esc(M.lms || "your learning system")}:</b><ol style="margin:4px 0 0">${C.next.map(s => `<li>${esc(s)}</li>`).join("")}</ol></div>`;
        if (r.code === 0 && o.done) o.done(r);
      } catch (e) { out.textContent = "Could not run the transformer: " + (e.message || e); out.classList.add("bad"); }
      ready(); if (!out.classList.contains("bad")) goState("isdone");
    };
  }

  const css = document.createElement("style");
  css.textContent = `.glt { border:1px solid var(--line, #ddd); border-radius:8px; padding:4px 14px; margin:10px 0; }
    .wait > .glt .glt-pick:not(.isdone) { background:transparent; color:var(--accent); border:1px solid var(--accent); }
    .glt .glt-out { background:var(--card, #f5f6f8); padding:10px; border-radius:6px; white-space:pre-wrap; font-size:13px; }
    .glt .glt-out.bad { border-left:4px solid var(--bad, #C10230); } .glt select { font:inherit; padding:4px; }
    .glt button.quiet { background:transparent; color:var(--accent, #022851); padding:6px 12px; }
    .glt .glt-howto { border-left:4px solid var(--accent, #022851); background:var(--card, #f5f6f8); border-radius:6px; padding:8px 12px; margin:8px 0; }`;
  document.head.appendChild(css);
  window.GLT = { panel, wants, list, run, meta, python };
})();
