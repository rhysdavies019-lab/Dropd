#!/bin/bash
# Opens the game in its own Chrome window for TikTok LIVE Studio to capture (macOS).
#  - app mode: no tabs or address bar, just the game
#  - 1080x1920 if your screen is big enough (macOS shrinks it to fit otherwise; the game scales to fit)
#  - keeps running at full speed when it's behind other windows
#  - sound starts without a click
#  - a separate Chrome profile, so these settings never touch your normal browser
# Start the server first (npm start). Double-click this file to run it.
open -na "Google Chrome" --args --app=http://localhost:3737/game --window-size=1080,1920 --window-position=0,0 \
  --user-data-dir="$HOME/Library/Application Support/GazGameWindow" \
  --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling \
  --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --no-first-run --no-default-browser-check
