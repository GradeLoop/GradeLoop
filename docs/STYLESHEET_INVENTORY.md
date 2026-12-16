> **Internal: not for publication.** GradeLoop project working document.

# Stylesheet inventory: the base rules of the 10 GradeLoop pages

**By:** GradeLoop Builder, Wednesday 16 December 2026, for the work order of 11:05 (To-Do item 9, one stylesheet) and the rulings of 11:15. **Taken from:** `d35c1e8`.

**Base rule:** a CSS selector, with its `@media` context, found in the static style blocks of two or more of the 10 pages. Comments are removed and white space normalised: the parts of a selector list are joined by ", ", and `(prefers-color-scheme:dark)` is read as `(prefers-color-scheme: dark)`. Style written by scripts (`gl_workspace.js`, and the record and agreement pages that `gl_record_of_use.js` and `gl_checkin.js` write) is not counted.

**Count:** 344 selectors in all; 94 found in two or more pages: 62 the same on every page that has them, 32 different. 10 of them are not base rules (rulings 3, below), so `gl_style.css` holds 82 base rules plus the `:root` variables, light and dark.

**Pages:** Home (`index.html`), Help (`help.html`), Check-in (`GradeLoop_checkin.html`), Print (`GradeLoop_print.html`), Scan in (`GradeLoop_scan_in.html`), Match (`GradeLoop_match.html`), Names (`GradeLoop_names.html`), Reader (`GradeLoop_reader.html`), Grade (`GradeLoop_grade.html`), Return (`GradeLoop_return.html`).

## Rulings applied (André Knoesen, 16 December 2026, 11:10; the coordinator's reply of 11:15)

- **Item 2:** where pages differ, Print's value; where Print lacks the rule, the value on most pages. `.hide` is `display:none !important` (item 3).
- **Ruling 1, `:root`:** `gl_style.css` holds the union of every page's variables, light and dark. Where a value differs, item 2 decides; only `--warn` differs: light `#8a5a00` (Check-in, Names, Reader) over Return's `#8A532F`, dark `#ffcf66` over Return's `#f0c060`.
- **Ruling 2, width:** `body` is Print's, with `max-width:var(--page-width, 980px)`, `margin:var(--page-margin, 28px auto)` and `padding:var(--page-padding, 0 16px)`. A page whose width, margin or padding differs from Print's keeps it as `html { --page-width: ...; }` in its own block: Home 960px, margin `0 auto`, padding `0 20px 24px`; Scan in 780px; Match 1000px, margin `24px auto`; Names and Reader 1100px, margin `24px auto`; Grade 1200px, margin `24px auto`; Return 860px. Every other value in `body` is Print's (Match's 15px font becomes 16px; Home's and Help's line height 1.55 becomes 1.5).
- **Ruling 3, not base rules:** a selector that names a different thing on two pages stays in each page's own block, and `gl_style.css` does not hold it:
  - `.banner`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.board`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.card`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.card .row`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.check`: on Scan in and Return `.check` is a check list; Print and Check-in set `check` as an input state class (`.form input.check`), which this rule would give list margins (the Builder's reading of ruling 3; named in the Builder's report).
  - `.check li`: goes with `.check` (the Builder's reading of ruling 3; named in the Builder's report).
  - `.check li b`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.steps`: Home's `.steps` is the section listing the steps; on Check-in, Print and Scan in it is the step bar (the Builder's reading of ruling 3; named in the Builder's report).
  - `.thumbs`: a tie, two or three pages with different values for different things (question 3 of 10:56).
  - `.warn`: Match's `.warn` is a warning box; on Names and Reader it is a text colour (the Builder's reading of ruling 3; named in the Builder's report).

## The rules that differ, with the settled value

### `:root`

- Home: `--bg:#fff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--gold:#FFBF00;--card:#f5f6f8;--line:#E5E5E5;--names:#7B1FA2;--nonames:#A9C1D6;--none:#b8c0c9;--ring:#FFBF00`
- Help: `--bg:#fff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--card:#f5f6f8;--line:#E5E5E5;--bad:#C10230`
- Check-in: `--bg:#ffffff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--track:#e6e6e6;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230;--warn:#8a5a00`
- Print, Scan in: `--bg:#ffffff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--track:#e6e6e6;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230`
- Match: `--bg:#fff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230`
- Names, Reader: `--bg:#ffffff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230;--warn:#8a5a00;--sel:#FFF2CC`
- Grade: `--bg:#ffffff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--track:#e6e6e6;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230;--sel:#FFF2CC;--c-full:#266041;--c-part:#8A532F;--c-none:#C10230;--c-unsure:#777`
- Return: `--bg:#ffffff;--fg:#1d1d1f;--muted:#4C4C4C;--accent:#022851;--track:#e6e6e6;--card:#f5f6f8;--line:#E5E5E5;--ok:#266041;--bad:#C10230;--warn:#8A532F`
- **Settled:** the union of the variables (ruling 1).

