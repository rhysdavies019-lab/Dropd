# Gaz cam poses

Pose images for `character.mode: "sprites"` (game.config.json). The game brings them to life itself:
breathing, head sway, blinks, beak flaps in time with what he says, squash-and-stretch and a cross-fade
between poses, feathers when he rages and confetti when he celebrates.

`idle.png` is Gaz cut out of `reference/gaz-3d-reference.jpg` (his mic and mug are in the picture, so the Gaz cam hides its own; see `character.sprites.hideDeskProps`). It's a wave with the beak open, so until more poses arrive he stays in that pose, with breathing, sway and bounce. Without `idle_talk.png` and `idle_blink.png` his beak and eyes don't move. If `idle.png` is removed, the Gaz cam uses the illustrated stand-in.

## Files

One image per state, named after the state:

| file | when |
|---|---|
| `idle.png` | **required.** Sitting at the desk, relaxed, looking at camera |
| `talk.png` | talking to camera |
| `read_chat.png` | leaning in, squinting at the monitor on the right |
| `laugh.png` | laughing at a funny message |
| `point.png` | pointing at camera, calling someone out |
| `shock.png` | wide-eyed disbelief (mess just landed) |
| `rage.png` | losing it (big mess, countdown ruined) |
| `celebrate.png` | wings up, pool's clean |
| `deadpan.png` | flat stare at a silly message |
| `dance.png` | countdown dance (falls back to celebrate) |
| `wave.png` | greeting new viewers (falls back to point) |
| `side_eye.png`, `facepalm.png`, `slump.png` | fall back to deadpan |
| `nod.png` | falls back to talk |

Optional extras per state, the same pose with one thing changed:

- `<state>_talk.png`: beak open (swapped in while he speaks), e.g. `idle_talk.png`, `talk_talk.png`
- `<state>_blink.png`: eyes shut, e.g. `idle_blink.png`

`.png`, `.webp` or `.jpg` all work. A missing state uses its fallback, then `idle`.

## Making them (Grok or similar)

- Start every pose from the same reference image (`reference/gaz-3d-reference.jpg`) so he stays on-model.
- **Transparent background**, Gaz only: no desk, monitor, mic or room (the Gaz cam draws those).
- Framed from about the waist up, the same size and position in every image, facing camera
  (read_chat turned towards the right of the picture, where his monitor is).
- Square or portrait, at least 1000 px tall. If your pictures come with a background, they can be cut out the same way `idle.png` was (rembg, u2net model).
- If he sits too big, small or off-centre in the cam, change `heightPct`, `xPct` and `bottomPct` in `character.sprites`.
- No food or snacks.
