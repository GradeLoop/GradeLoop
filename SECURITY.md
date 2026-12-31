<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Security

**How to report a security or privacy problem, what happens next, and which releases are supported.**

## Reporting a problem

If you find a security or privacy problem in GradeLoop, please report the problem privately, not in a public issue. On GitHub, open the repository, choose the **Security** tab, then [**Report a vulnerability**](https://github.com/GradeLoop/GradeLoop/security/advisories/new). In GradeLoop, **Report a problem**, at the bottom right of every page, leads there too. Only the maintainer sees the report.

Describe what you found, how to reproduce the problem, and which version (the release, or the commit).

Please do not include real student data in a report. Use the demo exam (`demo/`), which has invented students only.

## What happens next

- The report is acknowledged within 72 hours. A problem that could expose student data comes first.
- **A security fix is released within one working day of GradeLoop learning of a problem**, whether the problem is in GradeLoop or in outside code GradeLoop's pages run on.
- The fix goes through GradeLoop's normal release checks before it is published.

## How users are told

To be told about security problems, watch this repository on GitHub and choose "Security alerts."

- Users are notified within 72 hours of a vulnerability being identified, by a GitHub security advisory for the problem.
- Every fix is described in the release notes on GitHub and on gradeloop.github.io, with the advisory it answers where there is one.
- If instructors need to act before they can install the fix (for example, switch a feature off), the release notes and the GitHub security advisory for the problem say so plainly.

## Before every release

Every outside library GradeLoop ships is checked against the public security advisory databases before the release is published (`python tools/check_advisories.py`).

## What counts

Anything that would let student data leave the instructor's computer other than as described in [VERIFYING.md](VERIFYING.md) and [PRIVACY.md](PRIVACY.md), let a page connect somewhere the page's Content-Security-Policy does not list, keep an API key anywhere but the browser's memory, or keep it after Forget the key, or for more than about 15 seconds after the last GradeLoop tab has closed, or let another person or program on the network reach GradeLoop.

## What GradeLoop is, for security purposes

GradeLoop is a local app: it runs on the instructor's own computer and uses the browser as its screen. It has no online server, no accounts and no sign-in. Its local server listens only on that computer (127.0.0.1), so nothing on the network can connect to it. The local model that checks answers for names, Ollama, is installed separately and also listens only on that computer by default. Each page lists, in its Content-Security-Policy, the only addresses it may contact.

## Checking for yourself

[VERIFYING.md](VERIFYING.md) states each privacy claim, why the claim holds, and how to check the claim, including `python tools/check_privacy.py` and the browser test in `tests/`.

## Supported versions

The latest release only. Every fix, security fixes included, ships in a new release. Older releases keep working but receive no fixes; install the latest release to receive them.

## Example

On 17 December 2026 every outside library was checked against the public advisory databases. One fault was found: a crafted PDF could run code in a GradeLoop page through the PDF library pdf.js (advisory GHSA-wgrm-67xf-hhpq, CVE-2024-4367). GradeLoop 1.1.1, released the same day, set the advisory's workaround on every page that opens a PDF. GradeLoop 1.2 upgraded pdf.js to a version with the fix.
