@echo off
setlocal DisableDelayedExpansion
"%~dp0runtime\python\python.exe" -I -B -X utf8 "%~dp0isolated_entry.py" platform_check.py %*
exit /b %errorlevel%
