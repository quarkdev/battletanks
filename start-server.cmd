@echo off
setlocal
rem Wrapper so the dev server can be started without changing the machine's
rem PowerShell execution policy. Passes all arguments through, e.g.:
rem   start-server.cmd -Stop
rem   start-server.cmd -Port 8124
rem   start-server.cmd -Foreground
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-server.ps1" %*
exit /b %ERRORLEVEL%
