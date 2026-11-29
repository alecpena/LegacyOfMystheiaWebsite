import type { PlaceholderArt as Art } from '../types/article';

/** Decorative placeholder illustrations. Replace with commissioned art; they carry no meaning. */
export function RegionArt({ art }: { art: Art }) {
  // Crossroads and mist have hero scenes only; their cards stay plain gradients.
  if (art === 'none' || art === 'crossroads' || art === 'mist' || art === 'orbs' || art === 'rift') return null;
  return (
    <svg className="v2-region-art" viewBox="0 0 400 300" preserveAspectRatio={art === 'tree' ? 'xMidYMin slice' : 'xMidYMax slice'} aria-hidden="true" focusable="false">
      {art === 'sun' && (<><circle cx="290" cy="90" r="42" fill="#fbe6a8" opacity=".85" /><path d="M0 300V190L60 150 120 200 190 120 260 210 330 160 400 210V300Z" fill="#7a5a1c" opacity=".8" /><path d="M0 300V230L90 190 170 240 250 200 340 250 400 225V300Z" fill="#4a3510" /></>)}
      {art === 'dunes' && (<><path d="M0 300V200Q100 130 200 200T400 190V300Z" fill="#6d3516" /><path d="M0 300V250Q120 200 240 250T400 240V300Z" fill="#3b1c0b" /></>)}
      {art === 'tree' && (<><rect x="192" y="90" width="16" height="210" fill="#0c2a17" /><circle cx="200" cy="90" r="90" fill="#1c5a35" opacity=".85" /><circle cx="130" cy="140" r="56" fill="#21683d" opacity=".8" /><circle cx="272" cy="136" r="58" fill="#21683d" opacity=".8" /></>)}
      {art === 'peaks' && (<><path d="M0 300V160L80 90 140 150 220 60 300 140 400 100V300Z" fill="#2f2656" /><path d="M0 300V230L120 190 240 235 400 190V300Z" fill="#171230" /></>)}
    </svg>
  );
}
