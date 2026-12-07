# Gaz the Gull's Pool

A first-person 3D TikTok LIVE game. You see through the eyes of **Gaz the Gull**, a cartoon seagull
who mops out drained swimming pools at sunset, while his desk cam reacts in the corner.
Viewers mess the pool up (Team Chaos) or help him (Team Gaz) with gifts.

Built in phases. **Phase 1: maps and mopping. Phase 2: gifts, effects, reactions, teams. Phase 3: the live TikTok connection. This build adds the end-of-round drama, the exact gift rules with the Galaxy save window, real TikTok gift icons, big-gift dance parties, song clips and Gaz's voice.**

**First live? Jump to [Going live for the first time](#going-live-for-the-first-time).**

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
cd gaz-the-gull
```

```bash
npm install
```

```bash
npm start
```

Then open:

- **Game:** http://localhost:3737/game. This is the 1080x1920 window TikTok LIVE Studio captures.
- **Test panel:** http://localhost:3737/panel. Open it in a separate window.
- **Character viewer:** http://localhost:3737/viewer. Gaz's desk-cam rig, every state.

Click once inside the game window to turn sound on. TikTok LIVE Studio and OBS allow autoplay, so they don't need the click.

## What Phase 1 does

- **Three sunset maps, in rotation:**
  - Sunset Leisure Centre: indoor, with a huge window wall and light shafts.
  - Rooftop Lido: a city skyline and string lights.
  - Palm Beach Lido: the sea, palms and beach huts.
- **Every map is a drained pool** with:
  - a shallow end with steps, and a sloped floor into the deep end;
  - diving boards and lane markings;
  - a lifeguard chair, a vending machine and a changing-room corridor.
- **Each map starts 100% dirty.** Grime covers the whole floor, with mud, slime, footprints, spilled drinks, crumbs and seaweed on top.
- **Cans, rubber ducks, a boot and a traffic cone** get shoved into the bins with the mop.
- **Gaz drives a rotary floor scrubber** with a T-bar handle. The spinning brush cleans round paths with foamy edges and a wet shine, with soap bubbles and sparkles as patches come clean.
- **A big "DIRT LEFT" counter** in the middle of the screen: a rolling dirt number (about 1,000,000 at the start) with the % left under it, and a "+12,400 / NAME" pop when mess is added. When it hits 0 you get a celebration and confetti, then he moves on to the next map.
- **Gaz plays like a person:**
  - walks to a dirty patch and mops with back-and-forth strokes;
  - misses bits and goes back;
  - sometimes strolls past mess;
  - stops to stare at big messes;
  - glances at random things in the room.
- **Session counters:** rounds won, m² mopped and items binned.
- **A full clean takes about 25–30 minutes** with no gifts.
- **Graphics:** toon shading and ink outlines, long sunset shadows, soft bloom, a warm colour grade with a vignette, light shafts with drifting dust, a slowly turning sky and a shimmering sea.

## What Phase 2 adds

Each gift runs an effect, and **every effect makes Gaz react**:

- his first-person body stops scrubbing and does a move (glance, double take, head shake, slump, facepalm, rage-shake, lets go of the scrubber, falls over, fist pump, happy bounce);
- the desk cam plays a matching reaction at the same time.

Reactions come from a shuffle bag per team and tier, so the same one doesn't repeat until the others have played.

**Team Chaos** (makes mess, aimed at floor he's already cleaned so the damage shows):

| Tier | Effects |
|---|---|
| small | muddy footprints walk across the floor · crumbs plus cans dropped in |
| medium | seagull gang flies over and splats · bucket of slime tipped out · soggy scrubber for 20 s (weak, drips, smears) |
| big | sewage leak spreads · mud cannon fires an arc of mud balls · Gaz slips and falls (camera tumbles) · lights flicker and mess sneaks in during blackouts |
| huge | storm (rain, lightning, wind blows rubbish and leaves everywhere) · pool partly refills with green water, leaves algae when it drains · giant rubber duck crashes in and splats everything |

**Team Gaz** (helps):

| Tier | Effects |
|---|---|
| small | speed boost |
| medium | super scrubber for 20 s (bigger, stronger, glowing) · auto-bin: rubbish flies into the bins |
| big | ride-on scrubber for 15 s |
| huge | power wash: a jet blasts clean a huge area |

**Viewers:**

- **Likes** fill a meter; when it's full Gaz gets a small speed boost.
- **Follows** add a rubber duckling that waddles after Gaz (cosmetic).
- **Chat** makes Gaz glance at the corner and slow down for a moment while he reads.

**How it plays out:**

- **Combos:** the same viewer repeating the same gift within 10 s builds a combo. At 5, 20 and 60 it jumps a tier, to a bigger effect and a bigger reaction.
- **Nothing is lost:** every event joins a queue. Big gifts go first, events are spaced out so each can be seen, and effects stack. If the game window is reloading, the server holds events until it's back.
- **Mood:** chaos gifts wind Gaz up (calm → stressed → chaos) and make his scrubbing sloppier. Help and quiet calm him down.

**Scores on screen:**

- **Team Chaos vs Team Gaz tug bar**, scored by the dirt units each team added or removed with gifts. Set `teams.scoreBy` to `coins` to score by coins sent instead.
- **Per-gifter wreck counter:** each viewer's chaos gifts are credited with the dirt they actually added.
  - The counter pops `+12,345 NAME` (red); Team Gaz gets `-8,000 NAME` (green).
  - The top 3 wreckers show on a MOST WANTED board.
  - The top wrecker's name goes on the WANTED poster on Gaz's corkboard.
- **Name labels and cards:** the sender's name floats over the spot where their mess lands, and a small card pops up for each gift.

**Gift list overlay: OFF by default.** TikTok can restrict gifts on streams that show constant on-screen gift instructions. To use it, set `giftList.show` to `true`, then pick a mode:

- `rotate`: one gift at a time;
- `scroll`: a slow ticker;
- `static`: the full list.

## What Phase 3 adds: the live TikTok connection

The server connects to your TikTok LIVE by username (`TIKTOK_USERNAME` in `.env`). It's **read-only**: it never sends anything to TikTok. It opens its own connection, so TikFinity keeps working alongside it.

- **Two modes,** switched in the panel (saved in `config/tiktok.config.json`):
  - **TEST** (the default): every real gift, follow, like, comment and share is shown in the panel's TikTok feed and written to the session log, but **the game is left alone**.
  - **LIVE**: the same, and the events also go to the game.
- **Gift names are matched** to `gifts.config.json`: exact names first, then ignoring capitals, spaces and punctuation. You can also add `"id": 5655` or `"aliases": ["..."]` to a gift.
- **Unknown gifts** fall back to their coin value's tier (using `unmapped`). They're flagged orange in the feed and collected in `data/unknown-gifts.json`, with the name, coin value, gift id and how often they were sent, so you can add them.
- **Gift streaks:** Gaz reacts as soon as a streak starts. The rest of the streak reaches the game in batches about every second, which builds a combo, and shows as one updating line in the feed.
- **Auto-reconnect:**
  - If the connection drops, it tries again after 5 s, then waits longer each time, up to 2 minutes.
  - While you're not live, it checks every 30 s.
  - It doesn't replay old messages after reconnecting.
- **The connection status is shown in the panel only,** never in the game window or on stream:
  - green: connected;
  - amber: connecting or reconnecting;
  - grey: waiting for you to go live;
  - red: off.
- **Session log:** one CSV per LIVE in `data/sessions/`, which opens in Excel or Google Sheets.
  - Every event gets a row: time, type, sender, gift, count, coins and the running coin total for the session.
  - Reconnecting during the same LIVE keeps writing to the same file.
  - "new session log" in the panel starts a fresh one.
- **Testing without going live:** `TIKTOK_SIMULATE=1` in `.env` replaces TikTok with pretend viewers, including streaks and an unknown gift. Add `TIKTOK_SIMULATE_DROP=20` to drop the connection every 20 s and watch it reconnect.

## How Gaz cleans: lanes, like mowing a lawn

He splits the floor into sections: shallow end, slope, deep end, then a strip along each side wall. He finishes one section before walking to the nearest dirty one.

- **Lanes.** In each section he pushes the scrubber in straight lanes from wall to wall. Each lane overlaps the last by about 20%. At the end of a lane he does one smooth 180° turn and comes back down the next. The camera faces down the lane, with a small sway and a slight wobble in the line.
- **Missed strips.** Now and then he steps over too far and leaves a thin strip. At the end of the section he looks back and does short passes over what he missed. If a lot is still dirty, he does one full second pass with the lanes offset by half a lane.
- **Stubborn stains.** If a spot is still dirty after a lane goes over it, he stops and scrubs it back and forth, then rejoins the lane.
- **New gift mess.** He glances over. Big mess, he goes to deal with it now (finishing the lane first if it's nearly done). Small mess, he carries on and comes back later.
- **Rubbish.** Cans, ducks and the boot get pushed to a bin at the end of a lane, never in the middle of one.
- **Breathers.** Sometimes he stops at the end of a lane to look up, stretch, or glance at the camera.

All of it is tunable in the `cleaning` block of `game.config.json` (each setting is explained in `_notes`). To check the pattern, tick **show the lane plan on the floor** in the panel (best seen with Overview), or open `/game?lanes=1`. Turn it off before you go live.

## The end of the round

The last few percent are the most dramatic part of the stream (`public/js/game/hype.js`, settings in `hype`):

| Dirt left | What happens |
|---|---|
| **10%** | Gaz perks up and sits forward: "We might actually do this…". A small "NEARLY THERE" chip shows the %. |
| **5%** | He starts chair dancing, building music starts and gets tighter as it goes down. |
| **2%** | Full celebration: hype music, the room lights pulse, "DON'T. TOUCH. ANYTHING.". The cleaner speeds up a little and goes straight for the last patches. |
| **0%** | The countdown from 10 (slows at 3, drumroll). It must reach 0 for the round to count. |

**Ruining it.** Any mess from then on gets a record scratch and a reaction that scales with how close it was and how big the mess was:
- a small add around 5%: he freezes, slowly turns: "…Dave. Really.";
- a big add near 2%: full meltdown, screaming, feathers, desk slam, headset knocked sideways;
- under 1% or on the countdown: the **legendary** meltdown, once a round (falls off his chair, silence, climbs back, stares, explodes).

He names the offender, who goes on the WANTED poster. Repeat offenders escalate ("DAVE. AGAIN?!"). Lines and sequences come from shuffle bags, so they don't repeat.

**Winning.** Confetti, victory music, Gaz celebrates and thanks the Team Gaz helpers by name, then a round summary card (time, dirt scrubbed, mess from chat, countdowns ruined, resets, saves, Team Gaz MVPs, most wanted) and the next map.

## Gift rules

Set in `config/gifts.config.json`. Gift names must match TikTok's exact names.

| Event | What it does |
|---|---|
| Follow | +100 dirt |
| Cowboy Hat | +5,000 dirt (Team Chaos) |
| Boxing Gloves | +25,000 dirt (Team Chaos) |
| Corgi | −50,000 dirt (Team Gaz) |
| Galaxy | Full reset, with a save window (Team Chaos) |
| `SAVE_GIFT` | Saves the pool during a reset window (Team Gaz). **Rename this to the real gift's name.** |

The amounts change the DIRT LEFT number and paint (or clean) a matching area of floor. Gifts not in the file still work (by coin value) and are logged in the panel feed and in `data/unknown-gifts.json`, so you can see their exact names.

**The Galaxy save window.** The screen dims, an alarm goes off, "{NAME} IS RESETTING THE POOL!", Gaz panics, and a 10-second "SAVE THE POOL!" countdown runs with the hero music. While it's open, the gift line on screen shows just "Send [save gift] to save the pool", with the gift's icon. Gaz never says it.
- A save gift in time: cancelled, "SAVED BY {HERO}!", Gaz celebrates the hero by name, and the hero gets the HERO plaque on the wall for the session.
- No save: the pool goes back to 100% dirty in the dark, ultimate meltdown, a big red "RESET BY {NAME}" banner and the counter rolls back up. A reset during the countdown gets its own even bigger sequence.
- Another Galaxy during the window adds 5 seconds; one save cancels them all.

## Big gifts: dance parties

Big Team Gaz gifts (and huge Team Chaos ones) set off a dance party on the Gaz cam: confetti, disco lights, Gaz boogies and spins and shouts the sender out. Team Chaos gets a furious "stress dance" instead. Which tiers do it and the cooldown are in `hype.partyTiers` / `hype.partyCooldown`. Tiers come from the coin values in `gifts.config.json`.

## Music and song clips

All the music is made live in code, so it works with no files. You can swap in your own songs for any moment in `audio` (`game.config.json`): put the file in `assets/audio/`, set `file`, and set `start` / `end` to the exact seconds of the bit you want (the drop, the chorus). Only that part plays, faded in and out.

| Clip | When |
|---|---|
| `hype` | 2% left and the countdown (loops) |
| `win` | the win party |
| `party` / `chaosParty` | big-gift dance parties |
| `bigClean` | a clean gift that takes off a lot |
| `saved` | someone saved the pool |
| `heroTrack` | the Galaxy save window (`heroTrackStart` / `heroTrackEnd`, loops if the window is extended) |

The panel has a button for each clip to check the timing. Audio files are never committed. **Only use music you have the rights to play on stream:** TikTok can mute or end a LIVE over copyrighted music.

## The Gaz cam: Gaz the streamer

The Gaz cam is a streamer's facecam, 40% of the screen width, in a webcam frame. Gaz sits at his streaming desk: podcast mic on a boom arm, headset, RGB-lit room, a neon LIVE sign, the WANTED poster, a GAZ THE GULL mug, a lightning-bolt mouse mat, and a monitor showing the real live chat. The AI CHARACTER tag stays on.

**What he does** (`public/js/character/streamer.js`):

- **Reads chat.** In LIVE mode, real TikTok comments appear on his monitor. Every 7 to 14 seconds he leans in and squints at one (it lights up on the monitor), then turns to camera and answers it by name:
  - laughs at funny messages;
  - deadpan stare at silly ones;
  - points at the camera when someone calls him out;
  - answers questions.
  
  If someone asks whether he's real, he says honestly that he's an AI character.
- **Greets in batches.** About every 25 seconds he welcomes everyone who joined or followed since the last greeting ("Welcome in Dave, Sue and 3 more").
- **Gets annoyed.**
  - Mess landing gets a line to go with the reaction ("I literally JUST cleaned there!").
  - Like spam gets a moan ("Stop tapping the screen, you're smudging my pool").
  - The countdown breaking gets the full meltdown.
- **Fills the quiet.** If nothing happens for 60 seconds, he starts something himself: moaning about the pool, asking chat a question, or a running bit.
- **Like reminders.** Every 6 to 10 minutes (skipped if likes are already pouring in) he jokes about liking the LIVE. Likes only (`character.streamer.likeReminders`).
- **Never begs for gifts.** He never asks for gifts or coins and never explains what gifts do. Any line that does is blocked (`isBegging` in `lines.js`).
- **Still plays.** While he reads chat, the first-person mopping slows down. Gift reactions take priority over chat.

His lines are in `public/js/character/lines.js` (and `hype.js` for the end of the round). Settings are in `character.streamer`.

**His voice** is the browser's free built-in voice (`public/js/character/voice.js`, settings in `voice`), so it costs nothing:
- **Which voice.** `voice.browser.voice` is part of a voice name (default "UK English Male"). If it isn't there he tries Google UK English Male, Microsoft Ryan, Microsoft George, any en-GB male voice, then any English voice.
- **Voice picker.** The panel's **Gaz's voice** box lists every voice the game window has. Pick one, set pitch and rate, and press **preview a Gaz line** in any emotion. Changing the voice or letting go of a slider saves it to `game.config.json`.
- **Emotions.** Every line has one: chill, muttering (lower, slower, quieter), outraged (higher, faster, louder), hype (fast, higher), smug (slower, a bit lower), deadpan (flat, slow). It comes from the reaction: small mess mutters, big mess is outraged, help is hype, "…Dave. Really." is deadpan. Tune them in `voice.emotions`.
- **Less robotic.** Long lines are cut into short phrases with tiny pauses (a longer beat after "…"). Now and then he adds a filler ("Right…", "Oh come ON!", "mate"; `voice.fillers`). A gull caw comes before a rage line and a sigh before a deadpan one (`voice.sfx`).
- **His face follows.** Each line plays a matching pose and a cartoon emote pops up by his head: an anger mark when he's outraged, sparkles for hype, a "…" bubble for deadpan, a grumble cloud when he mutters, "HEH." when he's smug. The beak flaps from the start to the end of each phrase.
- **On stream.** Speech plays through the computer's speakers (the default output device), which LIVE Studio's **desktop audio** picks up. A window-only audio capture won't hear it. Game music ducks while he talks (`voice.duckMusic`).
- **If speech fails** (no voices, blocked, stuck), he shows the subtitle only and the panel log says why. Normal Chrome only allows speech after a click in the window; the game-window script allows it straight away.
- The paid ElevenLabs voice is still there but stays off unless both `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` are in `.env`.

**How he's drawn**: `character.mode` in `game.config.json`:

- `"sprites"` (default): pose images in `assets/character/poses/`, one per state. The poses README lists the file names and the optional beak-open and blink frames. The game animates them itself: breathing, head sway, blinks, beak in time with speech, squash-and-stretch and a cross-fade between poses, feathers when he rages, confetti when he celebrates. `idle.png` is already there: Gaz cut out of your reference picture (`reference/gaz-3d-reference.jpg`). Add the other poses (and `_talk` / `_blink` frames so his beak and eyes move) and they're used automatically. If there's no `idle.png`, it uses the illustrated stand-in.
- `"model"`: a rigged 3D Gaz in `assets/character/gaz.glb`, rendered with three.js in the Gaz cam with its own camera, a warm key light and the blue monitor glow. Animation clips are played by state name and cross-fade. A missing clip falls back to idle. The jaw/beak bone opens with his voice. Camera framing and the jaw bone name are in `character.model`.
- `"standin"`: the illustrated SVG.

Every mode uses the same states: `idle, talk, read_chat, laugh, point, shock, rage, celebrate, deadpan`, plus `dance, wave, side_eye, facepalm, slump, nod`, which fall back to one of the core nine. So nothing else in the game cares which mode is on. To see every state, open `/viewer`: it has a button per state, moods, a speech test, chat, and the streamer brain (joins, follow, like spam, quiet, countdown, ruining it on 2). `reference/gazcam-states.png` is a contact sheet of every state.

## Streaming it with TikTok LIVE Studio

1. **Start the server** (`npm start`) and check the panel's TikTok dot. It turns green once you're live, or grey while it waits for you.
2. **Open the game window** by double-clicking `scripts/open-game-window.bat` (Windows) or `scripts/open-game-window.command` (macOS). This opens the game in its own Chrome window:
   - **No tabs or address bar.**
   - **1080x1920** if your screen is big enough.
   - **Keeps running at full speed behind other windows.** Normal Chrome slows covered windows down.
   - **Sound starts without a click.**
   - **Uses a separate Chrome profile,** so your normal browser isn't affected.
3. **In LIVE Studio,** choose the portrait (vertical) layout, then **Add source → Window capture** and pick the Chrome window titled "Gaz the Gull's Pool".
4. **Fit it to the canvas.** Right-click the source → fit/stretch to screen (or drag the corners) so it fills the vertical canvas. The game is exactly 9:16, so nothing is cropped.
5. **Resolution:**
   - In LIVE Studio's settings, set the output to 1080x1920 (or 720x1280 if your upload is slow).
   - The game always draws at 1080x1920 and scales to the window. A window smaller than 1080x1920 (on a 1080p screen it's about 608x1080) is captured at that smaller size and scaled up, which is slightly softer.
   - For full sharpness: a monitor turned to portrait, a 1440p or 4K screen, or Windows display scaling at 100%.
6. **Audio:**
   - In LIVE Studio's audio settings, turn on desktop / system audio so the game's sounds and Gaz's voice go out.
   - Turn off notification sounds and close music players, or they'll be on stream too.
   - If your version has an audio option on the window source itself, use that instead, so only the game is heard.
   - Keep your mic on its own channel.
7. **Keep it running:**
   - Don't minimise the game window. A covered window is fine, but a minimised one stops drawing on some PCs.
   - Put the panel on another screen, or behind LIVE Studio.
8. **Test first:**
   - Do a short private or test LIVE with the panel in **TEST** mode and check the gifts, follows, likes and comments in the feed.
   - Then switch to **LIVE** mode.

## Test panel

- **Mess:** paint any mess type, or drop any rubbish ("near Gaz" puts it in front of him).
- **Round:** jump to each end-of-round stage (10%, 5%, 2%, under 1%), small / big mess (as the Viewer name or as Dave), Galaxy reset, save gift, Galaxy saved at 3 s, Galaxy with no save, Galaxy during the countdown, a button per song clip, start the countdown, win now (skip the countdown), new round (next map), restart session, clear floor, dirty everything, and a game speed slider for testing.
- **Gaz (first person):** mopping / stop and idle / reading chat (slow), look around, a skill slider (sloppy ↔ pro), and an overview camera.
- **Gaz cam:** every Gaz cam state and mood.
- **Viewer:** the name test events come from (or a random name each click).
- **Gifts:** every gift in `gifts.config.json`, plus x5 / x20 / x60 streaks and a "gift storm" (12 random gifts at once).
- **Effects:** every effect for both teams and all tiers, triggered directly.
- **Viewers:** follow (+100 mud), viewer joins, likes, share, preset chat messages and your own.
- **TikTok LIVE:** the connection status dot, connect/disconnect, a username box, the TEST/LIVE switch, session totals and top gifters, and a live feed of every TikTok event (with filters). Lines marked "→ game" went to the game.
- **Teams & wreckers:** live scores, the most wanted list, Gaz's mood, the queue and running effects, and a reset button.

## Tuning

Everything is in `config/game.config.json`. The server reloads it when you save.

- `maps`: the map rotation, plus per-map pool size.
- `player`: skill, speeds, mop size and strength, how sloppy he is.
- `player.mopAdvance`: has the biggest effect on how long a clean takes.
- `dirt`: how much mess and rubbish each round adds.
- `rounds.winAtPct`: how clean counts as done.
- `graphics`: bloom glow, sunset shadows, colour grade, anti-aliasing (`msaa`) and outlines. If your PC struggles, turn them off in that order, or drop `pixelRatio` to 0.75.
- `facecam`: Gaz cam corner, size (`widthPct`, `heightRatio`); `aiTag` shows or hides the "AI CHARACTER" badge.
- `character`: how Gaz is drawn (`mode`) and the streamer brain's timings.
- `cleaning`: the lane pattern and his human touches.
- `rounds.countdown`: the win countdown.

Gifts are in `config/gifts.config.json`, which also reloads on save:

- `gifts`: each gift's team and effect; `tier` overrides the coin-based tier.
- `tiers`: the coin thresholds for small, medium, big and huge.
- `unmapped`: what gifts not on the list do.
- `combo`: the combo window and tier jumps.
- `effects`: the length and strength of each effect.
- `likes`, `follows`, `chat`: the likes meter, follow mud and ducklings, and chat reading.
- `teams`, `wreckers`, `labels`: the tug bar, the most wanted board and the WANTED poster, and the name labels and gift cards.
- `giftList`: the gift list overlay (off by default).

The TikTok connection is in `config/tiktok.config.json`: `mode` (test / live), `autoConnect`, the reconnect timings, which event types reach the game in live mode, and whether likes show in the panel feed.

## Gift icons

The real TikTok gift pictures show on the gift pop-up cards, in the gift list and on the save line. When the server connects to your LIVE it reads the room's gift list and downloads the icons for your gifts; any other gift's icon is downloaded the first time someone sends it. They're kept in `data/gift-icons/` (not committed). To use your own picture for a gift, put it in `assets/gift-icons/` named exactly like the gift (`Corgi.png`).

## Going live for the first time

**Shortcut:** double-click `scripts/start-gaz.bat` (Windows) or `scripts/start-gaz.command` (macOS). It installs everything the first time, starts the server, and opens the panel and the game window. Then do steps 5 to 9.

1. **Install and set up.** `npm install`, copy `.env.example` to `.env`, Your username (`itsgazthegull`) is already in `config/tiktok.config.json`; `TIKTOK_USERNAME` in `.env` overrides it. Gaz's voice is free and needs no keys.
2. **Gift names.** In `config/gifts.config.json`, rename `SAVE_GIFT` to the exact name of your save gift. Check the others are spelled as TikTok spells them.
3. **Music (optional).** Drop your files in `assets/audio/` and set the clips in `game.config.json` → `audio` (and `heroTrack`). Use the panel's clip buttons to check the timing.
4. **Start it.** `npm start`, open the game window, then in the panel's **Gaz's voice** box pick his voice and press preview. You should hear him through your speakers.
5. **Rehearse with the panel** (http://localhost:3737/panel): stage buttons, small/big mess as Dave, Galaxy then save at 3 s, Galaxy with no save, a Corgi, a big gift for the dance party, and the win. Check you can hear Gaz.
6. **Open the game window** with `scripts/open-game-window.bat` / `.command` and add it to TikTok LIVE Studio (see [Streaming it](#streaming-it-with-tiktok-live-studio)). Turn on desktop audio.
7. **Go live in TEST mode first.** The panel's TikTok dot goes green; send yourself a gift, follow and comment from another account and check they appear in the feed with the right names (unknown gifts are flagged in yellow). Icons download now.
8. **Switch the panel to LIVE.** Events now reach the game. Untick "show the lane plan" and keep the speed slider at 1x.
9. **During the stream** keep the panel open on another screen: it shows every event, unknown gift names and connection drops (it reconnects on its own).

## Keys

Copy `.env.example` to `.env`. Your TikTok username is in `config/tiktok.config.json` (`TIKTOK_USERNAME` overrides it); `TIKTOK_SIGN_API_KEY` is optional. Gaz's voice is the free browser one; the optional paid ElevenLabs voice needs both `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID`. `.env` is never committed.
