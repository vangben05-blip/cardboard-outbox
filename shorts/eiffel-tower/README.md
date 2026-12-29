# The man who sold the Eiffel Tower (animated short)

54 seconds, 1080x1920, 30 fps. Stick figures (big white head, pill body, thin black
limbs) in 3D sets, all drawn and rendered from code with three.js and Remotion. No AI
video, no downloaded models or footage. Music and effects are synthesised in
`tools/audio.py`. Narrator: the ElevenLabs voice "Callan". Fonts: Montserrat and
Playfair Display (both SIL Open Font License).

The posted copy is `videos/eiffel-tower.mp4`; title, description and time are in `queue.json`.

## Facts

- 1925 Paris, posing as an official, the scrap dealers, the bribe, the escape by train,
  the embarrassed victim and the second attempt:
  [Smithsonian](https://www.smithsonianmag.com/history/man-who-sold-eiffel-tower-twice-180958370/),
  [Wikipedia](https://en.wikipedia.org/wiki/Victor_Lustig),
  [Ripley's](https://www.ripleys.com/stories/sold-eiffel-tower)
- Died a federal prisoner on 11 March 1947, occupation listed as "apprentice salesman":
  [The Mob Museum](https://themobmuseum.org/blog/the-long-con-of-underworld-grifter-count-victor-lustig/)

Simplified for the joke: the certificate is a cartoon, not a copy (one source says the
real one used the alias Robert V. Miller); the dealer at the police station door, the
arrest and the newspaper headlines are invented pictures. Sources differ on how the
second sale ended, so the script says he "tried".

## Rebuild

    npm install
    bash tools/render.sh        # four browsers side by side, writes out/eiffel-tower.mp4

`src/scene.js` holds the shots and acting, `src/art.js` the characters, `src/post.js`
the ink, blur and colour. `node tools/stills.mjs OUT 1.2 20.8` renders single moments.
