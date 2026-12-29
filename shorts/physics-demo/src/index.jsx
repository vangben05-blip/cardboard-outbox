import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Composition, continueRender, delayRender, registerRoot, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { buildFilm, FPS, DURATION } from './scene.js';
const Film = () => {
  const { width, height } = useVideoConfig(), frame = useCurrentFrame(), ref = useRef(null), film = useRef(null);
  const [ready, setReady] = useState(false), handle = useMemo(() => delayRender('font'), []);
  useLayoutEffect(() => { new FontFace('Mont', `url(${staticFile('montserrat-latin-900-normal.woff2')})`).load().then((f) => { document.fonts.add(f); setReady(true); }); }, []);
  useLayoutEffect(() => { if (!ready) return; film.current ??= buildFilm(ref.current, width, height); film.current(frame); continueRender(handle); }, [ready, frame]);
  return <AbsoluteFill style={{ background: '#000' }}><canvas ref={ref} style={{ width, height }} /></AbsoluteFill>;
};
registerRoot(() => <Composition id="Physics" component={Film} width={1080} height={1920} fps={FPS} durationInFrames={FPS * DURATION} />);
