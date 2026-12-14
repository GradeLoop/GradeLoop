# Examples: from an instructor's exam to a printed booklet

Each folder takes one exam through GradeLoop's first two stages, Author and Print, as an instructor would, and keeps every file in between:

1. **The exam, as written** (`original/`): a Word file, a PDF (typeset, or scanned), or phone photos of a handwritten draft. Nothing is retyped or redrawn by the instructor.
2. **A first draft, by an LLM chat assistant** (ChatGPT, Gemini, Copilot, Claude or another) (`llm_steps/1_first_answer.md`): in a new chat with the chat assistant of the instructor's choice, the instructor attaches the exam and pastes GradeLoop's prompt, [`PROMPT_author_input.md`](PROMPT_author_input.md) (Author's step 0 copies it for you). The chat assistant's reply is the first draft of GradeLoop's input file: every question word for word, the points, the height of each answer box, and where each figure goes.
3. **Check:** Author checks the draft and repairs small slips itself. A second chat assistant, in a separate chat, compares the draft with the exam, question by question, using [`PROMPT_check_author_input.md`](PROMPT_check_author_input.md).
4. **Corrections, in the same chat** (`llm_steps/2_correction_message.md`, then the corrected reply, and so on): whatever the checks found goes back to the chat assistant in one message ending "change nothing else". `llm_steps/what_changed.diff` shows what changed, line by line.
5. **The input file** (`author_input.md`), the corrected reply, and **the figures** (`figures/`), cut from the exam exactly as drawn: the instructor drags a box around each one.
6. **The exam pages** (`exam_pages.pdf`), laid out by Author: one answer box per answer, each written question starting on a new page. The instructor reads every page and approves it.
7. **One printed booklet** (`print_sample.pdf`), as GradeLoop Print makes it: the front page that Sort and match reads; page 2, with the instructions and the points table; the exam pages, each with a QR code; then any reference sheets and scratch pages, which carry no code.

Each folder's own README goes through these steps for that exam: what the chat assistant was, what the checks found, and what was sent back.

| # | Exam | Source | What the example shows |
|---|---|---|---|
| 1 | [Elementary Programming (ENG 6)](1_ENG6/) | Word | 35 multiple-choice questions, with code and pictures as choices |
| 2 | [Introductory ECE (EEC 1)](2_EEC1/) | Word | multiple choice with circles, written parts, and a four-page fact sheet printed as reference sheets |
| 3 | [Applied Electromagnetics (EEC 130B)](3_EEC130B_2019/) | scanned PDF with handwritten solutions | the solutions left out; figures |
| 4 | [Applied Electromagnetics (EEC 130B)](4_EEC130B_2007/) | PDF made from a Word file | figures, Greek symbols, an honor statement |
| 5 | [A handwritten draft (EEC 130B)](5_EEC130B_handwritten/) | two phone photos of a handwritten problem | handwriting to typed wording; a hand-drawn figure printed as drawn |

## How the author inputs were made

The chat assistant here is of kind A (any chat assistant, no student data; see [Student privacy](../README.md#student-privacy)): the chat assistant sees the exam only, never any student data, so any chat assistant can be used. Gemini created the files, and Claude, in a separate session, checked each file against the source exam. The runs, on five exams of which four are published here, used Gemini on the web (an institutional account, the "Everyday help" model), in December 2026. The prompt and the exam file were attached in a new chat with the words "read prompt and act on file".

Corrections were sent in the same chat, as one message naming each change and ending "change nothing else"; every correction was made. Four exams needed one round. Elementary Programming needed three: the second round set the points to 1 per question, which the prompt of the time did not yet require, and the third put back a line that our own second message had asked the chat assistant to remove. One exam, a practice exam not published here, was also run through ChatGPT, Microsoft 365 Copilot and Qwen2.5-VL 7B (a small model run on a laptop); all four chat assistants got the questions and the mathematics right. Example 5, a problem written and drawn by hand by André Knoesen for this purpose, was made later, with Claude given the same prompt and the two photos; it needed one round, because the draft numbers its only problem "2". These products are named for information only, not as an endorsement.

What to watch for, from these runs:

- **Use a new chat for each exam**, so that one exam's questions do not affect the chat assistant's work on the next.
- **Use one chat assistant to create the file and a separate chat assistant, in a separate chat, to check the file.** The checking chat assistant is given the exam and the file, and asked only whether the content matches the source, question by question.
- **Read the exam pages before printing.** The slips that mattered (a missed figure, a dropped line, a changed symbol) were found by reading, not by any automatic check.
- **Figures are the most common miss:** two of the five exams in these runs lost a figure. Check that every figure in the original is on the exam pages.
- **Give the chat assistant a copy without a watermark;** a watermark garbles the text the chat assistant reads.

Each folder holds `original/` (the exam as written), `author_input.md` (the chat assistant's file after correction), `figures/`, `exam_pages.pdf`, `print_sample.pdf` (one booklet) and `llm_steps/` (the chat assistant's first answer, each correction sent back, each corrected answer, and `what_changed.diff`).

## The prompt

[`PROMPT_author_input.md`](PROMPT_author_input.md) is one prompt for every exam. Attach the exam file to the chat assistant and paste the prompt, in a new chat for each exam. GradeLoop Print reads the prompt from this folder: Author's step 0 copies it for you.

[`PROMPT_check_author_input.md`](PROMPT_check_author_input.md) is the prompt for the second, checking chat assistant: attach the exam and `author_input.md`, and the chat assistant reports any difference question by question. Author's content check copies it for you.

The exams are published with the permission of their authors.
