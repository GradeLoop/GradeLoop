<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Third-party notices

**The outside software GradeLoop uses, and its licences.**

**This repository contains no third-party code.** Every program file in it was written for GradeLoop and is under the MIT License in [`LICENSE`](LICENSE).

GradeLoop's pages run on the outside libraries listed below. **None of them is included in this repository, and none is redistributed by it.** The first time GradeLoop starts, [`get_libraries.py`](get_libraries.py) downloads each one from the project's own official distribution (the npm registry, the Pyodide distribution, or the project's GitHub repository), checks every file against a SHA-256 written in the script, and saves it in `lib/` on that computer, together with the library's own licence text. The `.gitignore` file keeps `lib/` out of the repository.

## Libraries the pages run on (downloaded, not included)

| Library | Version | Licence | Used for | Downloaded from | Licence text after download |
|---|---|---|---|---|---|
| pdf.js | 3.11.174 | Apache 2.0 | reading PDFs in the browser | npm: `pdfjs-dist` | `lib/pdfjs/LICENSE` |
| pdf-lib | 1.17.1 | MIT | writing PDFs in the browser | npm: `pdf-lib` | `lib/pdf-lib/LICENSE.md` |
| fontkit (pdf-lib's version) | 1.1.1 | MIT | fonts for pdf-lib | npm: `@pdf-lib/fontkit`; licence text from github.com/foliojs/fontkit | `lib/fontkit/LICENSE` |
| KaTeX | 0.16.11 | MIT | showing mathematics | npm: `katex` | `lib/katex/LICENSE` |
| qrcode-generator | 1.4.4 | MIT | making the QR codes | npm: `qrcode-generator`; licence text from github.com/kazuhikoarase/qrcode-generator | `lib/qrcode/LICENSE` |
| zxing-wasm | 3.1.8 | MIT | reading the QR codes | npm: `zxing-wasm` | `lib/zxing/LICENSE` |
| Liberation Sans | 2.1.5 | SIL Open Font License 1.1 | the font on the Gradescope cover page and the returned PDFs | github.com/liberationfonts | `lib/fonts/LICENSE` |
| Pyodide | 0.27.5 | Mozilla Public License 2.0 | running the Sort and match step's Python in the browser | npm: `pyodide`; licence text from github.com/pyodide/pyodide | `lib/pyodide/LICENSE` |
| NumPy (Pyodide build) | 2.0.2 | BSD 3-Clause | arrays for Sort and match | the Pyodide distribution (cdn.jsdelivr.net/pyodide) | inside the wheel file |
| opencv-python (Pyodide build) | 4.10.0.84 | MIT (packaging); OpenCV itself Apache 2.0; components under their own licences | finding the page marks in scans | the Pyodide distribution (cdn.jsdelivr.net/pyodide) | inside the wheel file |

The NumPy and opencv-python files are checked against the SHA-256 values in Pyodide's own `pyodide-lock.json`.

## Programs used by the Author tools (installed separately, not included)

The prototype Author tools in `tools/` (kept for reference; Author itself runs in GradeLoop Print and needs none of this) call programs the user installs separately: a LaTeX system (`pdflatex`) and Poppler's command-line tools (`pdfinfo`, `pdfseparate`, `pdfunite`). They are run as separate programs; nothing from them is included in this repository.

## The optional check on this computer (installed separately, not included)

The AI reader's optional check for names calls Ollama (MIT License), which the user installs from ollama.com, and the model `qwen2.5vl:7b` (Qwen2.5-VL 7B by Alibaba Cloud's Qwen team, Apache License 2.0), which Ollama downloads. GradeLoop talks to Ollama on the user's own computer (`http://127.0.0.1:11434`); nothing from either is included in this repository.

## Fonts inside the example and template PDFs

The PDF files in `examples/`, `templates/` and `demo/` carry subsets of the fonts they were typeset in (for example Computer Modern, Nimbus, DejaVu, Liberation and Carlito), as PDF files normally do. These fonts' licences allow embedding in documents. No font file is included on its own.
