@echo off
rem Checks the bundled Python and R of the workstation named in ORYVIA_Desktop\backend.txt.
setlocal DisableDelayedExpansion
set "ORYVIA_APP="
if exist "%~dp0ORYVIA_Desktop\backend.txt" set /p ORYVIA_APP=<"%~dp0ORYVIA_Desktop\backend.txt"
if not defined ORYVIA_APP goto missing
if not exist "%~dp0%ORYVIA_APP%\CHECK_ENVIRONMENT.cmd" goto missing
call "%~dp0%ORYVIA_APP%\CHECK_ENVIRONMENT.cmd" %*
exit /b %errorlevel%
:missing
echo The ORYVIA workstation folder was not found beside this file.
pause
exit /b 2
