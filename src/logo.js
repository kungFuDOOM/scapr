// The SCAPER wordmark, drawn as inline SVG. The letters are our own faceted
// vector shapes, so the word looks the same on every platform.

const CAP_TOP = 100;
const BOWL_COUNTER = 'M24 22V44H43L46 41V25L43 22Z';

/** [x, outline] for each letter, on a cap height of 100. */
const LETTERS = [
  [15.5, 'M14 0H70V22H24V39H56L70 53V86L56 100H0V78H46V61H14L0 47V14Z'], // S
  [98.5, 'M16 0H56L70 14V32H46V25L43 22H27L24 25V75L27 78H43L46 75V68H70V86L56 100H16L0 84V16Z'], // C
  [181.5, 'M24 0H56L80 24V100H55V73H25V100H0V24ZM25 51H55V28L49 22H31L25 28Z'], // A
  [274.5, `M0 0H54L70 16V50L54 66H24V100H0Z${BOWL_COUNTER}`], // P
  [357.5, 'M0 0H62V22H24V39H55V61H24V78H62V100H0Z'], // E
  [432.5, `M0 0H54L70 16V47L58 59L72 100H46L35 66H24V100H0Z${BOWL_COUNTER}`], // R
];

/** The whole word, once per layer. `drop` offsets it downwards. */
const word = (attributes, drop = 0) =>
  LETTERS.map(([x, d]) => `<path transform="translate(${x} ${CAP_TOP + drop})" d="${d}" fill-rule="evenodd" clip-rule="evenodd" ${attributes}/>`).join('');

const outline = (colour) => `stroke="${colour}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"`;

// Static markup.
const MARKUP = `
<svg viewBox="0 0 520 238" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="logo-fill" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
      <stop offset="0" stop-color="#fffaf2"/>
      <stop offset="0.3" stop-color="#ffe4c4"/>
      <stop offset="0.66" stop-color="#ff8f73"/>
      <stop offset="1" stop-color="#e0479e"/>
    </linearGradient>
    <linearGradient id="logo-shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="logo-rule" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="600" y2="0">
      <stop offset="0" stop-color="#5fe0d0" stop-opacity="0"/>
      <stop offset="0.3" stop-color="#5fe0d0"/>
      <stop offset="0.7" stop-color="#ff8f73"/>
      <stop offset="1" stop-color="#ff8f73" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="logo-clip">${word('')}</clipPath>
  </defs>

  <g class="logo-emblem" transform="translate(260 0) scale(0.86) translate(-320 0)">
    <path d="M320 4 362 27v46l-42 23-42-23V27Z" fill="#1d2150"/>
    <path d="M320 4 362 27 320 38 278 27Z" fill="#ffd2a6"/>
    <path d="M278 27 320 38v58l-42-23Z" fill="#8a4a9c" opacity="0.75"/>
    <path d="M362 27 320 38v58l42-23Z" fill="#e8618f" opacity="0.8"/>
    <path d="M291 74V52h11v-9h12v33h2V34h13v42h2V50h13v9h5v15l-29 15Z" fill="#171a3d"/>
    <path d="M296 58h2m-2 7h2m11-14h2m-2 8h2m-2 8h2m11-25h2m-2 9h2m-2 9h2m13-2h2m-2 8h2" stroke="#8df0dc" stroke-width="2.4" stroke-linecap="square"/>
    <path d="M320 4 362 27v46l-42 23-42-23V27Z" fill="none" stroke="#ffe9d6" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M150 51h106m128 0h106" stroke="url(#logo-rule)" stroke-width="2"/>
  </g>

  <g class="logo-word">
    ${word(`fill="#7a2680" ${outline('#2a1258')}`, 5)}
    ${word(`fill="url(#logo-fill)" ${outline('#1d1750')}`)}
    <g clip-path="url(#logo-clip)">
      <g transform="skewX(-20)"><rect class="logo-shimmer" x="0" y="90" width="80" height="130" fill="url(#logo-shine)"/></g>
    </g>
  </g>

  <g transform="translate(-60 0)">
    <path d="M80 226h222m36 0h222" stroke="url(#logo-rule)" stroke-width="2.5"/>
    <path d="m320 217 9 9-9 9-9-9Z" fill="#ffe0bd"/>
  </g>
</svg>`;

export function createLogo() {
  const heading = document.createElement('h1');
  heading.className = 'logo-mark';
  heading.setAttribute('aria-label', 'Scaper');
  heading.innerHTML = MARKUP;
  return heading;
}
