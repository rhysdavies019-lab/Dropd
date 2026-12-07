@echo off
rem Opens the game in its own Chrome window for TikTok LIVE Studio to capture.
rem  - app mode: no tabs or address bar, just the game
rem  - 1080x1920 if your screen is big enough (Windows shrinks it to fit otherwise; the game scales to fit)
rem  - keeps running at full speed when it's behind other windows (Chrome normally slows covered windows down)
rem  - sound starts without a click
rem  - a separate Chrome profile, so these settings never touch your normal browser
rem Start the server first (npm start).
start "" chrome --app=http://localhost:3737/game --window-size=1080,1920 --window-position=0,0 --user-data-dir="%LOCALAPPDATA%\GazGameWindow" --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --no-first-run --no-default-browser-check
