# Gaz the Gull's Pool

A first-person 3D TikTok LIVE game. You see through the eyes of **Gaz the Gull**, a cartoon seagull
who mops out drained swimming pools at sunset, while his desk cam reacts in the corner.
Viewers will be able to mess the pool up (Team Chaos) or help him (Team Gaz) with gifts.

Built in phases. **Phase 1 (this build): maps and mopping.**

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
- **A full clean takes about 8–10 minutes** with no gifts.
- **Graphics:** toon shading and ink outlines, long sunset shadows, soft bloom, a warm colour grade with a vignette, light shafts with drifting dust, a slowly turning sky and a shimmering sea.

## Test panel

- **Mess:** paint any mess type, or drop any rubbish ("near Gaz" puts it in front of him).
- **Round:** win now, new round (next map), restart session, clear floor, dirty everything, and a game speed slider for testing.
- **Gaz (first person):** mopping / stop and idle / reading chat (slow), look around, a skill slider (sloppy ↔ pro), and an overview camera.
- **Gaz cam:** every desk-cam reaction and mood.
- **Gifts, viewers and chat:** placeholders until Phase 2.

## Tuning

Everything is in `config/game.config.json`. The server reloads it when you save.

- `maps`: the map rotation, plus per-map pool size.
- `player`: skill, speeds, mop size and strength, how sloppy he is.
- `player.mopAdvance`: has the biggest effect on how long a clean takes.
- `dirt`: how much mess and rubbish each round adds.
- `rounds.winAtPct`: how clean counts as done.
- `graphics`: bloom glow, sunset shadows, colour grade, anti-aliasing (`msaa`) and outlines. If your PC struggles, turn them off in that order, or drop `pixelRatio` to 0.75.
- `facecam`: Gaz cam corner and size; `aiTag` shows or hides the "AI CHARACTER" badge.

## Keys

Copy `.env.example` to `.env`. Phase 1 needs no keys. TikTok, Claude and voice keys are used from Phase 3 and 4.