### `body`

- Home: `background:var(--bg);color:var(--fg);font:16px/1.55 "Proxima Nova",Arial,sans-serif;max-width:960px;margin:0 auto;padding:0 20px 24px`
- Help: `background:var(--bg);color:var(--fg);font:16px/1.55 "Proxima Nova",Arial,sans-serif;max-width:980px;margin:28px auto;padding:0 16px`
- Check-in, Print: `background:var(--bg);color:var(--fg);font:16px/1.5 "Proxima Nova", Arial, sans-serif;max-width:980px;margin:28px auto;padding:0 16px`
- Scan in: `background:var(--bg);color:var(--fg);font:16px/1.5 "Proxima Nova", Arial, sans-serif;max-width:780px;margin:28px auto;padding:0 16px`
- Match: `background:var(--bg);color:var(--fg);font:15px/1.5 "Proxima Nova", Arial, sans-serif;max-width:1000px;margin:24px auto;padding:0 16px`
- Names, Reader: `background:var(--bg);color:var(--fg);font:16px/1.5 "Proxima Nova", Arial, sans-serif;max-width:1100px;margin:24px auto;padding:0 16px`
- Grade: `background:var(--bg);color:var(--fg);font:16px/1.5 "Proxima Nova", Arial, sans-serif;max-width:1200px;margin:24px auto;padding:0 16px`
- Return: `background:var(--bg);color:var(--fg);font:16px/1.5 "Proxima Nova", Arial, sans-serif;max-width:860px;margin:28px auto;padding:0 16px`
- **Settled:** Print's, with the width, margin and padding as custom properties (ruling 2).

### `@media (prefers-color-scheme: dark) { :root }`

- Home: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--card:#1f2124;--line:#33363b;--names:#C98BEF;--nonames:#4B6E8F;--none:#5c6670`
- Help: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--card:#1f2124;--line:#33363b;--bad:#ff8a80`
- Check-in: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--track:#333;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80;--warn:#ffcf66`
- Print, Scan in: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--track:#333;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80`
- Match: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80`
- Names, Reader: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80;--warn:#ffcf66;--sel:#3a3420`
- Grade: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--track:#333;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80;--sel:#3a3420;--c-full:#6fd38e;--c-part:#f0b040;--c-none:#ff8a80;--c-unsure:#aaa`
- Return: `--bg:#151515;--fg:#eee;--muted:#aaa;--accent:#B3C1D1;--track:#333;--card:#1f2124;--line:#33363b;--ok:#6fd38e;--bad:#ff8a80;--warn:#f0c060`
- **Settled:** the union of the variables (ruling 1).

### `button`

- Home: `font:inherit;font-size:15px;padding:7px 14px;border-radius:6px;border:1px solid #022851;background:#022851;color:#fff;cursor:pointer`
- Check-in, Print, Scan in, Return: `font:inherit;padding:10px 20px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer`
- Match: `font:inherit;padding:8px 16px;border-radius:6px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer`
- Names, Reader, Grade: `font:inherit;padding:8px 16px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer`
- **Settled:** `font:inherit;padding:10px 20px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer` (Print).

### `header`

- Help, Check-in, Print, Scan in, Names, Reader, Grade, Return: `display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:4px solid #FFBF00;padding-bottom:8px;margin-bottom:14px`
- Match: `display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;border-bottom:4px solid #FFBF00;padding-bottom:8px;margin-bottom:14px`
- **Settled:** `display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:4px solid #FFBF00;padding-bottom:8px;margin-bottom:14px` (Print).

### `.hide`

- Check-in: `display:none;display:none !important`
- Print, Scan in, Grade, Return: `display:none`
- Match, Names, Reader: `display:none !important`
- **Settled:** `display:none !important` (item 3 names the check-in's rule; it overrides Print's `display:none`).

### `button.quiet`

- Home: `background:transparent;color:var(--accent);border-color:var(--accent)`
- Check-in, Print, Scan in, Match, Names, Reader, Grade: `background:transparent;color:var(--accent)`
- **Settled:** `background:transparent;color:var(--accent)` (Print).

### `button:disabled`

