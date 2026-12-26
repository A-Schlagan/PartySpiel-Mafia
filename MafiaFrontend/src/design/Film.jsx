import React, { useEffect, useMemo, useRef, useState } from 'react';
import { play, stop, recent } from './audio';
import { Lines } from './Fx';

// Vollbild-Filmsequenz. Das Video ist stumm, der Ton laeuft synchron ueber WebAudio.
export function Film({ src, poster, audio, skip, onDone }) {
  const video = useRef(null);
  const done = useRef(false);
  const [blocked, setBlocked] = useState(false);
  const finish = () => { if (done.current) return; done.current = true; stop('film'); onDone(); };
  const start = () => video.current.play().then(() => setBlocked(false)).catch(() => setBlocked(true));
  useEffect(() => { start(); return () => stop('film'); }, []);
  return (
    <div className="film">
      <div className="stage">
        <video ref={video} src={src} poster={poster} muted playsInline preload="auto"
          onPlaying={() => audio && play(audio, 'film', video.current.currentTime)}
          onWaiting={() => stop('film')} onEnded={finish} onError={finish} />
      </div>
      {blocked && <button className="film-play" onClick={start} aria-label="play">▶</button>}
      <button className="film-skip" onClick={finish}>{skip}</button>
    </div>
  );
}

// Einschussloch mit Rissen
function Hole({ seed, className }) {
  const paths = useMemo(() => {
    let s = seed;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const rays = Array.from({ length: 15 }, (_, i) => {
      const a = (i + rnd() * 0.7) / 15 * Math.PI * 2;
      const len = 70 + rnd() * 190;
      return [0.08, 0.3, 0.62, 1].map((u) => {
        const j = a + (rnd() - 0.5) * 0.16;
        return [Math.cos(j) * len * u, Math.sin(j) * len * u];
      });
    });
    const d = (pts) => 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L');
    return {
      rays: rays.map(d),
      rings: [1, 2].map((k) => d(rays.map((r) => r[k])) + 'Z'),
      core: d(rays.map((r) => r[0].map((v) => v * (1 + rnd())))) + 'Z'
    };
  }, [seed]);
  return (
    <svg className={`hole ${className}`} viewBox="-270 -270 540 540" aria-hidden="true">
      {paths.rays.map((d, i) => <path key={i} d={d} />)}
      {paths.rings.map((d, i) => <path key={'r' + i} d={d} className="ring" />)}
      <path d={paths.core} className="core" />
    </svg>
  );
}

export function DeathScreen({ title, text }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!recent('fx/shots', 2500)) play('fx/shots');
      play('fx/glass', 'glass');
      navigator.vibrate?.([80, 480, 120]);
    }, 100);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="dead-overlay">
      <Hole seed={7} className="one" />
      <Hole seed={31} className="two" />
      <Lines lines={title.split(' ')} className="display-xl blood" delay={1.1} />
      <p className="lead">{text}</p>
    </div>
  );
}
