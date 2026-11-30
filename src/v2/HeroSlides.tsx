import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface HeroSlide { src: string; alt: string; mobileSrc?: string }

/** Landing hero slideshow: stacked images that crossfade, with previous/next arrows. */
export function HeroSlides({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const n = slides.length;
  const go = useCallback((d: number) => setI((c) => (c + d + n) % n), [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  return (
    <div className="v2-slides" role="group" aria-roledescription="carousel" aria-label="Landing illustrations">
      {slides.map((s, k) => (
        <picture key={s.src} className={`v2-slide${k === i ? ' is-active' : ''}`} aria-hidden={k !== i}>
          {s.mobileSrc && <source media="(max-width: 860px)" srcSet={s.mobileSrc} />}
          <img className="v2-hero-img" src={s.src} alt={k === i ? s.alt : ''} decoding="async" loading={k === 0 ? 'eager' : 'lazy'} {...(k === 0 ? ({ fetchpriority: 'high' } as object) : {})} />
        </picture>
      ))}
      {n > 1 && (
        <>
          <button type="button" className="v2-slide-arrow prev" onClick={() => go(-1)} aria-label="Previous illustration"><ChevronLeft size={22} aria-hidden="true" /></button>
          <button type="button" className="v2-slide-arrow next" onClick={() => go(1)} aria-label="Next illustration"><ChevronRight size={22} aria-hidden="true" /></button>
        </>
      )}
      <span className="v2-sr-only" aria-live="polite">{`Illustration ${i + 1} of ${n}`}</span>
    </div>
  );
}
