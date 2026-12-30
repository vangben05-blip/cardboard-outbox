import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Audio, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { buildFilm, FPS, DURATION } from './scene.js';
import { pop } from './art.js';
import { lines } from './captions.js';
import { FIRED } from './script.js';
// the whole screen goes see-through red when the FIRED stamp lands, and clears as the closing question starts
const Red = () => {
  const d = useCurrentFrame() / FPS - FIRED; if (d < 0 || d > 1.3) return null;
  const a = (0.34 + 0.3 * Math.max(0, 1 - d / 0.22)) * Math.min(1, (1.3 - d) / 0.35);
  return <AbsoluteFill style={{ background: `rgba(226,12,20,${a.toFixed(3)})` }} />;
};
const Captions = () => {
  const t = useCurrentFrame() / FPS, i = lines.findLastIndex((l) => t >= l.s - 0.004); if (i < 0) return null;
  const l = lines[i]; if (t > l.e + 0.35) return null;
  return <div style={{ position: 'absolute', left: 60, right: 60, top: 1322, textAlign: 'center', font: '900 68px Mont', color: '#fff', WebkitTextStroke: '13px #120c18', paintOrder: 'stroke fill', textShadow: '0 5px 6px rgba(0,0,0,.55)', transform: `scale(${0.9 + 0.1 * pop(t, l.s - 0.04, 0.12)})` }}>{l.t}</div>;
};
// layer: all, film (no captions) or captions (see-through), so captions can change without drawing the film again
const Film = ({ scale, layer }) => {
  const { width, height } = useVideoConfig(), frame = useCurrentFrame(), ref = useRef(null), film = useRef(null);
  const [ready, setReady] = useState(false); const handle = useMemo(() => delayRender('fonts'), []);
  useLayoutEffect(() => { Promise.all([['Mont', 'montserrat'], ['Play', 'playfair-display']].map(([n, f]) => new FontFace(n, `url(${staticFile(f + '-latin-900-normal.woff2')})`).load())).then((f) => { f.forEach((x) => document.fonts.add(x)); setReady(true); }); }, []);
  useLayoutEffect(() => { if (!ready) return; if (layer === 'captions') { continueRender(handle); return; } film.current ??= buildFilm(ref.current, Math.round(width * scale), Math.round(height * scale)); film.current(frame); continueRender(handle); }, [ready, frame]);
  return <AbsoluteFill style={{ background: layer === 'captions' ? 'transparent' : '#000' }}><canvas ref={ref} style={{ width, height }} />{layer !== 'captions' && <Red />}{ready && layer !== 'film' && <Captions />}<Audio src={staticFile('mix.wav')} /></AbsoluteFill>;
};
registerRoot(() => <Composition id="Film" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={Math.round(FPS * DURATION)} defaultProps={{ scale: 1, layer: 'all' }} />);
