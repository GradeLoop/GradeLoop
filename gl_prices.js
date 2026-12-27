// GradeLoop: the published prices the AI assistance step's cost line uses (G10, ruling E60). Each entry is a provider's published
// price per million tokens, with the date it was checked and the page it was read from; it is updated each release.
// A model not listed here gets no figure: AI assistance says so and links the provider's price page.
"use strict";
(function (root) {
  const PRICES = {
    anthropic: {
      "claude-fable-5-2": { input_per_mtok: 8, output_per_mtok: 40, checked: "21 December 2026", source: "https://platform.claude.com/docs/en/about-claude/pricing" },
      "claude-opus-5-5": { input_per_mtok: 4, output_per_mtok: 20, checked: "21 December 2026", source: "https://platform.claude.com/docs/en/about-claude/pricing" },
      "claude-opus-4-8": { input_per_mtok: 5, output_per_mtok: 25, checked: "21 December 2026", source: "https://platform.claude.com/docs/en/about-claude/pricing" },
      "claude-sonnet-5-5": { input_per_mtok: 2, output_per_mtok: 10, checked: "21 December 2026", source: "https://platform.claude.com/docs/en/about-claude/pricing" },
    },
    // a "us." model is a US geographic profile: AWS's table "Geo and In-region Cross-region Inference", not "Global", which costs
    // less. The price is the same in us-west-2, us-east-1 and us-east-2 (read on the page, the Anthropic tab).
    bedrock: {
      "us.anthropic.claude-opus-4-8": { input_per_mtok: 5.5, output_per_mtok: 27.5, checked: "26 December 2026", source: "https://aws.amazon.com/bedrock/pricing/" },
    },
  };
  const PRICE_PAGE = { anthropic: "https://platform.claude.com/docs/en/about-claude/pricing", bedrock: "https://aws.amazon.com/bedrock/pricing/" };
  const price = (service, model) => (PRICES[service] && PRICES[service][String(model || "").trim()]) || null;
  const pricePage = service => PRICE_PAGE[service] || "the provider's price page";
  // GLP.price and GLP.pricePage, beside gl_answer_pages.js's GLP functions in the same object (the interface's name)
  const own = { PRICES, PRICE_PAGE, price, pricePage };
  if (typeof module !== "undefined" && module.exports) module.exports = own; else root.GLP = Object.assign(root.GLP || {}, own);
})(typeof window !== "undefined" ? window : globalThis);
