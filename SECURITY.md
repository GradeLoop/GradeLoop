<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Security

**How to report a security or privacy problem, and which releases are supported.**

## Reporting a problem

If you find a security or privacy problem in GradeLoop, please report the problem privately, not in a public issue, in either of two ways:

- on GitHub: open the repository, choose the **Security** tab, then **Report a vulnerability**; or
- by email to GradeLoop's lead maintainer, named in [GOVERNANCE.md](GOVERNANCE.md) (at present aknoesen@ucdavis.edu).

Describe what you found, how to reproduce the problem, and which version (the release, or the commit).

Please do not include real student data in a report. Use the demo exam (`demo/`), which has invented students only.

The lead maintainer acknowledges each report as soon as possible and says what will be done; a problem that could expose student data comes first.

## How fast a fix comes

A fix for a security problem in GradeLoop, or in outside code GradeLoop's pages run on, is released within one working day of GradeLoop learning of the problem, and announced in the release notes on GitHub and on gradeloop.github.io.

## What counts

Anything that would let student data leave the instructor's computer other than as described in [VERIFYING.md](VERIFYING.md), let a page connect somewhere the page's Content-Security-Policy does not list, keep an API key beyond the page's memory, or let another person or program on the network reach GradeLoop.

## Checking for yourself

[VERIFYING.md](VERIFYING.md) states each privacy claim, why the claim holds, and how to check the claim, including `python tools/check_privacy.py` and the browser test in `tests/`.

## Supported versions

The latest release, and the release before, while that release is still in use in a term (see [GOVERNANCE.md](GOVERNANCE.md)).
