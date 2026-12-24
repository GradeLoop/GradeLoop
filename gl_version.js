// GradeLoop's version, in one place. Every page loads this file and shows the version in its footer (the empty
// <span class="gl-version"> there); the record of use and its bug-report summary read it from here too.
// Why: the version used to be typed by hand into nine page footers, and missed one release (1.0.0 on the 1.1 pages).
// tests/check_version.py fails when a page states a version itself, or when README or CHANGELOG disagree with this file.
// Step: every page. Invariants: none (no student data, no connection).
"use strict";
(function (root) {
  const GL_VERSION = { version: "1.4.1", date: "28 December 2026" };
  root.GL_VERSION = GL_VERSION;
  if (typeof document !== "undefined") {
    const fill = () => document.querySelectorAll(".gl-version").forEach(e => { e.textContent = `${GL_VERSION.version}, ${GL_VERSION.date}`; });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fill); else fill();
  }
  if (typeof module !== "undefined" && module.exports) module.exports = GL_VERSION;
})(typeof window !== "undefined" ? window : globalThis);
