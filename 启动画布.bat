@echo off
title CH4KHO-canvas Server
cd /d "%~dp0"
echo.
echo   CH4KHO-canvas
echo   ------------------------------------
echo   Open: http://127.0.0.1:17371
echo   Close this window to stop the server.
echo.
where pnpm >nul 2>nul
if %errorlevel%==0 (
  pnpm dev
) else (
  corepack pnpm dev
)
pause
