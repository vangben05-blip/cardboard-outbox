# The bear who joined the army (Wojtek)

69.2 s stick-figure short, 1080x1920 at 30 fps. Drawn and animated in code (three.js + Remotion).

- `src/stage.js`: shared stage (sets, moods, camera, soft heads, blinking); `src/scene.js`: `SHOTS`, sets and acting
- `src/bear.js`: Wojtek as cub, soldier and old bear; `src/stick.js`: the cast; `src/physics.js`: falls, throws, bounces
- `tools/audio.py`: original march and effects (bear, ship, guns, scream and crowd are ElevenLabs clips in `tools/sfx/`); `tools/render.sh`: full render

Build: `npm ci`, `python3 tools/audio.py public/voice.wav public/mix.wav`, then `CHROME=/path/to/chrome-headless-shell bash tools/render.sh`

## Facts and where accounts differ
Solid: Polish soldiers got the orphaned cub in Iran in 1942; milk from an old vodka bottle; wrestling, saluting, beer and cigarettes; enrolled as a
private in the 22nd Artillery Supply Company so he could sail to Italy; promoted to corporal; company badge of a bear with a shell; lived at
Edinburgh Zoo after the war, where old comrades visited and spoke Polish to him; died in 1963.
Less certain: exactly what was traded for him, the thief story, and how much he carried at Monte Cassino (the script says "the story goes" and "they say").
