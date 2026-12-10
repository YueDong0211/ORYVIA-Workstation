@echo off
setlocal DisableDelayedExpansion
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "%~dp0ORYVIA_Workstation_App\windows_wheel_runtime.ps1" -Mode Repair -AppDirectory "%~dp0ORYVIA_Workstation_App" %*
exit /b %errorlevel%
