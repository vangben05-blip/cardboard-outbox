---
name: animated-shorts
description: Make a vertical animated short with flat 2D characters in a real 3D world, rendered from code with three.js and Remotion (no AI video generator), or learn and match the visual style of reference shorts by measuring them frame by frame. Use when the user wants an animated short, a "2D characters in a 3D world" video, a paradox-hook explainer short, a style bible from reference videos, or asks why a render looks cheap next to a reference.
---

# Animated shorts, built in code

Workflow from Mr omi's video "How to Make Viral Animated Shorts Using Claude
(Full Workflow)", https://youtu.be/OtbLL6OBNE4, taken from its transcript.
Numbers under "Style targets" are that creator's measurements of one channel's
20 shorts. Use them as starting values; if the user has other references,
measure those and let the new numbers win.

**Core rule: measure, don't give an opinion.** An opinion can't be recreated; a
number can.

## 1. Study the references

1. Collect about 20 good shorts in the target style. Ask the user for files or
   links if there are none. Learn the style; don't reuse footage, characters,
   scripts or audio.
2. Cover every frame at 30 fps. Sampling a few frames misses the micro
   animation, small camera moves and light changes that make the style work.
3. Run the measuring tool on each video:
   `python3 scripts/measure.py VIDEO --out DIR` (path relative to this skill;
   needs ffmpeg, numpy, opencv-python-headless). It writes one contact sheet per 2 seconds
   (60 frames each), plus cuts, brightness, contrast, saturation and camera
   motion in `report.json`. Look at the sheets as well as the numbers.
4. Transcribe the audio. Check that the track is the original language, not a
   dub.
5. Write a style bible: script formula, words per second, lighting, colour,
   shadows, outlines, character proportions, camera, cuts, effects, sound.

Recheck surprising numbers with a second method. In the video, the first tool
reported a camera that was still in about 80% of frames; it really moved in
65%, too slowly for a frame-to-frame comparison to see.

## 2. Pick the story and write the script

- Check that the reference channel hasn't already told the story. Drop it if so.
- Check every fact (dates, counts, measurements) before writing. An odd true
  detail often makes the best joke.
- Structure:
  1. **Paradox in the first sentence.** No intro, no setup. Example: "74
     soldiers knock down an iron bridge just by walking across it."
  2. **Escalation.**
  3. **Pivot** to the real reason. 14 of the 20 references open it with
     "You see".
  4. **Payoff**, then one last line where the twist lands.
- Delivery: almost 4 words per second, with practically no dead air.

## 3. Style targets

| Element | Target |
|---|---|
| Characters | Flat 2D, lit by the key light, casting real shadows |
| Proportions | About 3.5 heads tall, round heads, thin limbs |
| World | Real 3D geometry with black ink lines on roughly 3 of 4 edges |
| Colour | Bold and saturated, warm highlights, cool blue shadows |
| Darks | Deep, but never pure black; purple shadows at sunset |
| Textures | Hand-painted look: visible grain, dark gaps between planks |
| Depth | Blurred background, sharp character |
| Lighting | Warm and bright for the setup, deep night blue from the pivot |
| Camera | Slow push-ins in about 65% of frames |
| Transitions | Camera travels to the next moment, gliding ~23 frames, eased in and out |
| Cuts | At most one hard cut in most videos |

## Stick-figure variant

Measured on five stick-figure shorts the user supplied (45-73 s each). Use these
numbers when they ask for stick figures; `shorts/eiffel-tower/` is a working example
to copy for story, sets, camera, captions and sound, which the user approved.
**Do not reuse its characters unchanged:** the user said they don't look enough like
the references. Redraw `drawStick` in `src/art.js` to the character sheet below.

| Element | Target |
|---|---|
| Views | A new view every 1.5-3 s: close-ups, prop inserts, wides. Replaces the "one hard cut" rule |
| Colour | Brightness 88-152, contrast 45-55, saturation 98-140 (0-255). Heads stay white in warm light |
| Captions | Small white heavy sans, black outline, 1-2 words, centred about 70% down |
| Speech | 3.5-3.85 words per second |

### Character sheet

Read by eye from close-ups of the five references, so treat numbers as approximate.
Shares are of total height without hat. "Ours" is the rejected Eiffel Tower design.

| Part | References | Ours (rejected) |
|---|---|---|
| Outline on the head | 3-4.5% of head width | about 9%, twice too heavy |
| Legs | 37-43% of height; about 30% in the train video | about 27%, stumpy |
| Head | 26-32% of height, 1.3-1.6x as wide as the body | 34%, 1.4x |
| Arms and legs | 2-3% of height, visible knees and elbows, long L-shaped feet | 3.5%, straight tubes, short feet |
| Body | Slim, narrow sloping shoulders, slightly wider rounded bottom | Wide box with square corners |

