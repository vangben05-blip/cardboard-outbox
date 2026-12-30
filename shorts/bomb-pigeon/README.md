# The pigeon that steered a bomb (Project Pigeon)

Narrated by "Jake" (voice id in the animated-shorts skill). Facts checked against search summaries of the sources, not the full pages.

- Supported: Skinner's three-pigeon nose cone, food training, screen and pecking, $25,000 grant (1943), 1944 demonstration and cancellation, never used in combat,
  24 birds kept at home and tested for six years (Army article quoting C. V. Cline, Aviation History, 2005), "chuckling scientists" (Warfare History Network).
- Invented or inferred: the pigeon "thinks it's getting lunch", the "secret weapon eats seeds" line, any hats and faces, the pilot file and its FIRED stamp.
- Left out: the Navy tried the idea again from 1948 to 1953 (Project Orcon) and dropped it.

## Information props
1. Bomb blueprint that draws itself: nose, screen, pigeon; arrows light up on "slides left / pecks left / steers left".
2. Tally board, three pigeons with a vote light each: two agree, one is outvoted ("majority wins").
3. Government cheque for $25,000, stamped on the amount.
4. Project folder, "PROJECT PIGEON", stamped CANCELLED on "cancel".
5. Flip counter "YEARS SINCE LAST PECK": runs 0 to 6, then one peck sends it back to 0 (the counter itself is invented).
6. Pilot file, stamped FIRED in a silence before the closing question; the whole screen turns see-through red as it lands (`Red` in `src/index.jsx`).

## Build
1. `tools/voice.py` turns the raw voice take into `public/voice.wav` and `src/words.json`.
2. `python3 tools/gap.py public/voice.wav src/words.json 1.55` opens the silence for the FIRED stamp (once).
3. `python3 tools/audio.py public/voice.wav public/mix.wav` adds music (written in code) and effects (`tools/sfx`).
4. `tools/render.sh` draws the film into `out/pigeon-bomb.mp4`.
