// The narration, and a clock that turns "when he says this phrase" into seconds.
// words.json holds real word timings once the voice is recorded; until then tools/estimate.mjs writes estimates.
import words from './words.json' with { type: 'json' };
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9' ]/g, '').trim();
const W = words.map((w) => norm(w[0]));
let from = 0;
export const cue = (phrase) => { const p = norm(phrase).split(/\s+/); for (let i = from; i < W.length; i++) if (p.every((x, k) => W[i + k] === x)) { from = i + 1; return i ? words[i][1] : 0; } throw new Error('phrase not in the narration (or out of order): ' + phrase); };
export const STAMP = words[words.findIndex((w) => /^cancel/.test(w[0]))][2]; // CANCELLED lands on this word
const last = words.findLastIndex((w) => w[0] === 'So,');
export const FIRED = words[last - 1][2] + 0.62; // the FIRED stamp lands in the silence before the closing question
export const END = words.at(-1)[2] + 0.9;
