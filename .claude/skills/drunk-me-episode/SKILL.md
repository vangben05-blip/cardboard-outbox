---
name: drunk-me-episode
description: Make an episode of the "Good morning. Drunk me has ruined my fucking life" series (Ben and Benji, 3D toy shorts for TikTok) - script, voice tags, stills, one-take voice, animation, effects, song edit, TikTok description. Use for any new episode or any change to Ben, Benji, their voice, look, music or captions. Everything needed is here, so don't re-read finished episodes.
---

# Drunk Me episodes

Work in `shorts/marcus/`. **Don't open or re-render old episodes to learn how things work: this file is the reference.** If something is missing, find it once, then add it here.
Finished, never touch or re-render: Episode 1 `out/marcus.mp4`, Episode 2 `out/tramp-stamp.mp4`, Episode 3 `out/missing-hand.mp4`, Episode 4 `out/denise.mp4`.

## Steps, stopping for approval where it says so

1. **Script** -> `script-N.md`. Show it as a table: number, what we see, line. STOP.
2. **Tagged script** (see Voice), added to the same file. STOP if the user wants to see it.
3. **Stills**, one per shot -> `stills-N/`, `stills-N-sheet.png`. Look at every one yourself and fix it before sending the sheet. STOP.
4. **Voice**: one take. Send it.
5. **Animate** to the voice, add effects, render, edit in the song, check, send the video.
6. **TikTok description** when asked: one main pick and a few others, lower case, a hook that doesn't spoil the twist, about 5 hashtags, and a pinned comment.

Commit and push after each step. Never queue or publish until the user says so. Don't re-ask what is settled here.

## The idea

- **Ben** is sober: hungover, held together with FRAGILE tape. **Benji** is Drunk Me: comes apart at the joints with neon in the gaps.
- 18+, cussing, Gen Z slang ("I'm cooked", "Pure aura", "king"), self-deprecating. No animals. Nothing sexual is ever shown.
- Marcus is the ex's gentle giant boyfriend. He was the twist in 1 and 2, so use him sparingly.

## What's working: make it like Episode 2

The user says Episode 2 (Tramp Stamp) is doing better than Episode 1 (Marcus): "keep that same style". What was different in 2:

| | Episode 1 | Episode 2: keep this |
|---|---|---|
| The problem | who he's in bed with | something **on his own body**, seen within 3-4 s |
| The question | answered in the first 7 s ("That's Marcus") | **held back**: the writing stays hidden until about 30 s, then a second twist tops it |
| Shame | private, at home | **in public**: strangers react, the whole bus films him |
| Faces | cleaner, older look | properly hungover Ben, wasted Benji, big throw-up stains |
| Body comedy | dances | spin, faceplant, slut-drop, top half popping off |
| Benji's scream | straight yell | camp: "MAKE IT SLUTTIER, BITCH!" |
| Swearing | 4 | 6 |
| Length | 48.3 s, 157 words | **44.8 s, 143 words** |
| Reuse | - | ends on the joke's own picture (the glowing stamp) |

Same in both, so keep: the hook, the rant voice at about 3.3 words a second, a new shot about every 1.8 s, the club flashback, grey footage, "Good evening".
It is one video against another, so these are likely reasons, not proof. Ask for watch time and the drop-off graph when the user has them, and update this table.

## Script shape: 16 shots, about 45 s, 140-155 words

1. "Good morning. Drunk me has ruined my fucking life." (always, word for word)
2. The clue, straight away. 3-4. It gets worse.
5. Last thing I remember, I said "just one drink." *Benji: Trust me. [cocky lie].*
6. It did/was not fucking [that lie].
7-8. Public shame, ending "I'm cooked."
9. In my head, [heroic version]. Pure aura.
10. Then I see the [place] footage. *Benji screams something unhinged.*
11-14. He finds out the truth: a twist, then a second twist that tops it.
15. "I'm never drinking again." 16. *"Good evening."*

Every shot needs a picture that is funny with the sound off. Unused ideas: Belgium, the voice note, the proposal, the boss, the landlord, wrong house, the wardrobe, Big Kev's, the parents, five stars, wrong legs, lost property.

