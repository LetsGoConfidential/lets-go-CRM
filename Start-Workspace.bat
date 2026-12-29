@echo off
setlocal EnableExtensions
cd /d "%~dp0"

title Let's Go. Digitals Workspace (Local)

echo.
echo  ============================================
echo   Let's Go. Digitals Workspace - Local Start
echo  ============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js was not found on PATH.
  echo Install Node.js 22.13 or newer from https://nodejs.org/
  echo then double-click this file again.
  echo.
  pause
  exit /b 1
)

for /f "tokens=1 delims=v" %%v in ('node -v') do set "NODE_VER=%%v"
echo [OK] Node.js %NODE_VER%

if not exist "node_modules\next\dist\bin\next" (
  echo.
  echo Dependencies are missing. Running npm install...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
  )
) else (
  echo [OK] Dependencies present
)

echo.
echo Starting the Supabase workspace...
echo Keep this window open while you use the app.
echo Open the local address displayed below.
echo Sign in with your Supabase account.
echo.


call npm run local
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if not "%EXIT_CODE%"=="0" (
  echo [ERROR] Workspace exited with code %EXIT_CODE%.
  pause
)
exit /b %EXIT_CODE%
