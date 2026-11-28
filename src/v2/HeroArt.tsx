/** Layered night-sky and mountain backdrop for the V2 hero. Pure decoration. */
export function HeroArt() {
  return (
    <svg className="v2-hero-art" viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="v2sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f6e2a8" />
          <stop offset=".35" stopColor="#e3c27a" stopOpacity=".55" />
          <stop offset="1" stopColor="#e3c27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill="#e9e0c4" opacity=".7">
        {[[160, 120, 1.3], [360, 70, 1], [560, 150, 1.4], [900, 90, 1.2], [1180, 140, 1.4], [1320, 60, 1], [740, 40, 1], [1040, 200, 1], [250, 220, 1], [470, 40, 1], [1250, 250, 1]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
      <circle cx="1040" cy="430" r="260" fill="url(#v2sun)" />
      <circle cx="1040" cy="430" r="58" fill="#f1dc9f" />
      <circle cx="1040" cy="430" r="170" fill="none" stroke="#e3cd92" strokeOpacity=".25" />
      <circle cx="1040" cy="430" r="250" fill="none" stroke="#e3cd92" strokeOpacity=".12" />
      <path d="M0 640 L180 520 L300 590 L470 430 L610 560 L720 500 L880 620 L1010 520 L1180 610 L1300 540 L1440 600 V820 H0Z" fill="#2c3d33" opacity=".9" />
      <path d="M0 700 L140 620 L280 690 L430 600 L600 700 L760 640 L920 720 L1100 650 L1260 720 L1440 670 V820 H0Z" fill="#1d2b23" />
      <path d="M0 770 L200 730 L420 780 L700 740 L980 790 L1240 745 L1440 780 V820 H0Z" fill="#0f1711" />
    </svg>
  );
}
