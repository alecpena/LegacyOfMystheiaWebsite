import { useEffect, useRef } from 'react';

interface Mote { x: number; y: number; r: number; vx: number; vy: number; ph: number; sp: number; tint: boolean }

/**
 * Sparse firefly-like specks that drift upward behind the page, mostly gold with a few in the page's tone colour.
 * Decorative only: it is hidden from assistive tech, skipped entirely when motion is reduced, and paused while the
 * tab is hidden. The tone colour is read from the `--atmos` CSS variable on the canvas.
 */
export function Motes() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let w = 0, h = 0, raf = 0, last = 0, motes: Mote[] = [];
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const make = (anywhere: boolean): Mote => ({
      x: rand(0, w), y: anywhere ? rand(0, h) : h + rand(4, 40), r: rand(0.8, 2.2),
      vx: rand(-4, 4), vy: -rand(5, 14), ph: rand(0, Math.PI * 2), sp: rand(0.5, 1.4), tint: Math.random() < 0.28,
    });
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 700 ? 14 : 30;
      motes = Array.from({ length: count }, () => make(true));
    };
    const tone = () => getComputedStyle(canvas).getPropertyValue('--atmos').trim() || '#e3cd92';

    let toneColor = tone();
    const draw = (t: number) => {
      const dt = Math.min((t - last) / 1000 || 0, 0.1); last = t;
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += (m.vx + Math.sin(t / 1800 * m.sp + m.ph) * 6) * dt;
        m.y += m.vy * dt;
        if (m.y < -20 || m.x < -20 || m.x > w + 20) Object.assign(m, make(false));
        const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t / 900 * m.sp + m.ph));
        const fade = Math.min(1, Math.max(0, m.y / 120), (h - m.y + 40) / 120);   // soft at top and bottom edges
        ctx.globalAlpha = a * Math.max(fade, 0);
        ctx.fillStyle = m.tint ? toneColor : '#f1dc9c';
        ctx.shadowColor = m.tint ? toneColor : '#e3b95a';
        ctx.shadowBlur = m.r * 6;
        ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { last = performance.now(); toneColor = tone(); raf = requestAnimationFrame(draw); }
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    raf = requestAnimationFrame(draw);
    // The tone changes when navigating between pages that share this shell's canvas.
    const ro = new MutationObserver(() => { toneColor = tone(); });
    if (canvas.parentElement) ro.observe(canvas.parentElement, { attributes: true, attributeFilter: ['data-atmos'] });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="v2-motes" aria-hidden="true" />;
}
