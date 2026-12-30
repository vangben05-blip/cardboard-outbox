# Marcus

Making a new episode? Everything is in the `drunk-me-episode` skill (`.claude/skills/drunk-me-episode/SKILL.md`). The notes below are about the finished ones.

Episode 1 of the "Good morning. Drunk me has ruined my life." series. Animated to `voice/episode-1-rant.mp3`; the finished video is waiting for approval. Not queued or published.

Look: simple 3D toys made of balls, tubes and blocks. The series' own idea: Drunk Me comes apart at the joints with neon in
the gaps, and Sober Me is held together with FRAGILE tape in the same places. Each head has its own shape.

- `src/toy.js`: the cast (`toy(who, pose)`), moods, props and the poses on the sheet. `apart: 0-1` opens Drunk Me's gaps.
- `src/shots.js`: the film. `FILM` holds each shot as [start, end, caption height, scene]; times are seconds into the voice track, so moves sit on spoken words. Benji's club dance is the 10.97, 13.13 and 13.96 shots, and `worm` is the worm.
- `src/timing.js`: when each word lands and how loud the voice is per frame (drives mouths and captions). `tools/voice_cut.py` writes it.
- `src/bed.js`: the bed seen from above. `src/studio.js`: renderer and lighting. `src/sculpt.js`: tubes and surface patches.
- Benji's drunk look (`wasted` eyes, red nose, flushed cheeks, drool, slipping headband; no tongue out) is for Episode 2 onwards. The finished Episode 1 keeps his older, cleaner face: its code is commit 4347563, so rendering from here would change it.
- Ben's hungover look (bloodshot half-shut eyes, purple bags, tan skin, stubble, sweat, flat hair; `ice: 1` adds the ice pack) is also for Episode 2 onwards. `rough: 0` removes the bags, stubble, sweat and flat hair.
- From Episode 2 on, both wear the big throw-up stain: green and dripping over the tape on Ben, fresh and yellow on Benji. `avatar.png` was drawn before it, on purpose.
- Episode 2, "Tramp Stamp" (44.8 s, `out/tramp-stamp.mp4`): words in `script-2.md`, animation in `src/ep2.js`, tattoos in `src/tattoo.js`. Voice: `voice/ben-2.mp3` (one take) plus `voice/benji-sluttier.mp3`, the camp retake of "Make it sluttier, bitch". `python3 tools/voice2.py` cuts them into `voice/episode-2-rant.mp3` and `src/timing2.js`; `python3 tools/audio2.py` adds the effects; `EP=2 node tools/render.mjs` renders; `FILM=ep2 node tools/stills.mjs out/x.jpg 3.7 27.5` draws single frames. Not queued or published. Until the nan reads it out, the waistband hides the tattoo's writing.
- Captions stay above 79% of the height, because TikTok covers the bottom fifth.
- Build: `npm i`, `pip install numpy scipy`, `python3 tools/audio.py` (voice and effects into `public/mix.wav`), `node tools/render.mjs` (about 6 minutes, into `out/marcus.mp4`).
- `node tools/avatar.mjs` draws the profile picture, `avatar.png`.
- Check frames: `node tools/stills.mjs out/sheet.jpg 1.2 14.3` puts those seconds on one sheet. `node tools/cast.mjs cast.png` redraws the cast.
- Ben voices Marcus's one line as an impression (`voice/ben-as-marcus.mp3`); `voice/marcus.mp3` is no longer used in the rant cut.
- No music is baked in: the TikTok sound is added when posting. `tools/sfx/` are ElevenLabs sound effects.
- `stills/` are the pictures from before the animation.
- The earlier flat stick-figure cast is in this folder's git history.

## Music (Episode 3 onwards)

- Every new episode gets the series song, Voyage Voyage (Electro Edit), mixed into the video and edited to the jokes: dead silence on punchlines, tape-stops on falls, muffled or tinny in quiet scenes, loud drops for the club and "Good evening". It drops back under the voice. Episodes 1 and 2 are finished without it; leave them alone.
- `tools/music.py`: add the episode's cue list to `EP`, then `python3 tools/music.py N`. It copies the picture and writes `out/<name>-music.mp4`. The cue lists for 1 and 2 were only used to test it.
- Animate dances on a 0.484 s beat so they land on the song.
- The song goes in `music/voyage.m4a`. It is git-ignored because this repo is public, so it has to be supplied again in a new session.
