@echo off
setlocal
cd /d "%~dp0"
echo ORYVIA Workstation maintenance
echo.
echo  [1] Show installation and disposable cache
echo  [2] Clear this installation's browser cache
echo  [3] Open the registered uninstaller
echo  [4] Exit
choice /c 1234 /n /m "Choose 1, 2, 3 or 4: "
if errorlevel 4 exit /b 0
if errorlevel 3 (set "action=Uninstall") else if errorlevel 2 (set "action=ClearCache") else (set "action=Status")
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0Manage-ORYVIA-Workstation.ps1" -Action %action%
set "result=%errorlevel%"
pause
exit /b %result%
