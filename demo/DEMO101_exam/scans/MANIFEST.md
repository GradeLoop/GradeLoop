# Demo scans: manifest

Both PDFs are synthetic: the demo exam printed to PDF, with invented answers written onto its pages as images, saved at 300 dpi greyscale. Every page is stamped "SYNTHETIC TEST PAGE: NO REAL STUDENT". No student wrote any of them.

| File | Pages | Author | What is on it |
|---|---|---|---|
| `scan_batch1_SYNTHETIC.pdf` | 36 (booklets 001 to 006) | PDF `Author`: André Knoesen | The generated demo pages. PDF page 28 (booklet 005, page 5) also carries, in its Question 3 box, one handwritten line by André Knoesen: the invented name from `tests/check_for_names/set2/B01.png` (its `truth.json` entry: `expected: ["name"]`), cropped from that box and pasted at 300 dpi (E57, C11, C12). Page 28's image SHA-256: `07690e8fb2800ec429c5944fd66fbcfd1e801ee3af33a4c2ede30b133ddf9dfb`. The other 35 pages' images are byte for byte as before. File SHA-256: `b36d7b0c8a79a4df11e96f26a0981b07caedc55dbe13e261c10ff1059e4ce45e` |
| `scan_batch2_SYNTHETIC.pdf` | 36 (booklets 007 to 012) | none recorded | The generated demo pages, unchanged in 1.4. Their author is not added in this release (C12: older demo scans unchanged) |
