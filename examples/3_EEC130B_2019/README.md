# Applied Electromagnetics (EEC 130B), 2019 final

**What this example shows:** a scanned PDF with handwritten solutions on it: the chat assistant leaves the solutions out; parts and figures.

The folder takes the exam through GradeLoop's first two steps, Author and Print, as an instructor would. Every file in between is here.

## The steps

1. **The exam, as written:** [`original/Final130B_2019_solution.pdf`](original/Final130B_2019_solution.pdf), a scanned PDF, with the instructor's handwritten solutions on the pages.
2. **A first draft, by an LLM chat assistant.** In a new chat, the instructor attached the exam and pasted GradeLoop's prompt, [`PROMPT_author_input.md`](../PROMPT_author_input.md), which Author's step 0 copies for you. The chat assistant here was Gemini. Its reply, the first draft of GradeLoop's input file: [`llm_steps/1_first_answer.md`](llm_steps/1_first_answer.md).
3. **Check.** Author, the first step of GradeLoop Print, checked the draft, and a second chat assistant (Claude, in a separate chat, with [`PROMPT_check_author_input.md`](../PROMPT_check_author_input.md)) compared it with the exam, question by question. What needed correcting:
   - Author's check: one part, with its text and figures, was 5.3 cm taller than a page.
   - Two instruction lines had been left out.
   - "x-axis" had been written "xaxis".
4. **Correction, in the same chat.** The message ends "change nothing else".
   - [`llm_steps/2_correction_message.md`](llm_steps/2_correction_message.md): a smaller answer box for that part, the two instruction lines, the hyphen. The reply: [`llm_steps/3_corrected_answer.md`](llm_steps/3_corrected_answer.md).
   - What changed between the first draft and the final file, line by line: [`llm_steps/what_changed.diff`](llm_steps/what_changed.diff).
5. **The input file:** [`author_input.md`](author_input.md), the corrected reply. The figures, in `figures/`, are cut from the exam exactly as printed: the instructor drags a box around each one, and nothing is redrawn.
6. **The exam pages,** laid out by Author: [`exam_pages.pdf`](exam_pages.pdf). The instructor reads every page and approves it; no check replaces reading the wording.
7. **One printed booklet:** [`print_sample.pdf`](print_sample.pdf): the front page that Sort and match reads, page 2 with the instructions and the points table, the exam pages with a QR code on each, and a scratch page.
