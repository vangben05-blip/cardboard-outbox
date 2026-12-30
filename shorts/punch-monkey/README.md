# Punch the monkey

69.4 s tribute short, 1080x1920 at 30 fps. Drawn and animated in code (three.js + Remotion), with a rotating camera and realistic light.

- `src/scene.js`: `SHOTS` (camera and light), sets and acting; `src/monkey.js`: Punch, the troop, the orangutan toy (our own design) and small props
- `src/world.js`, `surface.js`, `post.js`: the 3D stage from `orbit-demo`; `src/stick.js`: keepers and fans; `src/physics.js`: falls and bounces
- `tools/audio.py`: original lullaby and effects (coos, troop and small crowds are ElevenLabs clips in `tools/sfx/`); `tools/render.sh`: full render

Build: `npm install`, `python3 tools/audio.py public/voice.wav public/mix.wav`, then `CHROME=/path/to/chrome-headless-shell bash tools/render.sh`

## Facts
Taken from search summaries of the news reports; the pages themselves could not be opened from the build machine.
Reported by several outlets: born 26 July 2025 at Ichikawa City Zoo near Tokyo; left by his mother and raised by keepers; they tried rolled towels and other
soft toys, and a long-furred IKEA orangutan worked best; moved in with the troop (more than 50) in January 2026; a video of an adult dragging him went round
the world in February; the zoo said it was discipline, not bullying; fans queued for about an hour; an adult hugged him and he later stopped carrying the toy;
fell ill and died in December 2026 aged 16 months; the orangutan was laid beside him.
Not in the script because it is unsettled: why his mother left him, and the cause of death (still being investigated in the reports).
Staged for the story: the manners sign, the lanterns, and everybody gathered at the end.

Sources: https://en.wikipedia.org/wiki/Punch_(monkey) ,
https://abcnews.com/International/punch-monkey-dies-japan-zoo-treated-suspected-parasitic/story?id=138841153 ,
https://www.japantimes.co.jp/news/2026/02/20/japan/abandoned-baby-monkey-stuffed-orangutan/ ,
https://www.nbcnews.com/pop-culture/viral/punch-monkey-japan-friends-stuffed-animal-rcna259784
