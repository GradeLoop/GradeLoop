// For the tests of the homework route: a stand-in for the chat assistant in the question check, which a homework or a lab
// cannot switch off (E157). replyFor(prompt, firm): a reply in the ruled form, NONE for every item, or FIRM with a reason for
// the items in firm. signOff(page): pastes it, signs off and continues to Publish, as a person would.
"use strict";
function replyFor(prompt, firm = {}) {
  const items = [...prompt.slice(prompt.lastIndexOf("The items:")).matchAll(/^ITEM (\d+)\nFIRST WORDS: (.*)$/gm)];
  return ["BEGIN QUESTION CHECK", ...items.map(([, n, w]) => firm[n] ? `${n} | ${w} | YES | FIRM | ${firm[n]}` : `${n} | ${w} | NO | NONE | asks for no personal information`), "END QUESTION CHECK"].join("\n");
}
async function signOff(p, reply) {
  await p.waitForFunction(() => !document.querySelector("#vQ").classList.contains("hide") && document.querySelector("#qPrompt").textContent.includes("ITEM 1"), null, { timeout: 40000 });
  await p.fill("#qReply", reply || replyFor(await p.textContent("#qPrompt"))); await p.click("#qRead"); await p.waitForSelector("#qSignBlock:not(.hide)"); await p.click("#qSign");
  await p.waitForFunction(() => document.querySelector("#qStatus").className === "ok", null, { timeout: 20000 }); await p.click("#qProof");
}
module.exports = { replyFor, signOff };
