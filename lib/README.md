# lib/

This folder holds the outside libraries GradeLoop's pages run on. They are not part of the repository: `get_libraries.py`, in the GradeLoop folder, downloads them from each project's official distribution, checks every file against its SHA-256, and saves them here with each library's own licence text. The start scripts run it the first time. To check this folder at any time, run `python get_libraries.py --check`.

See [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) for the list, versions and licences.
