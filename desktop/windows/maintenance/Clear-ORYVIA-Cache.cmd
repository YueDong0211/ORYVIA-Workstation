@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Manage-ORYVIA-Workstation.ps1" -Action ClearCache
set "result=%errorlevel%"
pause
exit /b %result%
