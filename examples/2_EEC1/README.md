# Introductory ECE (EEC 1)

**What this example shows:** multiple choice with circles to fill in, 38 written parts, and a four-page fact sheet printed as reference sheets.

The folder takes the exam through GradeLoop's first two steps, Author and Print, as an instructor would. Every file in between is here.

## The steps

1. **The exam, as written:** [`original/Exam #1.docx`](original/Exam%20%231.docx) and [`original/FactSheet.pdf`](original/FactSheet.pdf), a Word file, with the course's fact sheet as a separate PDF.
2. **A first draft, by an LLM chat assistant.** In a new chat, the instructor attached the exam and pasted GradeLoop's prompt, [`PROMPT_author_input.md`](../PROMPT_author_input.md), which Author's step 0 copies for you. The chat assistant here was Gemini. Its reply, the first draft of GradeLoop's input file: [`llm_steps/1_first_answer.md`](llm_steps/1_first_answer.md).
3. **Check.** Author, the first step of GradeLoop Print, checked the draft, and a second chat assistant (Claude, in a separate chat, with [`PROMPT_check_author_input.md`](../PROMPT_check_author_input.md)) compared it with the exam, question by question. What needed correcting:
   - The line "Mark the correct answer by filling a circle" had been left out of Questions 1 to 7.
   - One instruction line had been left out.
4. **Correction, in the same chat.** The message ends "change nothing else".
   - [`llm_steps/2_correction_message.md`](llm_steps/2_correction_message.md): put back the circle-marking line and the instruction line. The reply: [`llm_steps/3_corrected_answer.md`](llm_steps/3_corrected_answer.md).
   - What changed between the first draft and the final file, line by line: [`llm_steps/what_changed.diff`](llm_steps/what_changed.diff).
5. **The input file:** [`author_input.md`](author_input.md), the corrected reply. The fact sheet, `original/FactSheet.pdf`, is named in the input file's Reference sheets section and printed unchanged after the exam pages ([`reference_sheets.pdf`](reference_sheets.pdf)).
6. **The exam pages,** laid out by Author: [`exam_pages.pdf`](exam_pages.pdf). The instructor reads every page and approves it; no check replaces reading the wording. Two instruction lines were then reworded by the instructor in GradeLoop Print.
7. **One printed booklet:** [`print_sample.pdf`](print_sample.pdf): the front page that Sort and match reads, page 2 with the instructions and the points table, the exam pages with a QR code on each, the reference sheets, and a scratch page.
