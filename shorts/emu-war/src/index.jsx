import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Audio, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { buildFilm, FPS, DURATION } from './scene.js';
import { pop } from './art.js';
import raw from './words.json';

// "20" + ",000" -> "20,000", then lines of up to three words that break at punctuation
const words = raw.reduce((a, [w, s, e]) => { if (w.startsWith(',')) { a.at(-1).w += w; a.at(-1).e = e; } else a.push({ w, s, e }); return a; }, []);
const lines = []; let cur = [];
for (const x of words) {
  if (cur.length && [...cur, x].map((y) => y.w).join(' ').length > 16) { lines.push(cur); cur = []; }
  cur.push(x); if (cur.length === 3 || /[.,?!]$/.test(x.w) || cur.map((y) => y.w).join(' ').length > 13) { lines.push(cur); cur = []; }
}
if (cur.length) lines.push(cur);

const Captions = () => {
  const t = useCurrentFrame() / FPS;
  const i = lines.findLastIndex((l) => t >= l[0].s - 0.04);
  if (i < 0) return null;
  const l = lines[i]; if (t > l.at(-1).e + 0.5) return null;
  const k = pop(t, l[0].s - 0.06, 0.16);
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 1400, textAlign: 'center', font: '400 104px Lucky', lineHeight: 1.05, transform: `scale(${0.82 + 0.18 * k})` }}>
      {l.map((x, j) => <span key={j} style={{ display: 'inline-block', margin: '0 13px', color: t >= x.s - 0.03 ? (t < (l[j + 1]?.s ?? 1e9) - 0.03 ? '#ffd83d' : '#fff') : '#fff', WebkitTextStroke: '18px #1a1026', paintOrder: 'stroke fill', textShadow: '0 9px 0 #1a1026', textTransform: 'uppercase' }}>{x.w.replace(/[.,]$/, '')}</span>)}
    </div>
  );
};

const Film = ({ scale }) => {
  const { width, height } = useVideoConfig(), frame = useCurrentFrame(), ref = useRef(null), film = useRef(null);
  const [ready, setReady] = useState(false); const handle = useMemo(() => delayRender('font'), []);
  useLayoutEffect(() => {
    const f = new FontFace('Lucky', `url(${staticFile('luckiest-guy.woff2')})`);
    f.load().then((x) => { document.fonts.add(x); setReady(true); });
  }, []);
  useLayoutEffect(() => {
    if (!ready) return;
    film.current ??= buildFilm(ref.current, Math.round(width * scale), Math.round(height * scale));
    film.current(frame); continueRender(handle);
  }, [ready, frame]);
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <canvas ref={ref} style={{ width, height }} />
      {ready && <Captions />}
      <Audio src={staticFile('mix.wav')} />
    </AbsoluteFill>
  );
};
registerRoot(() => <Composition id="EmuWar" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={FPS * DURATION} defaultProps={{ scale: 1 }} />);
