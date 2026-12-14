# Elementary Programming (ENG 6)

**What this example shows:** 35 multiple-choice questions, with MATLAB code in questions and choices, and pictures as choices.

The folder takes the exam through GradeLoop's first two steps, Author and Print, as an instructor would. Every file in between is here.

## The steps

1. **The exam, as written:** [`original/Final 2020WinterVersionC.docx`](original/Final%202020WinterVersionC.docx), a Word file.
2. **A first draft, by an LLM chat assistant.** In a new chat, the instructor attached the exam and pasted GradeLoop's prompt, [`PROMPT_author_input.md`](../PROMPT_author_input.md), which Author's step 0 copies for you. The chat assistant here was Gemini. Its reply, the first draft of GradeLoop's input file: [`llm_steps/1_first_answer.md`](llm_steps/1_first_answer.md).
3. **Check.** Author, the first step of GradeLoop Print, checked the draft, and a second chat assistant (Claude, in a separate chat, with [`PROMPT_check_author_input.md`](../PROMPT_check_author_input.md)) compared it with the exam, question by question. What needed correcting:
   - The figure in Question 14 (a plot of data) was missing.
   - The test-code line ("Test Code: C") had been left out.
   - The exam states no points, so every question gets 1 point, as the prompt now asks.
   - The bubble-sheet instructions do not apply to a booklet; the instructor asked for them to be removed.
4. **Corrections, 3 rounds, in the same chat.** Each message ends "change nothing else".
   - Round 1, [`llm_steps/2_correction_message.md`](llm_steps/2_correction_message.md): the missing figure and the test-code line. The reply: [`llm_steps/3_corrected_answer.md`](llm_steps/3_corrected_answer.md).
   - Round 2, [`llm_steps/4_correction_message.md`](llm_steps/4_correction_message.md): 1 point per question; remove the bubble-sheet lines. The reply: [`llm_steps/5_corrected_answer.md`](llm_steps/5_corrected_answer.md).
   - Round 3, [`llm_steps/6_correction_message.md`](llm_steps/6_correction_message.md): put back one instruction line that the second message had removed by mistake. The reply: [`llm_steps/7_corrected_answer.md`](llm_steps/7_corrected_answer.md).
   - What changed between the first draft and the final file, line by line: [`llm_steps/what_changed.diff`](llm_steps/what_changed.diff).
5. **The input file:** [`author_input.md`](author_input.md), the corrected reply. The figures, in `figures/`, are cut from the exam exactly as printed: the instructor drags a box around each one, and nothing is redrawn.
6. **The exam pages,** laid out by Author: [`exam_pages.pdf`](exam_pages.pdf). The instructor reads every page and approves it; no check replaces reading the wording.
7. **One printed booklet:** [`print_sample.pdf`](print_sample.pdf): the front page that Sort and match reads, page 2 with the instructions and the points table, the exam pages with a QR code on each, and a scratch page.
