# Aurora Post — Fjord Mail Run

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/k1ubbh0ppers/aurora-post-fjord-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/k1ubbh0ppers/aurora-post-fjord-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

You are the night post pilot for a string of fjord villages that the road
never reached. Eight mail routes run from Brattvik dawn patrols to the
Longest Night Run under a full aurora. Thread the gold rings, drop parcels
into glowing harbour circles, photograph survey points for the chart office,
then put the aeroplane down on a short lit strip with the wind doing its best
to help you miss.

## Flying

- **Pitch / bank** — W/S and A/D, arrow keys, or drag the mouse
- **Throttle** — R/F or Shift/Ctrl
- **SPACE** — context action: parcel drop over a teal circle, shutter over a
  violet photo point
- **B** flaps (up / takeoff / landing), **G** gear, **P** pause, **M** mute

The flight model is honest about energy: climb bleeds speed, steep banks
bleed more, and below stall speed the wing lets go and the nose drops.
Flaps lower the stall, gear and flaps add drag, fuel burns with throttle,
and ridge gusts shove you sideways on the high routes. Touchdown is judged
on sink rate and speed; a gear-up arrival ends the run and the grade.

## The fleet and the chart

Five aircraft with genuinely different numbers — the forgiving Fjord
Sparrow, the amphibian Skerry Gull, the fast Aurora Lynx, the heavy Olden
Ox, and the Glasswing Surveyor whose camera bay pays double for photos —
plus six paint schemes. Four regions (Inner Fjord, Outer Skerries, High
Passes, Aurora Reach) hold the eight routes, each with its own weather,
wind, strip length, par time and reward.

The cockpit carries speed and altitude tapes, an attitude ball, a compass
strip, engine/fuel/configuration readouts and a live fjord chart. Sound is
synthesised in WebAudio — engine, slipstream, ring chimes, parcel thumps,
camera shutter, stall warnings — with no audio files and no network calls.
Grades run S to D; eight honours and a persistent flight log live in
localStorage.

## Living systems

- **Shifting weather** — snow squalls, aurora surges and crosswind shifts
  roll down the fjord on a seeded timetable, forecast 22 seconds ahead on
  the MET card. Squalls shake the airframe and veil the view, surges make
  survey frames pay double, shifts veer the wind on final.
- **Ghost courier** — last season's best post pilot flies the same channel
  as a translucent orange rival, with a race strip in the HUD, a chart dot
  and a name tag in the world. Beat the ghost home for +350 pts and 120 kr.
- **Weighed cargo** — every parcel is weighed at the dock; a heavy rack
  raises stall speed, dulls climb and drinks fuel. Drops shed the heaviest
  parcel first, and fragile goods landed gently pay a bonus.
- **Tower radio** — met, tower and company calls queue on the RADIO 118.7
  strip: weather forecasts, halfway and final-stretch calls, ghost passes.
- **Hangar upgrades and daily contract** — kroner banked from delivered
  mail buy engine tune, long-range tank, slotted flaps and cargo rack
  (three levels each, persistent). One seeded daily contract a day twists
  a route — headwind, tight par, heavy rack or dark channel — for up to
  1.8x reward.

## Running it

Open `game/index.html` in a desktop browser, or serve the folder with any
static server. `?shot=1` to `?shot=4` pose the game at the moments in
`screenshots/`. The entry point `main.ts` packages `game/` and
`screenshots/` into a dossier for
[make.fun](https://make.fun/bounty/best-flight-game-20261219-1200):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Plain Canvas 2D and ES modules, no libraries, works fully offline.
