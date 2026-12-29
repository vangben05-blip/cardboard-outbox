# The strangest Olympic marathon (St. Louis, 1904)

60 s stick-figure short, 1080x1920 at 30 fps. Drawn and animated in code (three.js + Remotion).

- `src/stick.js`: the cast (version 2 design: fine outlines, uneven heads, long jointed limbs)
- `src/props.js`: small painted things, dogs, crowd
- `src/scene.js`: sets, acting, and the keyframed camera (`SHOTS`: time, position, look-at, roll)
- `tools/cast.mjs`: cast sheet for approval; `voice.py`: tighten narration; `audio.py`: original ragtime and effects (crowd, dogs and car are ElevenLabs clips in `tools/sfx/`); `render.sh`: full render

Build: `npm ci`, then `CHROME=/path/to/chrome-headless-shell bash tools/render.sh`

## Facts and where accounts differ
Solid across sources: 90 °F, dust, 32 starters and 14 finishers, two water points, the dehydration interest of organiser James Sullivan,
Lorz stopping at 9 miles and riding to about mile 19, Hicks given strychnine, egg whites and brandy, Carvajal fourth, Lorz winning Boston in 1905.
Less certain: the length of Lorz's ban (it was lifted within a year) and colourful details such as the dice game, the apples and the dogs, which come from later retellings.
