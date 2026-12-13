@echo off
setlocal
set "ROOT=%~dp0"
powershell.exe -NoProfile -File "%ROOT%deployment\maintenance-center.ps1" %*
set "EXITCODE=%ERRORLEVEL%"
endlocal & exit /b %EXITCODE%
