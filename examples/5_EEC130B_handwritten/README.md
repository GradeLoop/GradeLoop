# A handwritten draft (EEC 130B)

**What this example shows:** a problem written and drawn by hand, photographed with a phone: typed wording from handwriting, and a hand-drawn figure printed as drawn.

The folder takes the exam through GradeLoop's first two steps, Author and Print, as an instructor would. Every file in between is here.

## The steps

1. **The exam, as written:** [`original/handwritten_draft_photos.pdf`](original/handwritten_draft_photos.pdf), two phone photos of a handwritten problem with a hand-drawn figure, written by André Knoesen for this example (no typed exam at all).
2. **A first draft, by an LLM chat assistant.** In a new chat, the instructor attached the exam and pasted GradeLoop's prompt, [`PROMPT_author_input.md`](../PROMPT_author_input.md), which Author's step 0 copies for you. The chat assistant here was Claude. Its reply, the first draft of GradeLoop's input file: [`llm_steps/1_first_answer.md`](llm_steps/1_first_answer.md).
3. **Check.** Author, the first step of GradeLoop Print, checked the draft. What needed correcting:
   - Author's check: the draft numbers its only problem "2", and GradeLoop needs the questions to start at "Question 1".
4. **Correction, in the same chat.** The message ends "change nothing else".
   - [`llm_steps/2_correction_message.md`](llm_steps/2_correction_message.md): number the problem "Question 1"; this message is Author's own text, pasted back unchanged. The reply: [`llm_steps/3_corrected_answer.md`](llm_steps/3_corrected_answer.md).
   - What changed between the first draft and the final file, line by line: [`llm_steps/what_changed.diff`](llm_steps/what_changed.diff).
5. **The input file:** [`author_input.md`](author_input.md), the corrected reply. The figures, in `figures/`, are cut from the exam photos exactly as drawn: the instructor drags a box around each one, and nothing is redrawn.
6. **The exam pages,** laid out by Author: [`exam_pages.pdf`](exam_pages.pdf). The instructor reads every page and approves it; no check replaces reading the wording.
7. **One printed booklet:** [`print_sample.pdf`](print_sample.pdf): the front page that Sort and match reads, page 2 with the instructions and the points table, the exam pages with a QR code on each, and a scratch page.
