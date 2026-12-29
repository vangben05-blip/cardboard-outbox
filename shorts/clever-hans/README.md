# The horse that did math (Clever Hans, Berlin 1904)

63.6 s stick-figure short, 1080x1920 at 30 fps. Drawn and animated in code (three.js + Remotion).

- `src/stage.js`: shared stage (sets, moods, camera, soft heads, blinking); `src/scene.js`: `SHOTS`, sets and acting
- `src/horse.js`: Hans; `src/stick.js`: the cast; `src/physics.js`: falls, throws, bounces
- `tools/audio.py`: original polka and effects (horse, hoof and crowd are ElevenLabs clips in `tools/sfx/`); `tools/render.sh`: full render

Build: `npm ci`, `python3 tools/audio.py public/voice.wav public/mix.wav`, then `CHROME=/path/to/chrome-headless-shell bash tools/render.sh`

## Facts
Solid: Wilhelm von Osten showed Hans in Berlin; a 1904 commission found no trick; Oskar Pfungst's tests with a questioner the horse could
see gave 89 % right answers and 6 % when he could not; Hans was reading a slight upward jerk of the head; Pfungst gave the cue himself without
meaning to; von Osten never accepted it and went on showing the horse to large crowds; it is still called the Clever Hans effect.
Invented for the joke: the mortarboard, the upside-down book, and who stands where in each test.