## Voice

- ElevenLabs `eleven_v4`, the user's own voice named **"26 year old male yuhyuh"** (get its id from `voices_list_mine`). `generations_count: 1`, always **one take**. It does every character as an impression.
- A tag in [brackets] before **every sentence**; CAPS on the word he hits; numbers spelled out ("twenty NINETEEN"; the caption shows 2019).
- **Opening, every episode:** `[ranting, fast, exasperated] Good morning! [ranting, outraged] Drunk me has RUINED my fucking LIFE.` Ranting from the first word. (A groggy opening was tried on paper and dropped by the user.)
- Default: `[ranting, fast, exasperated]`, `[fast, horrified]`, `[yelling, outraged]`. "I'm COOKED" `[voice cracking]`. Benji `[drunk, slurring, cocky]`. Benji's footage scream `[flamboyant, camp, sassy, drunk, screaming]`. Ending `[long pause] [exhausted, furious] I'm NEVER drinking again! [pause] [drunk, smug, mischievously] Good evening.`
- Rant cut: gaps down to about 0.1 s, 1.25x, slightly higher, longer beats before punchlines. `tools/voice3.py` does it: copy it to `voiceN.py`, save the take as `voice/ben-N.mp3` and the words (without the [tags]) as `voice/words-N.json`, then fill `P`: words in each stretch of sound and the beat after it. It writes `src/timingN.js`. Word times: transcribe with `creative_transcribe_audio` (free). Tags come back as words: drop them. Check drawn-out words against the loudness.
- `elevenlabsusercontent.com` is blocked here: use `fallback_download_url`. You can't hear audio, so ask the user to judge delivery.

## Look

Set in `src/toy.js`: `toy(who, pose)`, feet at y 0, facing +z.
- **Ben** `sober`: tan `#dfc8a6`, bloodshot half-shut eyes, purple bags, stubble, sweat, flat hair, big green throw-up running over the tape. `ice: 1` ice pack, `duvet: 1` duvet cape, `rough: 0` clean face.
- **Benji** `drunk`: droopy wandering eyes, red nose, flushed cheeks, drool, slipping blue headband, yellow throw-up. **Never the tongue out.** `apart: 0-1.8` opens the gaps.
- `marcus`, `ex`, `nan`, `girl` (Episode 3: bob, gold hoops, unimpressed); strangers with `folk()`.
- Pose: `mood` (tired dead worry shock dread fedup angry fury happy grin calm smug party yell cry sleep), `turn` (+ is screen right), `nod`, `tilt`, `lean`, `pitch`, `look: [x, y]`, `feet`, `arms: [left of screen, right of screen]`, each `{to, via, off}` in body space (hip = 0, shoulder about 0.7), or `null` for hidden. `tears`, `bare`, `shoes`, `clean: 1` (no throw-up), `item`/`hold`.
- `arms[i].stump: 1`: an empty sleeve, no hand. `hand({...})`: a loose hand with fingers (Episode 3): `curl` thumb to little finger 0-1, `swing`, `ring`. Loose bits of him always wear Benji's sleeve, neon cut and mini headband.
- `piece(name)` one loose bit of Benji; `strip(points)` and `roll()` FRAGILE tape; `item('phone'|'shades'|'speaker'|'pan'|'brush')`.

## Sets and helpers

- From `src/shots.js`: `put, plane, words(sign), screen(phone picture), sparkle, cam(from, to, fov, roll), night(S, sign, colour, height), club(S, g), bedroom, kitchen, brick, windowAt, doorbell` (grey security camera), `caption1`; motion `spring, hit, drop, pan, shake, squash, act` (breathes, blinks, talks), `arms, m3, BEAT`, and `film({FILM, TIMING, END, DRUNK})`.
- From `src/ep2.js`: `folk, PEOPLE, street, swoosh, rays`. In `src/ep3.js`: `cafe, brunchSign, poster, rainAt, rose, bits` (confetti), `table, toast, mimosa, taxi, heart, phone(height, draw)`; export them when needed.
- From `src/bed.js`: `bedSet(S, {bare, solo, ben})`, the bed from above.
- Usual cameras: full body `cam([0,1.3,6],[0,1.45,0],36)`, waist up `cam([0,1.95,4.6],[0,1.75,0.4],36)`, face `cam([0,1.98,3.9],[0,1.86,1.2],36)`.
- `FILM` rows are `[start, end, caption height, scene(S, a)]`; `a.g` is the time in seconds, `a.L` loudness. Put every move on a spoken word. `a.cctv = ['03:12', 'PLACE']` makes it security footage. Neon club before, grey footage at shot 10, neon at the end.
- Dances on a **0.484 s beat**, to match the song.

