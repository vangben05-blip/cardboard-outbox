# Orbit demo

12 s, no sound. The camera swings round flat 2D characters in a lit 3D world: sunset, lantern, searchlight.

- `src/world.js`: orbit camera, cards that face the camera, light and shade on the cards, reflections, water, light beam
- `src/surface.js`: sand, cloth, paint, wood, rock, rust and leaf textures made in code
- `src/post.js`: ink lines, contact shadows, blur, glow
- `src/scene.js`: the set, the shots and the acting. `src/stick.js` is the soldier-bear cast plus a back view for the thief.

Build: `npm install`, then `CHROME=/path/to/chrome-headless-shell bash tools/render.sh`
