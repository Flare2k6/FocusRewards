@echo off
setlocal
set "FOCUS_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%FOCUS_NODE%" goto run
where node >nul 2>nul
if errorlevel 1 goto missing
set "FOCUS_NODE=node"
:run
set "FOCUS_LAUNCH=%~dp0website\tools\open-preview.cjs"
if not exist "%FOCUS_LAUNCH%" set "FOCUS_LAUNCH=%~dp0tools\open-preview.cjs"
"%FOCUS_NODE%" "%FOCUS_LAUNCH%"
if errorlevel 1 pause
exit /b
:missing
echo Node.js was not found. Install Node.js LTS or open this project in Codex.
pause
