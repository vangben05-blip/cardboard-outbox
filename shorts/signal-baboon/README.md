# The baboon who ran the trains (Jack the signalman)

Stick-figure short, 1080x1920 at 30 fps, about 68 s. Drawn and animated in code (three.js + Remotion).

Status: full video made, waiting for approval. Not published or queued.

Voice: ElevenLabs "Henry - Upbeat & Engaging Narrator" (eleven_v4), tightened and sped up to about 3.7 words a second.
Train, whistle, lever, baboon and market sounds are ElevenLabs sound effects in `tools/sfx/`; the tune, hits and whooshes are made in `tools/audio.py`.

Build: `python3 tools/voice.py TAKE.mp3 public/voice.wav src/words.json MODEL_DIR` (sherpa-onnx Parakeet),
`python3 tools/question.py` to add the closing question (usage in the file), then
`python3 tools/audio.py public/voice.wav public/mix.wav`, then `CHROME=/path/to/chrome-headless-shell tools/render.sh` -> `out/jack-the-baboon.mp4` (`tools/render.sh captions` redoes only captions and sound;
`tools/render.sh from FRAME` redraws the film from that frame on).

- `src/scene.js`: `PLAN` (38 shots; `pov` marks the ones seen through Jack's eyes, with `drawPaw` for his hands), sets and acting; `src/stage.js`: shared stage; `src/post.js`: ink and focus passes
- `src/jack.js`: Jack; `src/stick.js`: the cast, with lopsided heads (`HEAD`) and bodies (`BODY`)
- `src/real.js`: the main prop of each shot, with realistic materials and shadows
- `y` in `PLAN` swings the camera round the look point; `src/surface.js`: rock, sand, wood and paint; `src/stage.js`: light per scene (`MOODS`), reflections (once per shot), shaded characters that turn to face the camera
- `tools/stills.sh OUT SHARE`: one still per shot; `tools/at.sh OUT SECONDS...`: stills at exact times; `tools/sheet.sh`: contact sheet; `tools/cast.mjs`: cast sheet

Stills need `CHROME=/path/to/chrome-headless-shell` and any `public/mix.wav`.

## Facts and where accounts differ
Checked against search summaries only, not the original sources: James "Jumper" Wide lost both legs in a railway accident and worked signals at
Uitenhage, South Africa, in the 1880s; he bought a baboon, Jack, at a market where it was leading oxen; Jack pushed his trolley, carried the
coal key and worked the levers by whistle count; a passenger complained, officials tested him and put him on the payroll at 20 cents a day and
half a bottle of beer a week; nine years' work without a recorded mistake.
Invented for the pictures: where the bosses stood during the test, how the passenger looked and reacted, the officials' faces, the interview, the HIRED stamp and the "now hiring" form.
