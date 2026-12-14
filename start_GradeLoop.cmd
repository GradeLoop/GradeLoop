@echo off
rem GradeLoop for Windows: Windows PowerShell (part of every Windows 10 and 11) runs start_GradeLoop.ps1, which
rem the first time only fetches the outside libraries the pages run on into lib\ (see THIRD_PARTY_NOTICES.md), then
rem serves this folder to this computer's own browser only, at http://127.0.0.1:8765/. Nothing needs to be installed.
rem Close the window to stop GradeLoop.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start_GradeLoop.ps1"
