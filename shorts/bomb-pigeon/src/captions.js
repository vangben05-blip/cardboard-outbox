// Captions: one word at a time. A word that would flash by too fast to read (under MIN seconds) shares the screen with the next one.
import raw from './words.json' with { type: 'json' };
const MIN = 0.15, MAX = 14;
export const lines = [];
for (let i = 0; i < raw.length; i++) {
  const [w, s, e] = raw[i], n = raw[i + 1], own = (n ? n[1] : e) - s, stop = /[.,?!]$/;
  if (n && own < MIN && !stop.test(w) && (w + ' ' + n[0]).length <= MAX) { lines.push({ t: w + ' ' + n[0], n: 2, s, e: n[2] }); i++; }
  else lines.push({ t: w, n: 1, s, e });
}
