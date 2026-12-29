# The bird war (animated short)

54 seconds, 1080x1920, 30 fps. Flat 2D characters in a 3D outback, all drawn and
rendered from code with three.js and Remotion. No AI video and no downloaded
models or footage. The music and effects are synthesised in `tools/audio.py`.
The narrator is the ElevenLabs voice "Callan". Caption font: Luckiest Guy (Apache 2.0).

## Not in the posting queue yet

- **Title:** Australia Fought a War Against Birds... and Lost 🐦
- **Description:** In 1932 Australia sent soldiers and machine guns to deal with 20,000 emus. It did not go well. #history #emuwar #australia #animation #shorts

## Facts

- 2 November to 10 December 1932, about 20,000 emus, two Lewis guns, 10,000 rounds:
  [Wikipedia](https://en.wikipedia.org/wiki/Emu_War),
  [National Geographic](https://www.nationalgeographic.com/history/article/australian-emu-war-history)
- Ambush of about 1,000 birds, the gun jammed:
  [Scientific American](https://www.scientificamerican.com/blog/running-ponies/the-great-emu-war-in-which-some-large-flightless-birds-unwittingly-foiled-the-australian-army/)
- The truck could not keep up: [Australian Geographic](https://australiangeographic.com.au/?p=23036)
- The emu has been on the coat of arms since 1908:
  [Parliament of Australia](https://www.aph.gov.au/Visit_Parliament/Art/Stories/Australias_Coat_of_Arms)

Simplified for the joke: the major in charge reported 986 birds killed, which the
short leaves out; the night scenes are for mood; the painted coat of arms is a
cartoon version, not the official design.

## Rebuild

    npm install
    npx remotion render src/index.jsx EmuWar out/emu-war.mp4

`src/scene.js` holds the shots and acting, `src/art.js` the characters, `src/post.js`
the ink, blur and colour. `node tools/stills.mjs OUT 1.2 20.8` renders single moments.
