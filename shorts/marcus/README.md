# Marcus

Episode 1 of the "Good morning. Drunk me has ruined my life." series. Cast and a still of all 18 shots, waiting for approval. Nothing is animated yet.

Look: simple 3D toys made of balls, tubes and blocks. The series' own idea: Drunk Me comes apart at the joints with neon in
the gaps, and Sober Me is held together with FRAGILE tape in the same places. Each head has its own shape.

- `src/toy.js`: the cast (`toy(who, pose)`), moods, props and the poses on the sheet. `apart: 0-1` opens Drunk Me's gaps.
- `src/shots.js`: the 18 shots: set, poses, camera and caption for each. `src/bed.js`: the bed seen from above. `src/studio.js`: renderer and lighting. `src/sculpt.js`: tubes and surface patches.
- `npm i`, then `node tools/cast.mjs cast.png` and `node tools/stills.mjs` (`--clean` leaves the captions off).
- The earlier flat stick-figure cast is in this folder's git history.
