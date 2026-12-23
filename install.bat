@echo off
setlocal
rem Copies the app to this user's folder and puts a shortcut on the desktop. No admin rights needed.
set "DEST=%LOCALAPPDATA%\GeoCeramics"
if not exist "%~dp0index.html" (
  echo Please extract the ZIP first, then run install.bat from the extracted folder.
  pause
  exit /b 1
)
robocopy "%~dp0." "%DEST%" /E /XD .git /NFL /NDL /NJH /NJS >nul
if errorlevel 8 (
  echo Copy failed.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%DEST%\shortcut.ps1"
if errorlevel 1 (
  echo Could not create the shortcut. You can open %DEST%\index.html in Chrome or Edge.
  pause
  exit /b 1
)
echo Done. Open "GEO Ceramics" from the desktop.
pause
