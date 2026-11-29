import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { buildInfo } from '../data/archive';
import { GALLERY_HINT, HEADER_SPECS, HERO_HINT, PORTRAIT_HINT, SLOTS } from './imageSlots';
import type { Article, ImageRef } from '../types/article';

/** Whether this build shows author guidance for empty slots (never in a public build). */
export const showSlotGuides = (): boolean => buildInfo.mode !== 'public';

/** True when the right-hand column has anything to show: real images, or guides in a preview build. */
export function hasImageRail(article: Article): boolean {
  const p = article.presentation;
  return !!p?.portrait || !!p?.gallery?.length || showSlotGuides();
}

function SlotGuide({ ratioClass, title, spec, hint, field }: { ratioClass: string; title: string; spec: string; hint: string; field: string }) {
  return (
    <div className={`v2-slot ${ratioClass}`} role="note" aria-label={`Image slot: ${title}, ${spec}`}>
      <ImagePlus size={26} aria-hidden="true" />
      <strong>{title}</strong>
      <span className="v2-slot-spec">{spec}</span>
      <span className="v2-slot-hint">{hint}</span>
      <code>{field}</code>
    </div>
  );
}

/** Accessible lightbox built on the native <dialog>: Esc closes, ←/→ move, focus is trapped by the browser. */
function Lightbox({ images, index, onClose, onMove }: { images: ImageRef[]; index: number; onClose: () => void; onMove: (d: number) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const img = images[index];
  return (
    <dialog
      ref={ref}
      className="v2-lightbox"
      aria-label={img.alt}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') onMove(1); if (e.key === 'ArrowLeft') onMove(-1); }}
    >
      <figure>
        <img src={img.src} alt={img.alt} />
        {(img.caption || img.credit) && <figcaption>{img.caption}{img.caption && img.credit ? ' · ' : ''}{img.credit && <span className="v2-credit">{img.credit}</span>}</figcaption>}
      </figure>
      <button type="button" className="v2-lb-close" aria-label="Close image" onClick={onClose}><X size={20} aria-hidden="true" /></button>
      {images.length > 1 && (
        <>
          <button type="button" className="v2-lb-prev" aria-label="Previous image" onClick={() => onMove(-1)}><ChevronLeft size={22} aria-hidden="true" /></button>
          <button type="button" className="v2-lb-next" aria-label="Next image" onClick={() => onMove(1)}><ChevronRight size={22} aria-hidden="true" /></button>
        </>
      )}
    </dialog>
  );
}

/**
 * Right-hand image column for profile pages. Real images (presentation.portrait / presentation.gallery) are shown
 * as soon as they exist. Empty slots show a labelled guide with the size and field name in preview builds, and
 * disappear in public builds so readers never see a placeholder.
 */
export function ImageRail({ article, kind }: { article: Article; kind: 'peoples' | 'factions' | 'regions' | 'articles' }) {
  const p = article.presentation;
  const guides = showSlotGuides();
  const gallery = p?.gallery ?? [];
  const [open, setOpen] = useState<number | null>(null);
  if (!hasImageRail(article)) return null;

  return (
    <aside className="v2-irail" aria-label="Images" tabIndex={0}>
      {p?.portrait ? (
        <figure className="v2-ifig">
          <img className="v2-iportrait" src={p.portrait.src} alt={p.portrait.alt} loading="lazy" width={1200} height={1500} />
          {(p.portrait.caption || p.portrait.credit) && <figcaption>{p.portrait.caption}{p.portrait.caption && p.portrait.credit ? ' ' : ''}{p.portrait.credit && <span className="v2-credit">{p.portrait.credit}</span>}</figcaption>}
        </figure>
      ) : guides && (
        <SlotGuide ratioClass="r45" title="Portrait" spec={`${SLOTS.portrait.ratio} · ${SLOTS.portrait.size}`} hint={PORTRAIT_HINT[kind]} field={SLOTS.portrait.field} />
      )}

      {gallery.length > 0 ? (
        <div>
          <div className="v2-gallery-head"><span>Gallery</span><span>{gallery.length} image{gallery.length === 1 ? '' : 's'}</span></div>
          <ul className="v2-thumbs">
            {gallery.map((g, i) => (
              <li key={g.src}>
                <button type="button" onClick={() => setOpen(i)} aria-label={`Open image ${i + 1} of ${gallery.length}: ${g.alt}`}>
                  <img src={g.src} alt="" loading="lazy" width={1500} height={1000} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : guides && (
        <SlotGuide ratioClass="r32" title={`Gallery (up to ${SLOTS.gallery.max})`} spec={`${SLOTS.gallery.ratio} · ${SLOTS.gallery.size}`} hint={GALLERY_HINT} field={SLOTS.gallery.field} />
      )}

      {guides && (
        <div className="v2-specs" role="note">
          <h2 className="v2-panel-title">Image guide (preview builds only)</h2>
          <dl>
            <div><dt>Header image</dt><dd>{HEADER_SPECS.page.desktop.size} desktop, {HEADER_SPECS.page.mobile.size} mobile<br /><small>{HERO_HINT} Safe area: {HEADER_SPECS.page.desktop.safe}.</small><br /><code>{SLOTS.hero.field}</code></dd></div>
            <div><dt>Portrait</dt><dd>{SLOTS.portrait.size}<br /><code>{SLOTS.portrait.field}</code></dd></div>
            <div><dt>Gallery</dt><dd>{SLOTS.gallery.size}, up to {SLOTS.gallery.max}<br /><code>{SLOTS.gallery.field}</code></dd></div>
          </dl>
          <p>Put files in <code>public/art/{article.id}/</code>, reference them as <code>/art/{article.id}/portrait.webp</code>, and give every image alt text. AVIF/WebP, no text in the image.</p>
        </div>
      )}

      {open !== null && gallery[open] && (
        <Lightbox images={gallery} index={open} onClose={() => setOpen(null)} onMove={(d) => setOpen((i) => (i === null ? i : (i + d + gallery.length) % gallery.length))} />
      )}
    </aside>
  );
}
