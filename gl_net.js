// Whether anything is leaving this computer, said at the top right of every page (ruling E186, 29 December 2026): "Working on this
// computer: nothing sent" (green), or, from the moment a request to the AI provider starts until its reply or its error is in, "Sending
// to" and the provider's name (amber). The words stand in each page's own header, so they are there before this file runs.
//
//   GLNET.sendingTo(provider, job)   runs job, a request to that provider, with the label amber in every open GradeLoop page
//
// Every open page says the same: while one page sends, all are amber, and all are green again only when no page is sending. The page that
// sends holds a browser lock (Web Locks) named for the provider, and tells the others; each of them waits for that lock. The browser
// gives a lock back when its page is closed or stops, so no page can stay amber for one that is gone, and a page opened in the
// middle of a run finds the lock. Nothing is kept: no storage, and nothing about any student is in the lock's name or the message.
// It only shows. It changes nothing that is sent. Step: every page; the requests themselves are made on AI assistance only.
"use strict";
(function (root) {
  if (typeof document === "undefined") return;
  const NAME = { bedrock: "Amazon Bedrock", anthropic: "the Anthropic API" }, PRE = "gl-net|", TAB = Math.random().toString(36).slice(2, 10);
  const locks = typeof navigator !== "undefined" && navigator.locks, tell = typeof BroadcastChannel === "function" ? new BroadcastChannel("gl-net") : null, others = new Map();      // others: lock name -> provider
  let mine = 0, to = "", end = null, runs = 0;
  function say() {
    const el = document.getElementById("glNet"); if (!el) return;
    const now = mine ? to : [...others.values()].at(-1) || "", text = now ? "Sending to " + now : "Working on this computer: nothing sent";
    if (el.textContent !== text) el.textContent = text; el.classList.toggle("sending", !!now);
  }
  function watch(name) {      // another page is sending: amber until its lock is free
    if (typeof name !== "string" || !name.startsWith(PRE) || name.split("|")[2] === TAB || others.has(name)) return;
    others.set(name, name.split("|")[1]); say(); const over = () => { others.delete(name); say(); };
    locks.request(name, { mode: "shared" }, () => {}).then(over, over);
  }
  if (locks && tell) { tell.onmessage = e => watch(e.data); locks.query().then(q => (q.held || []).forEach(l => watch(l.name)), () => {}); }
  async function sendingTo(provider, job) {
    to = NAME[provider] || "your AI provider";
    if (!mine++ && locks && tell) { const name = [PRE.slice(0, -1), to, TAB, ++runs].join("|"), held = new Promise(r => { end = r; }); locks.request(name, () => { tell.postMessage(name); return held; }).catch(() => {}); }
    say();
    try { return await job(); } finally { if (!--mine) { if (end) end(); end = null; say(); } }
  }
  root.GLNET = { sendingTo };
})(typeof window !== "undefined" ? window : globalThis);
