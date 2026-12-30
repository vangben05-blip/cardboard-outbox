---
description: Make an engaging stick-figure short, with approval stops for the script and stills
argument-hint: [topic, optional length and goal]
---

Make a vertical animated short.

REQUEST: $ARGUMENTS

If no topic is given, suggest 5 true stories and let me pick. Unless I say
otherwise, aim for about 60 seconds and for people to finish it and share it.

Read the animated-shorts skill first and use the stick-figure style. Copy the
newest finished short in shorts/ as your starting point. Don't rebuild what
already works there.

STORY
- Pick a true story that sounds impossible. Check that we haven't made it
  already, and verify every date, number and name. Tell me what is uncertain
  or invented for a joke.
- The first sentence is the strangest true fact. No intro, no "did you know".
- Each line must raise the stakes, surprise me or explain why. Cut the rest.
- Turn to the real reason, then end on the twist. Stop there: no recap and no
  "like and subscribe". Only the animal series adds its question (SERIES ENDING).
- Use short spoken sentences, simple words and concrete details, at 3.5-3.85
  words per second.

SERIES HOOK (animals hired for human jobs)
Every short in this series opens with the same sentence shape:
  "This [animal] is [doing a human job], and [the catch]."
  Example: "This baboon is controlling the trains, and nobody has told the
  passengers."
- Present tense, 14 words or fewer, about 3 seconds. The animal is the second
  or third word. No date, place or name until the second sentence.
- The catch is a danger, a secret or an absurd detail that makes people ask
  "what happens next?" It must be true, or flagged to me as inferred.
- Never give away the ending. The story must pay the catch off later.
- Same first frame each time: the animal mid-job, in its work hat, staring
  straight at us, with the danger or the oblivious humans behind it.
- The 3 opening lines you show me are 3 different catches in this shape.

SERIES ENDING
- After the payoff, the narrator asks the viewer one short question that is easy
  to answer in a comment, such as "So, which animal should we hire next?" Same
  idea every time, slightly different words, 10 words or fewer.
- The payoff lands first, with its big sound and picture; then the question gets
  its own shot, 2-3 seconds, with the animal looking straight at us.

SERIES LOOK
- Every person gets a different lopsided head AND body shape (soft, uneven,
  never pointed or boxy), so each is recognisable as a silhouette.
- The one object being used in a shot is the most detailed thing in it (see
  `src/real.js` in `shorts/signal-baboon`). The rest of the set is solid too:
  real materials, sunlight or lamplight, shadows and reflections. Only the
  characters are flat drawings, with a shaded side and a bright rim.
- The camera swings round the characters in most shots, then rests (`y` in
  `PLAN`). Not in the shots through the animal's own eyes.
- Show 3-4 moments through the animal's own eyes while it does the job: its
  paws on the tool at the bottom of the frame, the work or the staring people
  ahead. The first comes straight after the hook, 1-2 seconds, as proof that
  the animal really does the job; the hook shot from outside tells the viewer
  whose eyes these are. Save the bigger ones for the job and the test (see `pov` shots and
  `drawPaw` in `shorts/signal-baboon/src/scene.js`).

PICTURES
- Plan the six checks from the skill in the shot list: each scene's main colour,
  what is close to the camera, and what the hands are doing.
- Put the facts on 3-5 detailed objects in the scene (blueprint, counter, map,
  newspaper), as in "Information props" in the skill. List them with the script.
- The first frame must make sense and look odd with the sound off.
- Show a new view every 6-11 words: far wides, face close-ups, props, low angles.
- Zoom in AND out with big, quick moves, then hold nearly still. Land each move
  on a spoken word.
- Show what the words can't: reactions, consequences, small background details.
- Use the approved cast style with soft heads, blinks, clear changes of
  expression and real weight in every fall, throw and step.
- Captions: mostly 1 word at a time; pair only words too quick to read alone
  (`src/captions.js` in `shorts/signal-baboon`). Never cover a face.

SOUND
- Natural voice, original music that shifts at the turn, and effects on the
  exact frame of each action.
- Use natural clips for crowds, animals and engines, never robotic noise. Keep
  them quieter than the voice.

STOP AND SHOW ME
1. The script, sources and 3 possible opening lines. Wait for my OK.
2. The cast sheet and one still from each shot. Wait for my OK.
3. The finished video.

BEFORE THE FINAL RENDER
- Look at stills from the start, middle and end of every shot. Fix blocked
  faces, sliding feet, objects passing through each other and bad framing.
- Go through "Match the references: six checks" in the skill (zooming out, few
  cuts, white faces, depth, colour variety, busy hands). Fix any that miss and
  give me the six results with the video.
- Run the camera check, then measure the finished video against the skill's
  targets.
- Name the 3 weakest moments, fix them, and tell me what still falls short.

Save the project on your branch. Don't queue or publish it until I say so.
Then suggest a title, a description and a first-frame idea.