- **Newest and quickest way to animate (Episode 4, `src/ep4.js`):** every time is looked up from the words, `w('DENISE', 2)` = the second time he says it, and rows are `[start, caption height, scene]`. Copy that file's bottom half. `FILM=ep4 node tools/shots.mjs out/x.jpg 0.72` draws one frame of every shot (13 s); `ONLY=7,9` for some.
- From `src/ep4.js` (export when needed): `joint` (burger place), `counter, till, burger, fries, mascot, heatlamp, steam, queue(S, g, list, reach), tray, denise, boss`. Toy options: `uniform: 1` (stripes, badge, paper hat; `hat: [nod, tilt]`), `headset: 1`, `chips: 1`, `colors: {...}` to recolour anyone.

## Captions

**Strictly one word at a time, never two** (the default in `film()`; `join: 1` is only for Episodes 1 and 2). Stills show one word too. White with a black outline, **pink for Benji**, at 0.79 of the height or higher (TikTok covers the bottom fifth). Never cover the joke.

## Song (Episode 3 on, every video)

Voyage Voyage (Electro Edit), `music/voyage.m4a`. The repo is **public**, so it is git-ignored; ask the user for it if it's missing. The user's rules:
- **It plays all the way through at one steady level.** No ducking, no muffling, no tape-stops, no silences for jokes (tried on Episode 3; the user had it taken out).
- **The only cut is the camera footage scene** (shot 10): silent for exactly that shot, then straight back in.
- **Fade in** at the start (1.5 s) and **fade out** towards the end (1.8 s).

`tools/music.py`: add the episode to `EP` (name, voice, footage start and end, and which song bar lands where), then `python3 tools/music.py N`. It sits 6 dB under the voice (`UNDER`; 11 was too quiet for the user); change that one number if the user wants it louder or quieter. Line bars up with the club dance, and bar 22 (the drop) with "Good evening". It copies the picture from `out/<name>-nomusic.mp4` and writes `out/<name>.mp4`.
- Also give the version without music. When posting, add the TikTok sound at volume 0.

## Commands

- Stills: `node tools/sheet.mjs N 540` (quick drafts in `out/`), `node tools/sheet.mjs N` (full size), add `3,8` for just those shots.
- Animated frames: `FILM=epN node tools/stills.mjs out/x.jpg 3.7 27.5`
- Effects: copy `tools/audio3.py`. Natural sounds; `tools/sfx/` has buzz, door, drawer, pieces, sizzle, tape, bus, busdoor, cameras, needle, fingers, taxi, cafe.
- Render: `EP=N node tools/render.mjs`, about 5.5 min using all 4 cores. Run it in the background. Add the episode's names there first. `ONLY=7,11` redoes those stretches (END/16 seconds each), `AUDIO=1` only swaps the sound.
- Check: length, about -14 LUFS, no black frames, a frame sheet of the whole film.

## Learned the hard way

- `receiveShadow` meshes also cast (VSM), so ceilings and frames darken faces: turn off both on set pieces.
- Tapes, sparkles, hands and captions drift over the joke: check each still for what is covered.
- A head out of frame or a prop too small is the usual mistake. Fill the frame.
- Continuity: `arms: null` draws two resting hands. If he's lost one, give him `STUMP` in every shot he isn't wrapped in the duvet.
- `LIFT: {shotStart: 0.09}` in `film()` slides a shot up when its action is behind the caption.
- Give every episode its own temp file names, so two can run at once.