- Check-in, Print, Scan in, Match, Names, Reader, Return: `opacity:.45;cursor:default`
- Grade: `opacity:.45;cursor:not-allowed`
- **Settled:** `opacity:.45;cursor:default` (Print).

### `.err`

- Check-in, Print, Scan in, Grade, Return: `color:var(--bad);font-weight:600`
- Names, Reader: `color:var(--bad)`
- **Settled:** `color:var(--bad);font-weight:600` (Print).

### `.ok`

- Check-in, Print, Grade, Return: `color:var(--ok);font-weight:600`
- Match, Names, Reader: `color:var(--ok)`
- **Settled:** `color:var(--ok);font-weight:600` (Print).

### `h2`

- Check-in: `font-size:19px;margin:0 0 8px;margin-top:18px`
- Print, Scan in, Grade: `font-size:19px;margin:0 0 8px`
- Names, Reader, Return: `font-size:19px;margin:18px 0 8px`
- **Settled:** `font-size:19px;margin:0 0 8px` (Print).

### `table`

- Help: `border-collapse:collapse;width:100%;margin:10px 0;font-size:14.5px`
- Check-in, Print: `border-collapse:collapse;width:100%;margin:10px 0;font-size:15px`
- Names, Reader: `border-collapse:collapse;width:100%`
- Grade: `border-collapse:collapse;width:100%;font-size:14px;margin:10px 0`
- **Settled:** `border-collapse:collapse;width:100%;margin:10px 0;font-size:15px` (Print).

### `.pct`

- Check-in, Print: `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:600;color:#fff;text-shadow:0 0 3px rgba(0,0,0,.75)`
- Scan in, Return: `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:600`
- Grade: `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:14px`
- **Settled:** `position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:600;color:#fff;text-shadow:0 0 3px rgba(0,0,0,.75)` (Print).

### `.track`

- Check-in, Print, Scan in, Return: `position:relative;height:30px;background:var(--track);border-radius:8px;overflow:hidden;margin:14px 0 8px`
- Grade: `position:relative;height:26px;background:var(--track);border-radius:8px;overflow:hidden;margin:12px 0 6px`
- **Settled:** `position:relative;height:30px;background:var(--track);border-radius:8px;overflow:hidden;margin:14px 0 8px` (Print).

### `button.small`

- Home: `font-size:13px;padding:3px 9px`
- Check-in, Names, Reader, Grade: `padding:3px 10px;font-size:14px`
- **Settled:** `padding:3px 10px;font-size:14px` (most pages, 4 of 5).

### `.steps`

- Home: `margin:34px 0 0`
- Check-in, Print, Scan in: `display:flex;gap:6px;flex-wrap:wrap;margin:14px 0 22px`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `code`

- Home, Names, Reader: `font-size:90%`
- Help: `font-family:Consolas,"Courier New",monospace;font-size:.92em;background:var(--card);padding:0 4px;border-radius:4px`
- **Settled:** `font-size:90%` (most pages, 3 of 4).

### `th, td`

- Help: `border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top`
- Check-in, Print: `border-bottom:1px solid var(--line);padding:6px 8px;text-align:left`
- Grade: `border-bottom:1px solid var(--line);padding:5px 8px;text-align:right`
- **Settled:** `border-bottom:1px solid var(--line);padding:6px 8px;text-align:left` (Print).

### `.card`

- Scan in: `background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px;margin:12px 0`
- Match: `border:1px solid var(--line);border-radius:8px;padding:14px;margin:16px 0`
- Grade: `background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `.grid2`

- Check-in: `display:grid;grid-template-columns:240px 1fr;gap:8px 12px;align-items:center`
- Names, Reader: `display:grid;grid-template-columns:180px 1fr;gap:8px 12px;align-items:center`
- **Settled:** `display:grid;grid-template-columns:180px 1fr;gap:8px 12px;align-items:center` (most pages, 2 of 3).

### `.seq`

- Names, Reader: `margin:0 0 8px 20px;padding:0`
- Grade: `margin:0 0 10px 20px;padding:0`
- **Settled:** `margin:0 0 8px 20px;padding:0` (most pages, 2 of 3).

### `.seq li`

- Names, Reader: `margin:4px 0`
- Grade: `margin:3px 0`
- **Settled:** `margin:4px 0` (most pages, 2 of 3).

### `.steps span`

- Check-in, Print: `padding:4px 10px;border-radius:20px;background:var(--card);color:var(--muted);font-size:14px`
- Scan in: `padding:2px 0;color:var(--muted);font-size:14px;cursor:default`
- **Settled:** `padding:4px 10px;border-radius:20px;background:var(--card);color:var(--muted);font-size:14px` (Print).

### `.steps span.now`

- Check-in, Print: `background:var(--accent);color:#fff`
- Scan in: `color:var(--text, #222);font-weight:700;border-bottom:2px solid var(--accent)`
- **Settled:** `background:var(--accent);color:#fff` (Print).

