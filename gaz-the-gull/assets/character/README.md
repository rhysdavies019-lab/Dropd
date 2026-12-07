# Gaz the Gull: character rig

`gaz.svg` is the whole desk scene as one layered SVG (viewBox `0 0 1000 1150`).
I drew it by hand from `reference/gaz-reference.jpg` as a simpler, flat 2D cartoon:
bold outlines, flat colours, a few feather strokes and no grime. Nothing is cut from the JPG.

`public/js/gaz-rig.js` drives every part. The overlay loads the SVG inline, and the rig
rewrites each part's `transform` every frame from smoothed parameters plus procedural
layers (breathing, blinks, feather sway, flapping, talking).

* **Pivot**: `data-pivot="x y"` on each group, in the coordinate space of that group's parent.
* "Left" and "right" mean **screen** left/right, not Gaz's own left/right.
* Draw order runs back to front, as listed.

## Layers

| Layer id | Parent | Pivot | What it does |
|---|---|---|---|
| `corkboard` | root | 310 280 (rig rotates it at 310 40, the hanging point) | Wobbles when he slams the desk |
| `wanted-poster` | corkboard | 210 80 | Live: `wanted-name`, `wanted-title-1`, `wanted-title-2`, `wanted-reward` text |
| `sticky-notes` | corkboard | – | Live sticky notes are injected here (pin-on / fall-off animations) |
| `chair` | root | 600 980 | Rolls away and spins during `collapse` |
| `gaz` | root | 600 1000 | Whole-body transform: collapse fall, lean-in, seat dance |
| `torso` | gaz › gaz-back | 600 990 | Body + vest + badge; breathing scale |
| `vest`, `badge` | torso | badge 752 822 | Hi-vis vest, grey reflective stripes, "GAZ THE GULL" badge |
| `ruffle-body` | torso | – | Scruffy tufts, shown when dishevelled |
| `head` | torso | 600 680 (neck) | Nods, tilts, jitter |
| `headset-back` | head | 600 330 | Back ear cup (moves with `headset`) |
| `head-shape`, `tufts` (`tuft-1..3`) | head | – | Tufts 1 and 3 go missing in chaos |
| `headset` | head | 600 330 | Band, front cup (yellow lightning bolt), mic boom. Goes wonky in chaos |
| `mic` | headset | 760 530 | Mic boom |
| `head-feather` | head | 610 318 (root of crest) | Spring sway; stands vertical in meltdown |
| `crest-1` / `crest-2` / `crest-3` | head-feather | – | 2 and 3 go missing in chaos |
| `ruffle-head` | head | – | Messy head tufts when dishevelled |
| `face` | head | 575 480 | Slides sideways to turn the head (3/4 → facing camera) |
| `eye-l`, `eye-r` | face | 505 472 / 642 464 | Eye scale (snaps wide in disbelief) |
| `pupil-l`, `pupil-r` | eye | eye centre | Slide and shrink (clipped to the eye) |
| `lid-l-top`, `lid-r-top` | eye | eye top (505 431 / 642 419) | 0 = wide open, 0.5 = resting half-lidded, 1 = shut. Tilt = tired droop |
| `lid-l-bottom`, `lid-r-bottom` | eye | eye bottom (505 513 / 642 509) | Rises for squints and smug looks |
| `brow-l`, `brow-r` | face | 505 420 / 642 406 | Height, tilt (angry ↔ tired), raise one for smug |
| `grin` | face | – | Smug cheek line (`happy`) |
| `sweat` | face | – | Sweat drop when stressed or in chaos |
| `beak` | face | 634 540 (beak base) | Turns with the head; droop |
| `mouth-inside`, `tongue` | beak | – | Path rebuilt every frame from the jaw angle so nothing peeks out when closed |
| `beak-bottom` | beak | 640 572 (hinge) | Opens: talking, hanging open, screaming |
| `beak-top` | beak | 634 540 | Upper mandible, nostril, smudges, droopy mouth corner |
| `desk` | root | 500 1050 | Jolts on a slam |
| `crumbs` | desk | – | |
| `can` | root | 190 1044 (bottom-right corner) | VOLT can; tips over onto the desk |
| `chip-tray` | root | 550 1060 | Blue tray |
| `chips` › `chip-0` … `chip-11` | chip-tray | each chip's centre | Individual chips: eaten one at a time, fly off in meltdown, refill when calm |
| `spill` | root | – | Lime puddle when the can is down |
| `duck` | root | 905 1046 (base) | Bounces with squash and stretch |
| `gaz-front-clip` › `gaz-front` | root | same as `gaz` | Front layer so the wings rest *on* the desk; clipped while he climbs back up |
| `wing-l-root`, `wing-r-root` | gaz-front | – | Placed every frame at the torso's shoulders (400 740 / 820 740) |
| `wing-l`, `wing-r` | wing root | 0 0 (shoulder) | Upper wing (drawn hanging straight down) |
| `wing-l-fore`, `wing-r-fore` | wing | 0 140 (elbow) | Forearm and black-tipped primaries (hand) |
| `fx` | root | – | Particles: flying feathers, flying chips |

## Named wing poses (`WING_POSES` in gaz-rig.js)

Each pose is `[shoulder°, forearm°]` per wing: `rest`, `headGrab` (disbelief), `flapOut`, `raised`,
`slam`, `pumpUp`, `pumpDown`, `grip` (hanging on to the desk edge). The salute and chip steal
are posed inline.

## Rig parameters

Every number below is smoothed toward a target, or tweened for exact timing.

`gazX gazY gazRot gazScale · bodyRot bodyY · headX headY headRot turn · featherStand ·
jaw beakDroop · lidTop lidBot lidDroop eyeScale · pupilX pupilY pupilScale ·
browY browDroop browRaiseL browRaiseR · wlS wlF wrS wrF wlX wlY wrX wrY ·
headsetRot headsetX headsetY · chairX chairRot · canTip spill · duckY duckSquash duckRot ·
grin sweat ruffle · deskY boardRot`

Resting values are the tired face: `lidTop 0.5`, slightly drooped lids and brows, and pupils low and toward the game.

## Animation states

`idle`, `talking`, `nod`, `side_eye`, `freeze`, `disbelief`, `meltdown`, `stare`, `collapse`, `salute`,
`celebrate`, `happy`, `reading_chat`, `eat_chip`, `settle`. Every state is interruptible. `settle`
brings the eyes back to half-lidded slowly.

## Editing the art

Keep the ids and the parent/child nesting. Shapes inside a group can be redrawn freely.
If you move a joint, update its `data-pivot` and the matching number in `gaz-rig.js`.
Pivots used in code: `apply()` and `worldMatrices()`.
Open `http://localhost:3737/viewer` to try every state on its own.
