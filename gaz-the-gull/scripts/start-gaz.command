#!/bin/bash
# ONE DOUBLE-CLICK TO GO LIVE-READY (macOS): installs the first time, starts the server,
# opens the test panel and the game window for TikTok LIVE Studio.
cd "$(dirname "$0")/.." || exit 1
command -v node >/dev/null || { echo "Node.js isn't installed. Get it from https://nodejs.org and run this again."; read -r; exit 1; }
[ -d node_modules ] || { echo "First run: installing..."; npm install; }
npm start &
SERVER=$!
sleep 4
open http://localhost:3737/panel
"$(dirname "$0")/open-game-window.command"
echo
echo "Gaz is running (close this window to stop the server)."
echo "Next: in TikTok LIVE Studio add a Window capture of \"Gaz the Gull's Pool\", turn on desktop audio,"
echo "go live, and switch the panel from TEST to LIVE once the feed looks right."
wait $SERVER