### `.warn`

- Match: `padding:10px 12px;border-radius:6px;background:var(--card);border-left:4px solid var(--bad);margin:14px 0`
- Names, Reader: `color:var(--warn)`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `footer`

- Home: `margin:36px 0 0;padding-top:8px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)`
- Help, Check-in: `margin:36px 0 12px;padding-top:8px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)`
- **Settled:** `margin:36px 0 12px;padding-top:8px;border-top:1px solid var(--line);font-size:13px;color:var(--muted)` (most pages, 2 of 3).

### `th`

- Help: `color:var(--muted);font-weight:600`
- Names, Reader: `font-size:13px;color:var(--muted);font-weight:600`
- **Settled:** `font-size:13px;color:var(--muted);font-weight:600` (most pages, 2 of 3).

### `.banner`

- Check-in: `border-left:5px solid #022851;background:#e8edf3;border-radius:6px;padding:8px 12px;margin:8px 0`
- Grade: `background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin:10px 0;display:flex;gap:12px;align-items:center;flex-wrap:wrap`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `.board`

- Check-in: `display:grid;grid-template-columns:repeat(4, 1fr);gap:8px;margin:10px 0`
- Grade: `width:100%;border-collapse:collapse;margin:10px 0`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `.card .row`

- Scan in: `display:flex;gap:10px;flex-wrap:wrap;margin-top:10px`
- Grade: `display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:8px`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `.check li b`

- Scan in: `min-width:120px`
- Return: `min-width:150px`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

### `.thumbs`

- Names: `display:grid;grid-template-columns:repeat(auto-fill, minmax(220px, 1fr));gap:10px`
- Reader: `display:grid;grid-template-columns:repeat(auto-fill, minmax(440px, 1fr));gap:10px`
- **Settled:** not a base rule (ruling 3): stays in each page's own block.

## The rules that are the same on every page that has them

