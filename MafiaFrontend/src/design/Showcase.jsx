import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useTranslation } from 'react-i18next';
import { Lines, Media } from './Fx';
import { roleArt, cards } from './art';

const ROLES = ['mafia', 'detective', 'doctor', 'lady', 'citizen'];

export default function Showcase() {
  const { t, i18n } = useTranslation();
  const section = useRef(null);
  const track = useRef(null);
  const bar = useRef(null);

  // Vertikales Scrollen bewegt die Rollen horizontal (sticky statt pin)
  useEffect(() => {
    const ctx = gsap.context(() => {
      const distance = () => Math.max(0, track.current.scrollWidth - window.innerWidth);
      const size = () => { section.current.style.height = `${distance() + window.innerHeight}px`; };
      size();
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onRefreshInit: size }
      });
      tl.to(track.current, { x: () => -distance() }, 0).fromTo(bar.current, { scaleX: 0 }, { scaleX: 1 }, 0);
    });
    return () => ctx.revert();
  }, [i18n.language]);

  return (
    <>
      <section className="manifest">
        <Lines key={i18n.language} lines={t('showcase.headline', { returnObjects: true })} className="display-l" />
        <p>{t('showcase.intro')}</p>
      </section>

      <section ref={section} className="hscroll" aria-label={t('showcase.roles_title')}>
        <div className="hscroll-sticky">
          <div ref={track} className="hscroll-track">
            {ROLES.map((r) => (
              <article key={r} className={`role-panel role-${r}`}>
                <Media src={cards[r]} parallax={false} alt={t(`showcase.${r}_name`)} />
                <h3>{t(`showcase.${r}_name`)}</h3>
                <p>{t(`showcase.${r}_text`)}</p>
              </article>
            ))}
          </div>
          <div className="hscroll-bar"><i ref={bar} /></div>
        </div>
      </section>

      <section className="night-order">
        <Lines key={i18n.language} lines={t('showcase.order_title', { returnObjects: true })} className="display-m" />
        <ol>
          {t('showcase.order', { returnObjects: true }).map((step, i) => (
            <li key={i}><span className="meta">{String(i + 1).padStart(2, '0')}</span>{step}</li>
          ))}
        </ol>
        <Media src={roleArt.mafia} className="wide" />
      </section>
    </>
  );
}
