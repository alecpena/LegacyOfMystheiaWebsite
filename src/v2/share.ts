// Sharing helpers: the address to share (never including a transient #hash unless asked) and a copy that works
// without the async Clipboard API (older browsers, non-secure contexts, blocked permission).

/** The page's own address, so a link copied from a deployed site points at that site, with an optional #section. */
export function pageUrl(loc: { origin: string; pathname: string; search: string }, hash = ''): string {
  return `${loc.origin}${loc.pathname}${loc.search}${hash ? `#${hash.replace(/^#/, '')}` : ''}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the legacy path */ }
  try {
    const box = document.createElement('textarea');
    box.value = text;
    box.setAttribute('readonly', '');
    box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(box);
    box.select();
    const ok = document.execCommand('copy');
    box.remove();
    return ok;
  } catch { return false; }
}

/** Touch devices have a native share sheet worth using; on desktop, copying the link is what people expect. */
export const prefersNativeShare = (): boolean =>
  typeof navigator.share === 'function' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