| Selector | Pages | Value |
|---|---|---|
| `*` | Home, Help, Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `box-sizing:border-box` |
| `.muted` | Home, Help, Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `color:var(--muted)` |
| `.glsteps` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `display:flex;flex-wrap:wrap;gap:6px;margin:-4px 0 16px;font-size:15px` |
| `.glsteps [aria-current], .glsteps [aria-current]:hover` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `background:#FFBF00 !important;border-color:#FFBF00 !important;color:#022851 !important;font-weight:600` |
| `.glsteps a, .glsteps span` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `padding:4px 12px;border-radius:16px;border:1px solid #022851;color:#022851;text-decoration:none;background:transparent` |
| `.glsteps a:hover` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `background:#e8edf3` |
| `h1` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `font-size:22px;margin:0` |
| `@media (prefers-color-scheme: dark) { .glsteps a }` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `border-color:#B3C1D1;color:#B3C1D1` |
| `@media (prefers-color-scheme: dark) { .glsteps a:hover }` | Check-in, Print, Scan in, Match, Names, Reader, Grade, Return | `background:#24303d` |
| `@media (prefers-color-scheme: dark) { button:not(.quiet), .steps span.now }` | Check-in, Print, Scan in, Match, Grade, Return | `color:#022851` |
| `.fill` | Check-in, Print, Scan in, Grade, Return | `position:absolute;inset:0 auto 0 0;width:0;background:var(--accent);transition:width .15s` |
| `details` | Check-in, Print, Scan in, Grade, Return | `margin-top:18px` |
| `pre` | Check-in, Print, Scan in, Grade, Return | `background:var(--card);padding:12px;border-radius:8px;white-space:pre-wrap;font-size:13px` |
| `summary` | Check-in, Print, Scan in, Grade, Return | `cursor:pointer;color:var(--muted)` |
| `a` | Home, Help, Names, Reader | `color:var(--accent)` |
| `.box` | Check-in, Names, Reader | `background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:10px 0` |
| `.steps span.done` | Check-in, Print, Scan in | `color:var(--ok)` |
| `h3` | Check-in, Names, Reader | `font-size:16px;margin:14px 0 6px` |
| `@media (max-width: 640px) { .grid2 }` | Check-in, Names, Reader | `grid-template-columns:1fr` |
| `@media (prefers-color-scheme: dark) { button:not(.quiet) }` | Home, Names, Reader | `color:#022851` |
| `#log` | Names, Reader | `font:12px/1.4 Consolas, Menlo, monospace;white-space:pre-wrap;max-height:200px;overflow:auto;color:var(--muted)` |
| `.badmark` | Scan in, Return | `color:var(--bad);font-weight:700` |
| `.bar` | Names, Reader | `height:10px;background:var(--line);border-radius:5px;overflow:hidden` |
| `.bar > div` | Names, Reader | `height:100%;width:0;background:var(--accent)` |
| `.check` (not a base rule, ruling 3) | Scan in, Return | `list-style:none;padding:0;margin:12px 0 18px` |
| `.check li` (not a base rule, ruling 3) | Scan in, Return | `padding:8px 0;border-bottom:1px solid var(--line);display:flex;gap:10px` |
| `.form` | Check-in, Print | `display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0` |
| `.form input` | Check-in, Print | `width:100%;font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg)` |
| `.form input.check` | Check-in, Print | `border:2px solid #F18A00` |
| `.form input.done` | Check-in, Print | `border:2px solid var(--ok)` |
| `.form input.need` | Check-in, Print | `border:2px solid var(--bad)` |
| `.form label` | Check-in, Print | `font-size:14px;color:var(--muted);display:block` |
| `.form textarea` | Check-in, Print | `width:100%;font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg)` |
| `.legend span` | Check-in, Print | `display:inline-block;width:12px;height:12px;border-radius:3px;margin:0 4px 0 12px;vertical-align:-1px` |
| `.nextdone` | Names, Reader | `color:var(--ok);font-weight:600` |
| `.nexttodo` | Names, Reader | `color:#C10230;font-weight:600` |
| `.okmark` | Scan in, Return | `color:var(--ok);font-weight:700` |
| `.pages` | Check-in, Print | `display:flex;gap:12px;flex-wrap:wrap;margin:12px 0` |
| `.pages canvas` | Check-in, Print | `border:1px solid var(--line);border-radius:4px;background:#fff;display:block` |
| `.pages canvas.big` | Check-in, Print | `width:min(900px, 92vw);height:auto` |
| `.pages figcaption` | Check-in, Print | `font-size:13px;color:var(--muted)` |
| `.pages figure` | Check-in, Print | `margin:0` |
| `.problems li` | Check-in, Print | `color:var(--bad)` |
| `.thumb` | Names, Reader | `border:2px solid var(--line);border-radius:6px;padding:4px;background:var(--bg);cursor:pointer` |
| `.thumb .lab` | Names, Reader | `font-size:13px;display:flex;justify-content:space-between` |
| `.thumb img` | Names, Reader | `width:100%;display:block` |
| `.thumb.out` | Names, Reader | `border-color:var(--bad);opacity:.55` |
| `.tog` | Check-in, Names | `display:inline-flex;align-items:center;gap:8px;cursor:pointer` |
| `.tog input` | Check-in, Names | `position:absolute;opacity:0;width:1px;height:1px` |
| `.tog input:checked + .tog-t` | Check-in, Names | `background:#022851` |
| `.tog input:checked + .tog-t::after` | Check-in, Names | `left:27px` |
| `.tog input:disabled + .tog-t` | Check-in, Names | `opacity:.5` |
| `.tog input:focus-visible + .tog-t` | Check-in, Names | `outline:3px solid #FFBF00;outline-offset:2px` |
| `.tog-t` | Check-in, Names | `width:52px;height:28px;border-radius:14px;background:#b26b00;position:relative;transition:background .15s;flex:none` |
| `.tog-t::after` | Check-in, Names | `content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .15s` |
| `input[type=text], input[type=password], select` | Names, Reader | `font:inherit;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg)` |
| `pre.prompt` | Names, Reader | `white-space:pre-wrap;background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:10px;font:13px/1.45 Consolas, Menlo, monospace;overflow:auto` |
| `td input[type=number]` | Check-in, Print | `width:80px;font:inherit;padding:4px 6px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--fg)` |
| `td input[type=text]` | Check-in, Print | `width:100%;font:inherit;padding:4px 6px;border:1px solid var(--line);border-radius:4px;background:var(--bg);color:var(--fg)` |
| `td, th` | Names, Reader | `text-align:left;padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top` |
| `@media (prefers-color-scheme: dark) { .nexttodo }` | Names, Reader | `color:#ff8a80` |
| `@media (prefers-color-scheme: dark) { .tog input:checked + .tog-t }` | Check-in, Names | `background:#5b7fa6` |
