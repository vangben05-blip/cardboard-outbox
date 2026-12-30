import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Audio, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { buildFilm, FPS, DURATION } from './scene.js';
import { pop } from './art.js';
import raw from './words.json';
const words = raw.reduce((a, [w, s, e]) => { if (w.startsWith(',')) { a.at(-1).w += w; a.at(-1).e = e; } else a.push({ w, s, e }); return a; }, []);
// small captions, one or two words at a time, like the references
const lines = []; let cur = [];
for (const x of words) { if (cur.length && [...cur, x].map((y) => y.w).join(' ').length > 11) { lines.push(cur); cur = []; } cur.push(x); if (cur.length === 2 || /[.,?!]$/.test(x.w)) { lines.push(cur); cur = []; } }
if (cur.length) lines.push(cur);
const Captions = () => {
  const t = useCurrentFrame() / FPS, i = lines.findLastIndex((l) => t >= l[0].s - 0.03); if (i < 0) return null;
  const l = lines[i]; if (t > l.at(-1).e + 0.35) return null;
  return <div style={{ position: 'absolute', left: 60, right: 60, top: 1322, textAlign: 'center', font: '900 68px Mont', color: '#fff', WebkitTextStroke: '13px #120c18', paintOrder: 'stroke fill', textShadow: '0 5px 6px rgba(0,0,0,.55)', transform: `scale(${0.9 + 0.1 * pop(t, l[0].s - 0.04, 0.12)})` }}>{l.map((x) => x.w).join(' ')}</div>;
};
const Film = ({ scale }) => {
  const { width, height } = useVideoConfig(), frame = useCurrentFrame(), ref = useRef(null), film = useRef(null);
  const [ready, setReady] = useState(false); const handle = useMemo(() => delayRender('fonts'), []);
  useLayoutEffect(() => { Promise.all([['Mont', 'montserrat'], ['Play', 'playfair-display']].map(([n, f]) => new FontFace(n, `url(${staticFile(f + '-latin-900-normal.woff2')})`).load())).then((f) => { f.forEach((x) => document.fonts.add(x)); setReady(true); }); }, []);
  useLayoutEffect(() => { if (!ready) return; film.current ??= buildFilm(ref.current, Math.round(width * scale), Math.round(height * scale)); film.current(frame); continueRender(handle); }, [ready, frame]);
  return <AbsoluteFill style={{ background: '#000' }}><canvas ref={ref} style={{ width, height }} />{ready && <Captions />}<Audio src={staticFile('mix.wav')} /></AbsoluteFill>;
};
registerRoot(() => <Composition id="Film" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(FPS * DURATION)} defaultProps={{ scale: 1 }} />);
