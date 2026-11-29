import { useEffect, useRef, useState } from 'react';

/**
 * Renders children only once the box is near the viewport. Used for heavy decoration (the map artwork): an SVG
 * <image> is downloaded even inside a hidden (display: none) ancestor, so without this, phones fetch art they never
 * show, competing with the page's hero image. The box keeps its aspect ratio so nothing shifts when the art appears.
 */
export function LazyMount({ children, ratio, rootMargin = '300px', className }: { children: React.ReactNode; ratio: number; rootMargin?: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const el = ref.current;
    if (show || !el) return;
    const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { setShow(true); io.disconnect(); } }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [show, rootMargin]);

  return <div ref={ref} className={className} style={show ? undefined : { aspectRatio: String(ratio) }}>{show ? children : null}</div>;
}
