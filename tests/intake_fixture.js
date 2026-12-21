// The invented prepared folder the intake's tests share (tests/check_intake_gate.js, tests/check_intake_page.js): an
// invented exam, its solutions and rubric, and one figure. No real course, no real instructor's wording, no student data.
"use strict";
const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);   // a stand-in image: the gate reads names, not pixels
const EXAM = `# ZZ 999 Quiz (invented): exam

## Notes for the instructor

Invented for GradeLoop's tests.

## Changes made

| What | Where |
|---|---|
| None | none |

## Exam details

- Title: Quiz (invented)
- Course: ZZ 999
- Term: Fall 2026

## Instructions

Answer in the boxes. The total number of points is 30.

## 1. Lamps (10 points)

A lamp takes $2\\ \\text{A}$ from a $6\\ \\text{V}$ source.

**(a)** (4 points) Find its power.

**(b)** (6 points) Find its resistance.

## 2. A circuit (20 points)

[FIGURE Q2_1: a resistor and a source]

Find the current.

END OF FILE
`;
const SOL = `# ZZ 999 Quiz (invented): solutions

## 1. Lamps (10 points)

**(a)** (4 points)

**Solution:** P = V I = 6 times 2 = 12 W for the lamp.

Final answer: 12 W

**(b)** (6 points)

**Solution:** R = V / I = 6 / 2 = 3 ohm for the lamp.

Final answer: 3 ohm

## 2. A circuit (20 points)

**Solution:** I = V / R = 10 / 5 = 2 A through the resistor.

[SOLUTION FIGURE Q2_1_solution: the current marked]

Final answer: 2 A

END OF FILE
`;
const RUB = `# ZZ 999 Quiz (invented): rubric

Rubric kind: A (add up the items).

## 1. Lamps (10 points)

**(a)** (4 points)

Final answer: 12 W

- (2 pts) P = V I
- (2 pts) 12 W

**(b)** (6 points)

Final answer: 3 ohm

- (3 pts) R = V / I
- (3 pts) 3 ohm

## 2. A circuit (20 points)

Final answer: 2 A

- (10 pts) Ohm's law
- (10 pts) 2 A

END OF FILE
`;
const folder = () => ({ "ZZ999_exam.md": EXAM, "ZZ999_solutions.md": SOL, "ZZ999_rubric.md": RUB, "figures/Q2_1.png": PNG });
if (typeof module !== "undefined") module.exports = { PNG, EXAM, SOL, RUB, folder };
