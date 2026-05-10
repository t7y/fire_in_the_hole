# Boom Builder Popper Playground

A standalone browser prototype implementing `PRD.md`: a toy-like first-person 3D playground where players throw cartoon boom poppers, topple colorful destructible props, score combos, finish three levels, and unlock cosmetic skins.

## Run

Open `index.html` in a browser, or serve the folder locally:

```sh
python3 -m http.server 5173
```

Then visit `http://localhost:5173`.

## Implemented MVP Features

- First-person movement with WASD/arrow keys, mouse look, jump, sprint, pause, level bounds, and safe respawn.
- Hold-and-release boom popper throwing with charge meter, dotted arc preview, bounces, timed bursts, confetti, shockwaves, and silly audio.
- Three themed levels: Blocky Backyard, Cardboard Castle, and Treetop Tumble.
- Destructible toy blocks, cardboard towers, foam trees, crates, sugar crystals, piñata bonuses, fruit stars, bounce pads, and refill boxes.
- Score, combo timer, floating point feedback, level results, star ratings, best scores, and local progress persistence.
- Cosmetic unlocks for popper skins and trail effects using earned stars only.
- Settings for mouse sensitivity, music volume, sound effects volume, reduced motion, and camera shake.
- Parent-facing safety note and toy-like art/audio direction with no realistic weapons, harm, or purchases.

## Notes

The prototype is dependency-free and uses procedural canvas rendering plus lightweight arcade physics so it can run from static files.
