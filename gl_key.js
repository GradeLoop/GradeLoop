// GradeLoop: the API key, kept in memory while GradeLoop is open (order 1050, G17; the shared worker, order 1120).
// This runs as a shared worker: one small script in the browser's memory that GradeLoop's pages share. It holds the key and
// nothing else. It writes nothing (no file, no browser storage), opens no address and loads nothing. Session storage would
// not do: the browser writes it to disk.
//
// Each GradeLoop page holds the lock "gl-page" while it is open (GLW.sessionKey, gl_workspace.js). GRACE after the last one
// closes, the key is forgotten: time enough to go from one page to the next.
"use strict";
const GRACE = 15000, ports = [];
let keys = Object.create(null), watching = false;
const forget = () => { keys = Object.create(null); };
async function watch() {
  if (watching) return; watching = true;
  try {
    while (Object.keys(keys).length) {
      await navigator.locks.request("gl-page", () => {});          // granted only when no page holds it
      await new Promise(r => setTimeout(r, GRACE));
      const { held } = await navigator.locks.query(); if (!held.some(l => l.name === "gl-page")) forget();
    }
  } catch (e) { forget(); }                                          // cannot tell whether GradeLoop is open: keep nothing
  watching = false;
}
self.onconnect = e => {
  const port = e.ports[0]; ports.push(port);
  port.onmessage = ({ data: m }) => {
    if (m.do === "set") { if (m.key) { keys[m.prov] = String(m.key); watch(); } else delete keys[m.prov]; }
    if (m.do === "forget") { forget(); for (const p of ports) p.postMessage({ forgotten: true }); }      // every open page empties its box
    port.postMessage({ n: m.n, key: m.do === "get" ? keys[m.prov] || "" : "" });
  };
};
