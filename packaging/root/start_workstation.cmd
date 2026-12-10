@echo off
rem Starts the workstation in the default browser. The folder name comes from
rem ORYVIA_Desktop\backend.txt, the same file ORYVIA.Workstation.exe reads.
setlocal DisableDelayedExpansion
set "ORYVIA_APP="
if exist "%~dp0ORYVIA_Desktop\backend.txt" set /p ORYVIA_APP=<"%~dp0ORYVIA_Desktop\backend.txt"
if not defined ORYVIA_APP goto missing
if not exist "%~dp0%ORYVIA_APP%\START.cmd" goto missing
if not defined ORYVIA_CPU_THREADS set "ORYVIA_CPU_THREADS=max"
if not defined ORYVIA_PREFER_GPU set "ORYVIA_PREFER_GPU=1"
call "%~dp0%ORYVIA_APP%\START.cmd" %*
exit /b %errorlevel%
:missing
echo The ORYVIA workstation folder was not found beside this file.
echo Extract the whole package and keep its folders together.
pause
exit /b 2