- **Head:** a clean circle or soft egg, a little narrower at the chin. The face area
  stays round: hair sits on top as a smooth cap over the upper quarter to third, with
  a simple side parting and several fine highlight strands. Our jagged fringe cut the
  face into a hexagon.
- **Turned, not frontal:** heads are usually in three-quarter view, with eyes, nose
  line and mouth all shifted towards what the character looks at.
- **Eyes:** small upright black ovals (about 8% x 12% of head width) with a short lid
  just touching the top, or white eyes with lids and pupils. Not long flat bars.
- **Brows:** short, thick, always visible, clear of hair and hat. They carry the mood.
- **Mouth:** small and off-centre when closed; when shouting, a large dark shape with
  teeth and a pink tongue. Moustaches are full, curled shapes with a highlight, never
  two thin dashes.
- **Costume:** fine thin-line detail (lapel seams, stitching, pocket flaps, folds) with
  soft painted shading, lit from the scene. Inner lines are thinner than the outline.
- **Pose:** leaning, one hip out, hand on hip, bent knees. Not straight up and down.
- **Range:** vary body shape, head shape and height between characters in one shot.

Before building any scene, render the cast alone, place it beside reference close-ups at
the same head size, fix the differences, and **show the user that sheet for approval**.
Keep the characters original: match the drawing style, not the individuals.

## 4. Build

- Use **three.js** for the scene and **Remotion** to render it frame by frame.
  The creator started in Blender and moved over because three.js suits flat
  characters in a 3D world.
- Drive all motion from the frame number, never the wall clock or unseeded
  randomness, so that every render is identical.
- First make a test of about 5 seconds to agree the look with the user.
- World: free 3D models whose licences allow the use, with textures painted in
  code. Characters: drawn in code, with a set of faces (the video used 14).
- Ink lines: a post effect that finds edges in the 3D world and draws them black.
  **Run it in a separate pass from the blur.** Sharing one pass wiped out every
  line in the video's first version.
- Add micro animation: blinks, bounces, small light and camera changes.
- Move things with weight: follow "Physics" below.

## 5. Check stills before rendering video

Render stills from the start, middle and end of every shot and look at them.
Fix these before a full render:

- camera inside a building or flying past the character
- objects blocking faces
- wrong colours (the video had teal trees)
- missing ink lines or invisible blur

## 6. Close the gap to the reference

Put your frames next to reference frames and measure both on the same topics:
colour, ink lines, light and shadow, textures, characters, depth and framing,
motion. Add sound. List each gap as "theirs / ours / fix", fix the largest
first, then measure again. Typical causes of a cheap look: pastel flat colour,
no outlines, plain textures, sharp backgrounds, chunky bodies, and camera moves
that snap in 3 frames.

The video ran this with subagents: seven measuring the gap (one per topic), one
on sound, then four rebuilding camera, world, characters and final look. That is
costly, so do it only if the user asks for agents; otherwise work through the
topics yourself. If you do use agents: **split the files, not only the jobs.**
Give each its own copy of the project and its own files, then merge file by file.

## 7. Deliver

Render 1080x1920 at 30 fps with audio unless told otherwise. Before handing it
over, run `measure.py` on the result, view its sheets, and compare it with the
targets. Report what still differs. Don't publish or schedule the video unless
the user asks.

### Approved design and camera (use these next time)

- **Newest stage: start new shorts from `shorts/bomb-pigeon/`** (glides, white faces, props, light blending). The older folders below are for their casts and animals.
- Older starting point, `shorts/soldier-bear/`: `src/stage.js` holds the shared stage (moods, camera, soft heads, puffs) and its `stick.js` has the
  largest cast. Animals live in their own files: `clever-hans/src/horse.js`, `soldier-bear/src/bear.js`.
- The user approved the cast in `shorts/marathon-1904/src/stick.js`. Start from that file: add people to `CAST`, costumes to `COSTUME`,
  and send `node tools/cast.mjs OUT.png` for approval before animating. Heads must be wide, soft and slightly lopsided, never a
  circle, but not pointed or boxy either: use the `HEAD` outlines.
- The user wants lots of zooming in and out and changing angles, like their references. Measured there: zooming in 28-57% of the
  time, **out 19-35%**, still 13-36%; big moves of 2-4.6x in, and out to 0.1-0.5x, lasting 0.5-3 s. Our first stick short was
  out only 14% of the time, with moves mostly 1.2-1.6x, and felt flat.
