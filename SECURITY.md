# Security

## Reporting a problem

If you find a security or privacy problem in GradeLoop, please report it privately, not in a public issue, in either of two ways:

- on GitHub: open the repository, choose the **Security** tab, then **Report a vulnerability**; or
- by email to aknoesen@ucdavis.edu, as the README gives.

Describe what you found, how to reproduce it, and which version (the release, or the commit).

Please do not include real student data in a report. Use the demo exam (`demo/`), which has invented students only.

We will acknowledge a report as soon as we can and tell you what we intend to do about it. GradeLoop is provided as is, without support or warranty (see the README), so we cannot promise a time for a fix; a problem that could expose student data comes first.

## What counts

Anything that would let student data leave the instructor's computer other than as described in [VERIFYING.md](VERIFYING.md), let a page connect somewhere its Content-Security-Policy does not list, keep an API key beyond the page's memory, or let another person or program on the network reach GradeLoop.

## Checking for yourself

[VERIFYING.md](VERIFYING.md) states each privacy claim, why it holds, and how to check it, including `python tools/check_privacy.py` and the browser test in `tests/`.

## Supported versions

Only the latest release.
