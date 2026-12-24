// GradeLoop: the answer-page rule, in one place.
//
// Sort and match writes each exam's answer pages into grading\bodies\<booklet>.pdf (buildBody, GradeLoop_scan_in.html):
// page 1 is a cover with the booklet number only, then the booklet's pages in order, leaving out every page in
// exam.identity (the front page, and page 2 with the signature). Every page that cuts answers from those files, or puts
// their pages back, uses this rule: AI assistance, Check for names, Grade (the grading screen and assistant grader packages) and
// Return. A box on an identity page has no answer page: bodyPage gives null, and nothing is cut.
//
// Step: 3 Check for names, 4 AI assistance, 5 Grade, 6 Return. Invariants: 1 and 2 (no identity page reaches a cut-out).
// Why one file: the rule was copied into five places, and two copies fell back to the cover page for a box on an
// identity page. tests/check_identity_pages.js fails if a page carries its own copy again.
// Runs in the browser (window.GLP) and in Node (module.exports), unchanged.
"use strict";
(function (root) {
  // The booklet pages held in an answer-page PDF, in order: its page n + 2 is answerPages(exam)[n] (page 1 is the cover).
  function answerPages(exam) {
    const order = [];
    for (let k = 1; k <= exam.pages; k++) if (!exam.identity.includes(k)) order.push(k);
    return order;
  }
  // The answer-page PDF's page that holds a box, or null for a box on an identity page (or a page the exam lacks).
  function bodyPage(b, exam) {
    if (exam.identity.includes(b.page)) return null;
    const at = answerPages(exam).indexOf(b.page);
    return at < 0 ? null : at + 2;
  }
  const GLP = { answerPages, bodyPage };
  if (typeof module !== "undefined" && module.exports) module.exports = GLP; else root.GLP = GLP;
})(typeof window !== "undefined" ? window : globalThis);
