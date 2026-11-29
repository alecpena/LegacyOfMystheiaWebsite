import { useEffect, useRef, useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { copyText, pageUrl, prefersNativeShare } from './share';

/** Share this page: the native share sheet on phones, otherwise copies the link (and says so). */
export function ShareButton({ title, text }: { title: string; text?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = (s: 'copied' | 'failed') => { setState(s); clearTimeout(timer.current); timer.current = setTimeout(() => setState('idle'), 2200); };

  const share = async () => {
    const url = pageUrl(window.location);
    if (prefersNativeShare()) {
      try { await navigator.share({ title, text, url }); return; } catch (e) { if ((e as DOMException).name === 'AbortError') return; }
    }
    flash((await copyText(url)) ? 'copied' : 'failed');
  };

  const Icon = state === 'copied' ? Check : Share2;
  return (
    <>
      <button type="button" className={`v2-save v2-share${state === 'copied' ? ' on' : ''}`} onClick={share}>
        <Icon size={14} aria-hidden="true" />
        <span>{state === 'copied' ? 'Link copied' : 'Share'}</span>
        <span className="sr-only"> {title}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">{state === 'copied' ? 'Link copied to the clipboard.' : state === 'failed' ? 'Could not copy the link. Copy it from the address bar.' : ''}</span>
    </>
  );
}

/** A small "copy link to this section" button that sits beside a heading (not inside it, so the heading's name stays clean). */
export function HeadingLink({ id, label }: { id: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <>
      <button
        type="button"
        className={`v2-hlink${copied ? ' on' : ''}`}
        aria-label={copied ? `Copied link to the section ${label}` : `Copy link to the section ${label}`}
        onClick={async () => {
          const ok = await copyText(pageUrl(window.location, id));
          setCopied(ok); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 2000);
        }}
      >
        {copied ? <Check size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
        {copied && <span className="v2-hlink-note" aria-hidden="true">Copied</span>}
      </button>
      <span className="sr-only" role="status" aria-live="polite">{copied ? 'Link copied to the clipboard.' : ''}</span>
    </>
  );
}