- `cameraAt` in `shorts/marathon-1904/src/scene.js` changes distance by a constant ratio, so a dive from 50 units to 3 feels even.
  Mix far aerials, face close-ups, low angles, small rolls and tracking shots, and land each move on a spoken word.
- Narration 3.5-3.85 words/s with a new view about every 6-11 words.
- Moves need rests. Typical zoom speed in the references is only 4-11% per second (90th percentile 63-124%): a quick move, then a
  near-still hold. Check with `node tools/camera.mjs` before rendering; a first version that never stopped moving had to be redone.
- Characters do not receive shadows, so faces stay white under arches and trees.
- **Glide, don't always cut** (added after comparing with the references, which have 1-13 hard cuts). `viewAt` in `shorts/bomb-pigeon/src/stage.js`
  does it: give a shot `g` (seconds) and the camera travels there from the shot before, pulling back on the way and blending the light. Use it between
  places in one set that are 6 or more units apart. If the two places overlap, keep the same characters in both shots, or cut. Draw every prop
  the camera passes (nothing unset or black), and check stills just before and after each change. Glides over bare table look dull: cut there.
- Run `node tools/camera.mjs` on the plan before showing stills: zooming out at least 19%, with several big pull-backs and dives of 2-3x.
- White faces: `uWhite` in the same file keeps skin, coats and white feathers neutral in warm or night light.
- **Sounds must not be robotic.** The user found a crowd cheer built from filtered noise off-putting. Anything living or mechanical
  (crowds, animals, engines) needs a natural-sounding clip, such as ElevenLabs sound effects (about 8 credits each); code is fine
  only for simple hits and whooshes; for everyday sounds prefer earshot (below). Keep crowds below the voice and let them fade out. Reuse `shorts/marathon-1904/tools/sfx/`.

### Sound effects with earshot

