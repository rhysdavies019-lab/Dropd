@echo off
rem ONE DOUBLE-CLICK TO GO LIVE-READY (Windows).
rem  1. installs what's needed the first time (npm install)
rem  2. starts the server in its own window (leave it open while you stream)
rem  3. opens the test panel in your normal browser
rem  4. opens the game in its own Chrome window for TikTok LIVE Studio to capture
cd /d "%~dp0.."
where node >nul 2>nul || (echo Node.js isn't installed. Get it from https://nodejs.org and run this again. & pause & exit /b)
if not exist node_modules (echo First run: installing... & call npm install)
start "Gaz server - keep this open" cmd /k "npm start"
timeout /t 4 /nobreak >nul
start "" http://localhost:3737/panel
call "%~dp0open-game-window.bat"
echo.
echo Gaz is running. Next: in TikTok LIVE Studio add a Window capture of "Gaz the Gull's Pool",
echo turn on desktop audio, go live, and switch the panel from TEST to LIVE once the feed looks right.
timeout /t 15
