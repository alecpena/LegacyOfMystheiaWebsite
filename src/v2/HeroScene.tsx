import type { PlaceholderArt } from '../types/article';

/**
 * Full-width hero backdrop per region (1440 × 610 artboard). Placeholder illustrations: they carry no lore and are
 * replaced by `presentation.hero` art when it is supplied. Keep the lower third quiet; the fact strip sits there.
 */
export function HeroScene({ art }: { art: PlaceholderArt }) {
  return (
    <svg className="v2-hero-scene" viewBox="0 0 1440 610" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="hs-glow"><stop offset="0" stopColor="#fff0b8" /><stop offset=".4" stopColor="#f4d27a" stopOpacity=".5" /><stop offset="1" stopColor="#f4d27a" stopOpacity="0" /></radialGradient>
        <radialGradient id="hs-cool"><stop offset="0" stopColor="#e6f4ff" stopOpacity=".7" /><stop offset="1" stopColor="#e6f4ff" stopOpacity="0" /></radialGradient>
      </defs>
      {art === 'sun' && (<>
        <circle cx="1060" cy="300" r="300" fill="url(#hs-glow)" /><circle cx="1060" cy="300" r="70" fill="#fbe6a8" /><circle cx="1060" cy="300" r="190" fill="none" stroke="#fff0b8" strokeOpacity=".22" />
        <path d="M0 520 L160 400 L300 470 L470 330 L620 450 L760 380 L930 500 L1090 400 L1260 480 L1440 420 V610 H0Z" fill="#8a6419" opacity=".75" />
        <path d="M0 570 L200 500 L400 560 L640 480 L900 565 L1160 505 L1440 560 V610 H0Z" fill="#4b3410" />
      </>)}
      {art === 'dunes' && (<>
        <circle cx="1090" cy="330" r="240" fill="url(#hs-glow)" opacity=".8" /><circle cx="1090" cy="330" r="54" fill="#f6c590" />
        <path d="M0 470 Q220 380 440 470 T880 450 T1440 440 V610 H0Z" fill="#8a4a22" opacity=".85" />
        <path d="M0 540 Q260 470 520 545 T1040 530 T1440 520 V610 H0Z" fill="#5a2c12" /><path d="M0 590 Q300 545 640 590 T1440 580 V610 H0Z" fill="#33170a" />
      </>)}
      {art === 'tree' && (<>
        <circle cx="1060" cy="270" r="330" fill="url(#hs-cool)" opacity=".35" />
        <rect x="1038" y="250" width="44" height="360" fill="#0d2d19" />
        <circle cx="1060" cy="230" r="190" fill="#1c5a35" opacity=".9" /><circle cx="930" cy="310" r="120" fill="#21683d" opacity=".85" /><circle cx="1195" cy="300" r="124" fill="#21683d" opacity=".85" /><circle cx="1060" cy="140" r="96" fill="#2a7a49" opacity=".8" />
        <path d="M0 540 Q300 470 620 545 T1440 520 V610 H0Z" fill="#17402a" /><path d="M0 590 Q400 550 800 590 T1440 580 V610 H0Z" fill="#0c2216" />
      </>)}
      {art === 'peaks' && (<>
        <circle cx="1040" cy="250" r="64" fill="#d9d0f2" opacity=".9" /><circle cx="1040" cy="250" r="220" fill="url(#hs-cool)" opacity=".28" />
        <path d="M0 520 L140 380 L240 460 L420 260 L560 440 L700 330 L860 470 L1040 300 L1220 460 L1330 390 L1440 470 V610 H0Z" fill="#3c3170" opacity=".9" />
        <path d="M0 570 L180 470 L360 550 L600 460 L860 560 L1120 480 L1440 560 V610 H0Z" fill="#1b1538" />
      </>)}
      {art === 'crossroads' && (<>
        <circle cx="720" cy="300" r="260" fill="url(#hs-cool)" opacity=".4" />
        <g stroke="#8cc7cf" strokeOpacity=".55" strokeWidth="3" fill="none"><path d="M720 610 L720 330" /><path d="M720 330 Q520 300 220 330" /><path d="M720 330 Q920 300 1220 330" /><path d="M720 330 Q700 220 720 90" /></g>
        <circle cx="720" cy="330" r="26" fill="#bfe3e8" opacity=".85" /><circle cx="720" cy="330" r="64" fill="none" stroke="#bfe3e8" strokeOpacity=".3" />
        <path d="M0 560 Q360 520 720 560 T1440 550 V610 H0Z" fill="#0f2b30" />
      </>)}
      {art === 'mist' && (<>
        <g fill="#cfdcdc"><ellipse cx="400" cy="300" rx="420" ry="46" opacity=".16" /><ellipse cx="1000" cy="360" rx="520" ry="54" opacity=".14" /><ellipse cx="700" cy="440" rx="640" ry="60" opacity=".16" /></g>
        <path d="M0 500 L220 420 L360 480 L560 380 L760 470 L960 400 L1180 480 L1440 410 V610 H0Z" fill="#33403f" opacity=".85" />
        <path d="M0 570 L260 520 L560 575 L900 525 L1440 580 V610 H0Z" fill="#192322" />
      </>)}
      {art === 'orbs' && (<>
        <circle cx="720" cy="300" r="320" fill="url(#hs-cool)" opacity=".35" />
        <g fill="none" stroke="#e6f4ff" strokeOpacity=".28"><circle cx="1000" cy="300" r="150" /><circle cx="1000" cy="300" r="230" /><circle cx="1000" cy="300" r="310" /></g>
        <circle cx="1000" cy="300" r="64" fill="#e6f4ff" opacity=".85" /><circle cx="1000" cy="300" r="120" fill="url(#hs-cool)" />
        <circle cx="1210" cy="190" r="26" fill="#e6f4ff" opacity=".6" /><circle cx="820" cy="420" r="18" fill="#e6f4ff" opacity=".5" /><circle cx="1130" cy="440" r="12" fill="#e6f4ff" opacity=".45" />
        <path d="M0 560 Q360 520 720 560 T1440 550 V610 H0Z" fill="#0c1218" />
      </>)}
      {art === 'rift' && (<>
        <g fill="#0b0813"><ellipse cx="900" cy="330" rx="520" ry="150" opacity=".55" /></g>
        <path d="M1010 40 L970 180 L1040 260 L960 360 L1020 470 L990 610" stroke="#bda6ff" strokeOpacity=".75" strokeWidth="5" fill="none" />
        <path d="M1010 40 L970 180 L1040 260 L960 360 L1020 470 L990 610" stroke="#bda6ff" strokeOpacity=".25" strokeWidth="26" fill="none" />
        <path d="M0 520 L220 440 L420 500 L640 420 L860 510 L1140 430 L1440 500 V610 H0Z" fill="#1a1230" opacity=".9" />
        <path d="M0 575 L320 540 L700 585 L1100 545 L1440 580 V610 H0Z" fill="#0d0919" />
      </>)}
      {art === 'none' && <path d="M0 560 Q360 520 720 560 T1440 550 V610 H0Z" fill="#101814" />}
    </svg>
  );
}
