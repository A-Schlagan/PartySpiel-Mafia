import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia('(pointer: fine)').matches;

// Zeilenweise maskierte Einblendung
export function Lines({ as: Tag = 'h2', lines, className = '', delay = 0 }) {
  const ref = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`lines ${on ? 'is-in' : ''} ${className}`}>
      {[].concat(lines).filter(Boolean).map((line, i) => (
        <span className="line-mask" key={`${i}-${line}`}>
          <span className="line" style={{ transitionDelay: `${delay + i * 0.09}s` }}>{line}</span>
        </span>
      ))}
    </Tag>
  );
}

// Bild/Video mit Scroll-Parallax (1.15 -> 1.0)
export function Media({ src, video, poster, className = '', parallax = true, alt = '', once = false }) {
  const box = useRef(null);
  useEffect(() => {
    if (!parallax || calm()) return;
    const el = box.current.firstElementChild;
    const tween = gsap.fromTo(el, { scale: 1.15 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: box.current, start: 'top bottom', end: 'center center', scrub: 0.6 }
    });
    return () => { tween.scrollTrigger?.kill(); tween.kill(); };
  }, [parallax]);
  return (
    <div ref={box} className={`media ${className}`}>
      {video
        ? <video src={video} poster={poster} autoPlay muted loop={!once} playsInline aria-hidden="true" />
        : <img src={src} alt={alt} draggable="false" />}
    </div>
  );
}

// Magnetischer Button-Effekt (nur mit Maus)
export function Magnetic({ children, strength = 0.28 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!finePointer() || calm()) return;
    const el = ref.current;
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'expo.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'expo.out' });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * strength * 0.5);
      y((e.clientY - r.top - r.height / 2) * strength);
    };
    const leave = () => { x(0); y(0); };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
  }, [strength]);
  return <div ref={ref} className="magnetic">{children}</div>;
}

// Filmkorn + eigener Cursor, liegt ueber der ganzen App
export function Atmosphere() {
  const grain = useRef(null);
  const cursor = useRef(null);

  useEffect(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 180;
    const g = c.getContext('2d');
    const img = g.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    grain.current.style.backgroundImage = `url(${c.toDataURL()})`;
  }, []);

  useEffect(() => {
    if (!finePointer()) return;
    const el = cursor.current;
    document.documentElement.classList.add('has-cursor');
    const x = gsap.quickTo(el, 'x', { duration: 0.25, ease: 'expo.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.25, ease: 'expo.out' });
    const move = (e) => {
      el.classList.add('seen');
      x(e.clientX); y(e.clientY);
      el.classList.toggle('grow', !!e.target.closest?.('button, a, label, input, [data-hover]'));
    };
    window.addEventListener('pointermove', move);
    return () => { window.removeEventListener('pointermove', move); document.documentElement.classList.remove('has-cursor'); };
  }, []);

  return (
    <>
      <div ref={grain} className="grain" aria-hidden="true" />
      <div ref={cursor} className="cursor" aria-hidden="true" />
    </>
  );
}
