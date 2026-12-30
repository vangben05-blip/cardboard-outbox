# The baboon who ran the trains (Jack the signalman)

Stick-figure short, 1080x1920 at 30 fps, about 63 s. Drawn and animated in code (three.js + Remotion).

Status: script locked, stills stage. Not made yet: voice, real word timings, music and effects, full render.
`src/words.json` holds estimated timings, and `tools/render.sh` still has another short's frame count.

- `src/scene.js`: `PLAN` (36 shots), sets and acting; `src/stage.js`: shared stage; `src/post.js`: ink and focus passes
- `src/jack.js`: Jack; `src/stick.js`: the cast, with lopsided heads (`HEAD`) and bodies (`BODY`)
- `src/real.js`: the main prop of each shot, with realistic materials and shadows and no ink outline; everything else stays flat
- `tools/stills.sh OUT SHARE`: one still per shot; `tools/sheet.sh`: contact sheet; `tools/cast.mjs`: cast sheet

Stills need `CHROME=/path/to/chrome-headless-shell` and any `public/mix.wav`.

## Facts and where accounts differ
Checked against search summaries only, not the original sources: James "Jumper" Wide lost both legs in a railway accident and worked signals at
Uitenhage, South Africa, in the 1880s; he bought a baboon, Jack, at a market where it was leading oxen; Jack pushed his trolley, carried the
coal key and worked the levers by whistle count; a passenger complained, officials tested him and put him on the payroll at 20 cents a day and
half a bottle of beer a week; nine years' work without a recorded mistake.
Invented for the pictures: how the passenger looked and reacted, the officials' faces, the interview and the HIRED sign.