The user asked for earshot (MIT, https://github.com/Leonxlnx/earshot) in this skill. It makes sound effects on the CPU with no credits; the
realistic ones are learned from public-domain recordings. Use it for everyday sounds: falls, steps, drags, doors, cloth, water, wind, pops, whooshes.

1. Install in its own environment, outside the repo, at the version that was checked for safety. Do not use `pip install earshot`: that is
   another project. Review the code again before moving to a newer version.
   `python3 -m venv "$SCRATCH/es" && "$SCRATCH/es/bin/pip" install "earshot @ git+https://github.com/Leonxlnx/earshot@613c86743cc912c1dbbbf7a8c54ac472184b5b05"`
2. Make one clip per cue, straight into the short: `earshot make "a heavy bag dropped" -o tools/sfx/fall.mp3 --json`. Repeated sounds:
   `--events 6 --dur 2`. Another take: `--seed 1`.
3. **Read the answer; it always writes a file, even for the wrong thing.** Lines such as `makes no ...`, `nearest`, `not understood` or
   `the pick is a guess` mean it is a stand-in ("a monkey chattering" gave a cafe). Search with `earshot sounds --search WORDS`, then name
   the sound with `--sound ID`. Use only takes marked `clean`.
4. Add the clip name to `CL` in the short's `tools/audio.py` and place it with `play()`. The hit is often late in the file: start the clip
   at the cue time minus `peak_s`.
5. Animals, crowds and voices: keep natural ElevenLabs clips unless the user prefers earshot's by ear. Never replace a sound the user
   already approved without asking.
6. Claude cannot hear. For a new kind of sound, send the user a short labelled A/B clip and let them choose.

### Rotating camera and realistic light (the user asked for both)

Worked example: `shorts/orbit-demo/`. Its `src/world.js`, `src/surface.js` and `src/post.js` show how it works; the cast is still
`stick.js` and `bear.js`. Characters stay flat and inked; the world behind them must look solid, shaded and real.

- **Swing round the characters.** Use `orbitAt` keys `[time, yaw, pitch, distance, look, roll]`, with moves of 60-140 degrees that pass
  close to crates, barrels or a shoulder. Never interpolate the camera position in a straight line. Swing, then rest.
- **Flat people always turn to face the camera** (`card`, `put`). Give each one a `face` direction in the world: they then show a cheek
  or their back as the camera passes. The bear has no back view, so keep the camera in front of it. Held items use `hold`.
- **Dress all 360 degrees**: sky dome, mountains, tents and trees in a ring. Check stills at every 40 degrees for things that block the shot.
- **Light tells the story.** One clear source per scene (low sun, lantern, searchlight, moon), a cool shadow colour against a warm light,
  and a change of light on the big moment. Characters get a shaded side and a bright rim on the side of the real light source.
- **Real surfaces**: `surface(kind, ramp)` gives colour, bumps and roughness for sand, cloth, paint, wood, rock, rust and leaf. Round the
  edges and add small parts (planks, nails, treads, mirrors, handles). Bare boxes and cones look cheap.
- **Reflections**: `reflect` photographs the set so metal, glass and paint mirror it, and `S.pool` is water that mirrors the characters.
  A pool only shows if it lies inside the bottom of the frame; leave no stones in it.
- `post.js` adds contact shadows in corners and a glow round lights. If a lamp sits inside a model, turn off that model's shadow or it
  blocks its own beam.

### Uneven heads

The user asked for heads that look more uneven. Use `shorts/orbit-demo/src/stick.js` (it replaces the older copies): slanted crown, one cheek
fuller and lower, chin off centre, plus small lumps that differ per character. Keep the curves soft, with no points or corners. The shape
swings over smoothly when the head turns. Put curls and hats on the outline, not on an oval.

### Narrator

The user wants an ElevenLabs voice called "Jake" for all narration (not Henry or Dan). Many voices have that name: always use the id saved here.
Voice id: `wGWR1ft7NNNIMFQ2lJeQ` ("Jake - Energetic Social Media Creator", model eleven_v4), chosen by the user from samples.

### Information props (the user asked for these)

All five of the user's references show facts on detailed objects inside the scene, never as floating graphics. Seen in them: a blueprint that
draws itself, with measurements and a red IMPOSSIBLE stamp; a "YEARS AT WAR" flip counter that comes back at the end as "DAYS OF PEACE"; a newspaper
front page; price tags; a war map lit by a candle; an evidence board with two piles of photos; a tray of 100 coins; a magnifying glass; a tape measure.

- Plan 3-5 per short, listed with the script: one that explains how the thing works, one that shows a number, one that returns changed at the end.
- Give the main ones their own close-up of 1.5-3 s. The part being spoken about lights up, draws itself, flips or gets stamped on that exact word.
- Zoom right in (asked for by the user): start with the whole prop in view, then push into the detail being spoken about (the row, the number, the stamp) and rest
  there. Keep every big word fully in frame at the end of the push; check a still at about 95% of the shot.
- Make them detailed 3D objects that suit the period: paper fibres, folds, pins, small print, wear, a shadow and a reflection. Tilt them; let a hand point.
- Only 1-4 big words must be readable on a phone, clear of the caption line about 70% down. Small print is texture, but still true: no invented facts.

### Match the references: six checks for every short (the user asked for all of these)

From comparing the pigeon short with the user's five references. Plan them with the shot list, check them in the stills, and report each one,
with its number, when you show the finished video. Limits for 4-6 are our own starting values, not measurements.

| # | Check | Target |
|---|---|---|
| 1 | Zooming out | 19-35% of the time (`node tools/camera.mjs`), and at least 6 big moves of 2x or more, some in and some out |
| 2 | Hard cuts | As few as the story allows; references have 1-13. Glide (`g`) between places in one set; cut only to a different place or into the animal's eyes |
| 3 | White faces | Heads, coats and white feathers stay white in warm and night light (`uWhite`). Compare a sunset, a lamp and a night still |
| 4 | Depth | At least 1 shot in 3 has something big and close to the camera (shoulder, hand, tool, magnifying glass, plant), partly out of frame and soft. No large empty floor at the bottom: lower the camera, move closer or put a prop there. Never cover a face, a prop's words or the captions |
| 5 | Colour variety | Give every scene its own main colour in the shot list (blue night, teal, yellow, sunset, green). No colour family in more than about 40% of the shots, and never 3 scenes in a row alike. Vary walls and floors too, not only the light |
| 6 | Busy hands | In most shots with people, a hand does something to an object: stamps, points at, holds, throws, writes, pulls. The hand touches the object, and the action lands on the spoken word. No more than 2 shots in a row of people only standing and reacting |

### Animals, sets and tall framing

- `shorts/punch-monkey/src/monkey.js` has monkeys (baby to big, many poses and moods), a cuddle and plush toys. `src/world.js` and `src/surface.js` there are
  the newest copies of the 3D stage: use `shorts/bomb-pigeon/` for new shorts.
- Tall frame: at distance `d` only about `0.22 * d` is visible to each side of the look point. Two characters side by side need a distance of 4 to 5,
  a group 6 or more. Check stills for cut-off faces after every camera change.
- Black patches in a lit room mean a broken pixel in the reflection map. The guards at the top of that `surface.js` prevent it; keep them.
- For a true story that ends sadly, turn playful into quiet well before the loss, show nothing graphic, and end on warmth.

### Rotating camera and realistic light (the user asked for both)

Worked example: `shorts/orbit-demo/`. Start new shorts from its `src/world.js`, `src/surface.js` and `src/post.js`; the cast is still
`stick.js` and `bear.js`. Characters stay flat and inked; the world behind them must look solid, shaded and real.

- **Swing round the characters.** Use `orbitAt` keys `[time, yaw, pitch, distance, look, roll]`, with moves of 60-140 degrees that pass
  close to crates, barrels or a shoulder. Never interpolate the camera position in a straight line. Swing, then rest.
- **Flat people always turn to face the camera** (`card`, `put`). Give each one a `face` direction in the world: they then show a cheek
  or their back as the camera passes. The bear has no back view, so keep the camera in front of it. Held items use `hold`.
- **Dress all 360 degrees**: sky dome, mountains, tents and trees in a ring. Check stills at every 40 degrees for things that block the shot.
- **Light tells the story.** One clear source per scene (low sun, lantern, searchlight, moon), a cool shadow colour against a warm light,
  and a change of light on the big moment. Characters get a shaded side and a bright rim on the side of the real light source.
- **Real surfaces**: `surface(kind, ramp)` gives colour, bumps and roughness for sand, cloth, paint, wood, rock, rust and leaf. Round the
  edges and add small parts (planks, nails, treads, mirrors, handles). Bare boxes and cones look cheap.
- **Reflections**: `reflect` photographs the set so metal, glass and paint mirror it, and `S.pool` is water that mirrors the characters.
  A pool only shows if it lies inside the bottom of the frame; leave no stones in it.
- `post.js` adds contact shadows in corners and a glow round lights. If a lamp sits inside a model, turn off that model's shadow or it
  blocks its own beam.

### Physics

Copy `scripts/physics.js` into the short's `src/` and use it instead of plain easing whenever something falls, flies, lands, swings or
walks. The functions depend only on time, so renders stay identical. Check it with `node scripts/physics.test.mjs`. This is cartoon
physics: start from the real motion, then exaggerate it for the joke. It does not detect collisions; work out contact points yourself.

| Rule | How | Function |
|---|---|---|
| Weight | Heavy things barely bounce or squash and shake the camera; light things float (lower `g`) | `bounce`, `squash`, `shake` |
| Falling, throwing | Speed up on the way down; throws follow an arc, never a straight line | `fall`, `arc`, `arcTime` |
| Bouncing | Each bounce is lower and quicker, then stops | `bounce` |
| Anticipation | Crouch before a jump, lean before a run, pull back before a throw: 0.15-0.3 s | `jump` |
| Follow-through | Hats, hair, cloth and arms trail the body and settle late | `drag`, `spring` |
| Squash and stretch | Wider when shorter, so the volume stays the same; never on rigid things such as signs and cars | `squash` |
| Feet | Drive the walk from distance travelled, not time, so a planted foot never slides | `foot` |
| Contact | Both feet fully on the surface, never over an edge: when a character moves, move its crate or stool too. Nothing sinks into the floor or passes through hands or props; landings get dust, a shadow and a sound on the same frame | - |

Break a rule only as a clear joke, such as hanging in the air for 0.3 s before the fall. In the still checks, also step through
the frames around every landing, throw and first step.

Worked example: `shorts/physics-demo/src/scene.js`. For face acting, use a close-up and change one thing at a time: blink, eyes and head turn,
then mouth, then brows and mood. In `stick.js`, negative `up` looks up; keep it above -0.8 or the brows slide under the hair.

### Soft heads (the user asked for this: a little, and fluid)

In the user's references the head is never rigid. It squashes wider, stretches taller, leans and settles smoothly, mostly on blinks, new
expressions, head turns and landings. Measured: width-to-height varies 1-6% within a shot, and the edge moves 0.3-1.1% of the head radius per frame.
It is one smooth motion, not a jittery redrawn outline.

- Always pass `jelly: jelly(t, { seed, hits, vx, vy })` to `drawStick` (both are in `shorts/marathon-1904/src/stick.js`). Give every
  character its own `seed`, and list a hit for each blink, expression change and bump: about .06 for a face change, .12-.17 for a bump.
- Hair, face and hat move with the head, and the chin stays on the neck. Width changes are capped at 10%; more looked overdone.
