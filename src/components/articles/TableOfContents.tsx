import { useEffect, useState } from 'react';

/** Table of contents with a scroll-spy that marks the section currently in view. */
export function TableOfContents({ items }: { items: { id: string; heading: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-90px 0px -65% 0px' },
    );
    for (const { id } of items) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;
  return (
    <nav className="panel toc-details-wrap" aria-label="Contents">
      <details className="toc-details" open>
        <summary>Contents</summary>
        <h2 className="toc-heading">Contents</h2>
        <div className="toc">
          <ol>
            {items.map((item, i) => (
              <li key={item.id}>
                <a href={`#${item.id}`} aria-current={active === item.id ? 'true' : undefined}>{i + 1}. {item.heading}</a>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </nav>
  );
}
