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

// An assessment folder in memory, with the File System Access calls GradeLoop's pages make (getDirectoryHandle, getFileHandle,
// entries, getFile, text, arrayBuffer), for the Node tests that run gl_workspace.js's readers on files the intake wrote.
function memDir(name, files) {
  const kids = new Map();
  const dir = { kind: "directory", name,
    async getDirectoryHandle(n, o) { let d = kids.get(n); if (!d && o && o.create) { d = memDir(n, {}); kids.set(n, d); } if (!d || d.kind !== "directory") throw new DOMException("not found", "NotFoundError"); return d; },
    async getFileHandle(n, o) { let f = kids.get(n); if (!f && o && o.create) { f = memFile(n, new Uint8Array()); kids.set(n, f); } if (!f || f.kind !== "file") throw new DOMException("not found", "NotFoundError"); return f; },
    async *entries() { for (const [k, v] of kids) yield [k, v]; }, async *keys() { for (const k of kids.keys()) yield k; },
    async queryPermission() { return "granted"; } };
  dir._kids = () => kids;
  for (const [p, data] of Object.entries(files)) { const parts = p.split("/"); let d = dir;
    for (const x of parts.slice(0, -1)) { if (!d._kids().has(x)) d._kids().set(x, memDir(x, {})); d = d._kids().get(x); }
    d._kids().set(parts.at(-1), memFile(parts.at(-1), typeof data === "string" ? new TextEncoder().encode(data) : data)); }
  return dir;
}
function memFile(name, bytes) {
  return { kind: "file", name, async getFile() { return { name, size: bytes.length, async text() { return new TextDecoder().decode(bytes); }, async arrayBuffer() { return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length); } }; } };
}
if (typeof module !== "undefined") Object.assign(module.exports, { memDir });
