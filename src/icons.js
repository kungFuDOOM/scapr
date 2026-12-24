// Original SVG icons, as static markup strings.
const svg = (body, view = 32) => `<svg viewBox="0 0 ${view} ${view}" aria-hidden="true" focusable="false">${body}</svg>`;

const line = (body, width = 2) => svg(
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`,
  24,
);

/** Two stacked logs: top and bottom bark, pale cut ends, and an optional extra. */
function logs(top, bottom, end, extra = '') {
  return svg(
    '<g stroke="#3b2330" stroke-width=".8" stroke-linejoin="round">'
    + `<path d="M9 8.500 24 5a5 5 0 0 1 2 9.500L12 18.500Z" fill="${top}"/><ellipse cx="10.500" cy="13.500" rx="4.300" ry="5.200" transform="rotate(-14 10.500 13.500)" fill="${end}"/>`
    + `<path d="M9.500 18.500 25 15a5 5 0 0 1 2 9.500L12.500 28.500Z" fill="${bottom}"/><ellipse cx="11" cy="23.500" rx="4.300" ry="5.200" transform="rotate(-14 11 23.500)" fill="${end}"/></g>`
    + '<g fill="none" stroke="#7a5236" stroke-opacity=".6" stroke-width="1"><ellipse cx="10.500" cy="13.500" rx="2" ry="2.600"/><ellipse cx="11" cy="23.500" rx="2" ry="2.600"/></g>'
    + extra,
  );
}

/** A small fish facing left with its nose at (x, y). */
function fish(x, y, size, body, fin) {
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 0c4-7 13-8 18-2l6-5V7l-6-5c-5 6-14 5-18-2Z" fill="${body}"/>`
    + `<path d="M18-2 24-7V7l-6-5Z" fill="${fin}"/><circle cx="5" cy="-1" r="1.700" fill="#17203a"/></g>`;
}

export const ICONS = {
  home: line('<path d="m4 11 8-7 8 7"/><path d="M6.500 9.500V20h11V9.500M10 20v-5h4v5"/>'),
  settings: line('<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2.300"/><circle cx="9" cy="17" r="2.300"/>'),
  play: svg('<path d="M10 7.500v17a1.500 1.500 0 0 0 2.300 1.300l13.200-8.500a1.500 1.500 0 0 0 0-2.600L12.300 6.200A1.500 1.500 0 0 0 10 7.500Z" fill="currentColor"/>'),
  person: line('<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.800-4.200 3.800-6.500 7.500-6.500s6.700 2.300 7.500 6.500"/>'),
  // skills
  woodcutting: svg(
    '<path d="M7.5 27.5 20 11.5l2.8 2.3L10.5 29.6a1.8 1.8 0 0 1-3-2.1Z" fill="#c58a5c"/>'
    + '<path d="M16.5 8.5 21 3.8c4.6.3 8 3.6 8.3 8.2l-4.8 4.6c-.2-1.8-1-3.1-2.5-4.2s-3.200-2.800-5.500-3.900Z" fill="#e8edf4"/>'
    + '<path d="m16.500 8.500 3-3.100c2.500 2.800 6 5.400 8 8.100l-3 3.100c-.2-1.8-1-3.100-2.500-4.200s-3.200-2.800-5.500-3.900Z" fill="#ef7d68"/>',
  ),
  mining: svg(
    '<path d="m6.5 27.2 15-15.6 2.4 2.4L8.8 29.4a1.6 1.6 0 0 1-2.3-2.2Z" fill="#c58a5c"/>'
    + '<path d="M7.500 8.500C13 3.500 21.500 3.800 25.800 7.800c3.6 3.7 4.2 11.400-.3 16.700-.2-5.200-1.7-9.3-4.9-12.500-3.400-3-7.6-4.300-13.100-3.500Z" fill="#dbe2ec"/>'
    + '<rect x="19.800" y="8.200" width="5.6" height="5.600" rx="1.4" transform="rotate(45 22.600 11)" fill="#f3b04a"/>',
  ),
  fishing: svg(
    '<path d="M3.500 17c4-6 11.500-8.500 18-3l6-4.500v15l-6-4.500c-6.500 5.500-14 3-18-3Z" fill="#6cc9d6"/>'
    + '<circle cx="9.500" cy="15.500" r="1.800" fill="#17203a"/><path d="M14 11.500q3 5.500 0 11" fill="none" stroke="#2e8795" stroke-width="1.800"/>',
  ),
  cooking: svg(
    '<path d="M4 16h18v3a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8Z" fill="#ef7d68"/><rect x="20" y="16.500" width="10" height="3.400" rx="1.700" fill="#c9cfdb"/>'
    + '<path d="M9 12c-2-3 2-4 0-7m7 7c-2-3 2-4 0-7" fill="none" stroke="#ffe3b8" stroke-width="2" stroke-linecap="round"/>',
  ),
  coding: svg(
    '<rect x="3" y="5" width="26" height="22" rx="5" fill="#46528a"/>'
    + '<path d="m11 12-4 4 4 4m10-8 4 4-4 4m-3.500-10-3 12" fill="none" stroke="#8df0dc" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  trading: svg(
    '<circle cx="16" cy="16" r="13" fill="#f3b04a"/><circle cx="16" cy="16" r="9.500" fill="#ffd27e"/>'
    + '<path d="M10 13.500h11l-3.500-3.500M22 18.500H11l3.500 3.500" fill="none" stroke="#7a4a1c" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  hacking: svg(
    '<rect x="3" y="5" width="26" height="22" rx="5" fill="#3a2f6b"/>'
    + '<path d="m11 12-4 4 4 4m10-8 4 4-4 4m-3.5-10-3 12" fill="none" stroke="#7cf2dc" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  fitness: svg(
    '<rect x="5" y="13.5" width="22" height="5" rx="2.5" fill="#dfe6f2"/>'
    + '<rect x="3" y="9" width="5" height="14" rx="2" fill="#ff7f9e"/><rect x="24" y="9" width="5" height="14" rx="2" fill="#ff7f9e"/>'
    + '<rect x="8.5" y="10.5" width="3" height="11" rx="1.2" fill="#ffb86b"/><rect x="20.5" y="10.5" width="3" height="11" rx="1.2" fill="#ffb86b"/>',
  ),
  driving: svg(
    '<circle cx="16" cy="16" r="12" fill="none" stroke="#5fe0d0" stroke-width="3.2"/>'
    + '<circle cx="16" cy="16" r="3.2" fill="#ffd27e"/>'
    + '<path d="M6.5 14.5h19M16 19v8" stroke="#5fe0d0" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  crafting: svg(
    '<path d="m8 25 13-13 3.5 3.5L11.5 28.5a2.4 2.4 0 0 1-3.5-3.5Z" fill="#e8b56b"/>'
    + '<path d="M18 6a6 6 0 0 1 8 8l-3-1-2 2-3-3 2-2-2-4Z" fill="#dbe2ec"/>',
  ),
  attack: svg(
    '<path d="M6 25 22 7l3.5 1.5-2 3.5-14 15.5Z" fill="#dbe6f5" stroke="#303854" stroke-width="1"/>'
    + '<path d="m7 21 5 5M5 27l3-3" stroke="#f3b04a" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  strength: svg(
    '<rect x="5" y="13.5" width="22" height="5" rx="2.5" fill="#dfe6f2"/>'
    + '<rect x="3" y="9" width="5" height="14" rx="2" fill="#ff7f9e"/><rect x="24" y="9" width="5" height="14" rx="2" fill="#ff7f9e"/>'
    + '<rect x="8.5" y="10.5" width="3" height="11" rx="1.2" fill="#ffb86b"/><rect x="20.5" y="10.5" width="3" height="11" rx="1.2" fill="#ffb86b"/>',
  ),
  defence: svg(
    '<path d="M16 4 27 8.5v7.5c0 6.5-4.5 10.6-11 12.5C9.5 26.6 5 22.5 5 16V8.5Z" fill="#5da9e9" stroke="#dbeeff" stroke-width="1.4"/>'
    + '<path d="M16 8v16M9.5 14h13" stroke="#182a4a" stroke-width="2.2" stroke-linecap="round"/>',
  ),
  marksmanship: svg(
    '<circle cx="16" cy="16" r="11" fill="none" stroke="#ff8f73" stroke-width="2.4"/>'
    + '<circle cx="16" cy="16" r="5.5" fill="none" stroke="#ffd27e" stroke-width="2.2"/>'
    + '<circle cx="16" cy="16" r="2.2" fill="#ff5d73"/>'
    + '<path d="M16 2v5m0 18v5M2 16h5m18 0h5" stroke="#f7f2ee" stroke-width="2" stroke-linecap="round"/>',
  ),
  hitpoints: svg(
    '<path d="M16 27.5S4.5 20.4 4.5 12.3A6.3 6.3 0 0 1 16 8.8a6.3 6.3 0 0 1 11.5 3.5c0 8.1-11.5 15.2-11.5 15.2Z" fill="#ff5d73"/>'
    + '<path d="M9 16h3.2l1.8-4 2.4 7 1.8-3H23" fill="none" stroke="#fff4f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  focus: svg(
    '<circle cx="16" cy="16" r="12" fill="#2b3160" stroke="#7cf2dc" stroke-width="2"/>'
    + '<path d="m16 6 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffe08a"/>'
    + '<circle cx="16" cy="16" r="2.6" fill="#2b3160"/>',
  ),
  smithing: svg(
    '<path d="M5 17h22l-2 5H10l-5-3Z" fill="#8d99ae"/><path d="M11 22h11l2 5H9Z" fill="#636e85"/>'
    + '<path d="M8 10h11v4H8z" fill="#ff9f5a"/><path d="M18 7h5v7h-5z" fill="#dbe2ec"/>',
  ),
  firemaking: svg(
    '<path d="M16 4c4.5 5 8 9 8 14.5A8 8 0 0 1 8 18.5C8 14.2 10.6 10.8 12.6 8.2c.2 2.4 1.6 3.5 2.4 3.5 1-2.8.5-5.3 1-7.7Z" fill="#ff7b47"/>'
    + '<path d="M16 13c2.4 2.6 4 4.7 4 7.2a4 4 0 0 1-8 0c0-2.5 1.6-4.6 4-7.2Z" fill="#ffe07a"/>',
  ),
  chemistry: svg(
    '<rect x="12" y="4" width="8" height="3.5" rx="1.2" fill="#dbe2ec"/>'
    + '<path d="M13 7.5h6v5.5l7.5 11.5A2.8 2.8 0 0 1 24 28.5H8a2.8 2.8 0 0 1-2.5-4L13 13Z" fill="#7c5cff" stroke="#c8b8ff" stroke-width="1.2"/>'
    + '<circle cx="13.5" cy="22" r="2" fill="#7cf2dc"/><circle cx="19" cy="24" r="1.6" fill="#ffe08a"/>',
  ),
  parkour: svg(
    '<circle cx="19" cy="7.5" r="3" fill="#7cf2dc"/>'
    + '<path d="m11 16 5-4 5 2 3-3M14 14l-2 7-5 3M16 17l5 3 2 6" fill="none" stroke="#ffd27e" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  construction: svg(
    '<path d="m5 15 11-9 11 9v12H5Z" fill="#e8b56b" stroke="#5a3820" stroke-width="1.2"/>'
    + '<rect x="13" y="18" width="6" height="9" rx="1" fill="#3a2f6b"/>'
    + '<path d="m3 15 13-10.5L29 15" fill="none" stroke="#ff8f73" stroke-width="2.6" stroke-linecap="round"/>',
  ),
  farming: svg(
    '<path d="M16 27V13" stroke="#52b86a" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M16 19c-6.5 0-10-4.2-10-9.5 5.8 0 10 3.2 10 9.5Z" fill="#82dc7e"/>'
    + '<path d="M16 15.5c6.5 0 10-4.2 10-9.5-5.8 0-10 3.2-10 9.5Z" fill="#52b86a"/>'
    + '<path d="M8 27h16" stroke="#b4764f" stroke-width="3" stroke-linecap="round"/>',
  ),
  gunsmithing: svg(
    '<rect x="4" y="11" width="24" height="7" rx="2.5" fill="#9fb0c9"/>'
    + '<rect x="9" y="18" width="6" height="8" rx="1.8" fill="#5e6b85"/>'
    + '<circle cx="22" cy="14.5" r="2" fill="#7cf2dc"/><path d="M12 8h8" stroke="#ffd27e" stroke-width="2.2" stroke-linecap="round"/>',
  ),
  pharmacy: svg(
    '<rect x="7" y="9" width="18" height="18" rx="4" fill="#6ee7b7" stroke="#e4fff3" stroke-width="1.3"/>'
    + '<rect x="11" y="4.5" width="10" height="4.5" rx="1.5" fill="#dbe2ec"/>'
    + '<path d="M16 13.5v9M11.5 18h9" stroke="#142d2a" stroke-width="2.8" stroke-linecap="round"/>',
  ),
  hunter: svg(
    '<circle cx="16" cy="17" r="4.5" fill="#d98c54"/>'
    + '<circle cx="9.5" cy="12" r="2.6" fill="#f3b04a"/><circle cx="14" cy="8.5" r="2.4" fill="#f3b04a"/>'
    + '<circle cx="19" cy="8.5" r="2.4" fill="#f3b04a"/><circle cx="22.5" cy="12" r="2.6" fill="#f3b04a"/>',
  ),
  bounty_hunting: svg(
    '<circle cx="16" cy="16" r="11" fill="#3b264d" stroke="#ff7f9e" stroke-width="2.2"/>'
    + '<path d="m11 11 10 10M21 11 11 21" stroke="#ffd27e" stroke-width="2.4" stroke-linecap="round"/>'
    + '<circle cx="16" cy="16" r="3" fill="#ff5d73"/>',
  ),
  thieving: svg(
    '<path d="M4 15c0-4 5-6.5 12-6.5S28 11 28 15c0 4.5-4.5 7.5-9 6l-3-2-3 2c-4.5 1.5-9-1.5-9-6Z" fill="#312b4c" stroke="#c084fc" stroke-width="1.5"/>'
    + '<ellipse cx="11.5" cy="15" rx="2.6" ry="1.8" fill="#ffe08a"/><ellipse cx="20.5" cy="15" rx="2.6" ry="1.8" fill="#ffe08a"/>',
  ),
  boating: svg(
    '<path d="M15 5v15h9L15 5Z" fill="#f7f2ee"/><path d="M13 8v12H7L13 8Z" fill="#7cf2dc"/>'
    + '<path d="M5 22h22l-3.5 5h-15Z" fill="#ff8f73"/>'
    + '<path d="M4 28.5q4-2 8 0t8 0 8 0" fill="none" stroke="#5da9e9" stroke-width="2" stroke-linecap="round"/>',
  ),
  // items
  logs: logs('#b4764f', '#9a6044', '#f0cc9b'),
  oak_logs: logs('#6f5240', '#5a4132', '#d6ac72',
    '<path d="M20 22c5-1 9 2 9 6-4 1-8.500-1-9-6Z" fill="#7fae5a"/><ellipse cx="25" cy="22" rx="2.400" ry="3" fill="#d9a84e"/><path d="M22.300 21q2.700-3.500 5.400 0Z" fill="#7a5436"/>'),
  pine_logs: svg(
    '<g stroke="#2e2230" stroke-width=".8"><path d="M5 20 21 6a2.800 2.800 0 0 1 4 4L9 24Z" fill="#8a5a44"/><path d="M10 25 26 11a2.800 2.800 0 0 1 4 4L14 29Z" fill="#74483a"/>'
    + '<circle cx="7" cy="22" r="3" fill="#edc694"/><circle cx="12" cy="27" r="3" fill="#dcb180"/></g>'
    + '<path d="m8 3 1.500 10M8 4 3.500 8.500M8 4l5 4m-4.500 0L5 12.500M9 8.500l4 3.500" fill="none" stroke="#63b98a" stroke-width="1.700" stroke-linecap="round"/>',
  ),
  gold_logs: logs('#e6ac30', '#c4871f', '#fff0b0',
    '<path d="m24 19 1.400 3.600L29 24l-3.600 1.400L24 29l-1.400-3.600L19 24l3.600-1.400ZM7 2l.9 2.600 2.600.9-2.600.9L7 9l-.9-2.600-2.600-.9 2.6-.9Z" fill="#fffbe0"/>'),
  grey_stone: svg(
    '<path d="m3 23 4-10 8-4 8 4 2 10-7 5H8Z" fill="#9a9ba3"/><path d="m7 13 8-4 8 4-8 3Z" fill="#c9cad0"/><path d="m15 16 8-3 2 10-7 5Z" fill="#74767f"/>'
    + '<path d="m19 24 3-6 6 1 2 6-5 4Z" fill="#b0b1b8"/><path d="m22 18 6 1-4 3Z" fill="#dcdde2"/>',
  ),
  copper_ore: svg(
    '<path d="M3.500 22 8 11l9-5.500L27 12l2 10-8 6.500-13-1Z" fill="#9a6a54"/>'
    + '<path d="M8 11l9-5.500L27 12l-9 3.500Z" fill="#bd8a6c"/><path d="m18 15.500 9-3.500 2 10-8 6.500Z" fill="#79503f"/>'
    + '<path d="m10 15.500 4-1.500 2.500 4.500-3.500 3.500-4-2Zm11 2 3.500 1.500-1 4.500-3.500-1.500ZM16 8.500l3.500 1-2 3-3-1.500Z" fill="#ff9a4e"/>'
    + '<path d="m10 15.500 4-1.500 1 2-4 1.500Z" fill="#ffd9a0"/>',
  ),
  iron_ore: svg(
    '<path d="M4 24 7 9l8-5 6 6 7 3 1 12-9 4-11-1Z" fill="#4d4756"/><path d="m7 9 8-5 6 6-8 4Z" fill="#7a7286"/><path d="m13 14 8-4-1 19-9-1Z" fill="#38333f"/>'
    + '<path d="m8 16 4 1-1 5-4-1Zm14-2 5 2-2 3-3-1Zm-8 8 5-2 1 5-4 1ZM13 8l4 1-3 3Z" fill="#c8623c"/><path d="m8 16 4 1-3 1.500Zm14-2 5 2-4 .5Z" fill="#f09a6a"/>',
  ),
  silver_shard: svg(
    '<path d="m12 28-5-12 6-13 6 12-2 13Z" fill="#cfe0ff"/><path d="m13 3 6 12-2 13-3-14Z" fill="#8fa6d8"/><path d="m18 28 1-10 6-7 4 8-5 9Z" fill="#a9ecff"/><path d="m25 11 4 8-5 9v-9Z" fill="#6fb6d6"/>'
    + '<path d="m6 22 4 3 1 4-6-2-1-3Z" fill="#7d7894"/><path d="m25 2 1 3.500 3.500 1-3.500 1-1 3.500-1-3.500-3.500-1 3.500-1Z" fill="#fff"/>',
  ),
  minnows: svg(fish(3, 8, 0.52, '#9fe4dc', '#4f9c9c') + fish(14, 16, 0.52, '#d4f6ee', '#5fb0ac') + fish(4, 24, 0.52, '#82cfc8', '#418488')),
  mackerel: svg(
    fish(2, 16, 1.18, '#b9d4e6', '#3d7a8c')
    + '<path d="m11 10 2 5m2-6 2 5.500m2-4.500 1.500 4" fill="none" stroke="#24505e" stroke-width="1.700" stroke-linecap="round"/>',
  ),
  tuna: svg(
    '<path d="M2 16c3-9 15-11.500 22-2l6-7c-1.500 6-1.500 12 0 18l-6-7C17 28 5 25 2 16Z" fill="#4a5fa8"/><path d="M2 16c6 3 15 3 22-1.500C19 27 6 26 2 16Z" fill="#c8d2ee"/>'
    + '<path d="m11 9 6-6v7Zm2 15 4 5 1-5.500Z" fill="#2e3c74"/><path d="m20.500 11 2-3 .5 4Zm0 10.500 2 3 .5-4Z" fill="#ffcf5c"/>'
    + '<circle cx="8" cy="14" r="2" fill="#fff"/><circle cx="8" cy="14" r="1" fill="#17203a"/>',
  ),
  coins: svg(
    '<g stroke="#8a5a1c" stroke-width="1"><ellipse cx="12" cy="24" rx="8" ry="4" fill="#d99a30"/><ellipse cx="12" cy="20.500" rx="8" ry="4" fill="#f3b04a"/>'
    + '<ellipse cx="12" cy="17" rx="8" ry="4" fill="#ffd27e"/><circle cx="21" cy="12" r="8" fill="#f3b04a"/><circle cx="21" cy="12" r="5" fill="#ffd98c"/></g>'
    + '<path d="M21 9v6m-2-4.500h4" stroke="#8a5a1c" stroke-width="1.500" stroke-linecap="round"/>',
  ),
  coffee_beans: svg(
    '<ellipse cx="12" cy="17" rx="6" ry="8.5" transform="rotate(-20 12 17)" fill="#6f422b"/>'
    + '<ellipse cx="21" cy="15" rx="5.8" ry="8.2" transform="rotate(18 21 15)" fill="#8a5436"/>'
    + '<path d="M10 10c2 4 2 10 4 14M22 8c-2 4-2 9-3 14" stroke="#3b2014" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  ),
  spices: svg(
    '<rect x="8" y="9" width="16" height="18" rx="4" fill="#e86a4c"/><rect x="10" y="5" width="12" height="5" rx="2" fill="#d9dee8"/>'
    + '<circle cx="16" cy="18" r="4" fill="#ffd26b"/>',
  ),
  circuit_kit: svg(
    '<rect x="4" y="6" width="24" height="20" rx="3.5" fill="#2c7a64"/>'
    + '<rect x="11" y="11" width="10" height="10" rx="1.5" fill="#22273a"/>'
    + '<path d="M7 10h4M7 16h4M7 22h4M21 10h4M21 16h4M21 22h4" stroke="#ffd27e" stroke-width="1.8" stroke-linecap="round"/>',
  ),
  energy_drink: svg(
    '<rect x="9" y="5" width="14" height="22" rx="3.5" fill="#2ec4b6"/><rect x="9" y="9" width="14" height="14" fill="#1d2547"/>'
    + '<path d="M17.5 10 12 17h4.5L14.5 23l5.5-7h-4.5Z" fill="#ffd25a"/>',
  ),
  grilled_fish: svg(
    fish(2, 16, 1.15, '#e89854', '#b85c32')
    + '<path d="M10 11l2 9M14 10l2 10M18 11l1.5 9" stroke="#5a2818" stroke-width="1.7" stroke-linecap="round"/>',
  ),
  street_taco: svg(
    '<path d="M4 22a12 11 0 0 1 24 0Z" fill="#f3c160"/>'
    + '<path d="M6 21c3-4 6-3 9-4s6-2 11 4Z" fill="#63b96e"/>'
    + '<circle cx="12" cy="18" r="2" fill="#ef6258"/><circle cx="20" cy="18" r="2" fill="#ef6258"/>',
  ),
  tuna_bowl: svg(
    '<path d="M4 16h24a12 11 0 0 1-24 0Z" fill="#46528a"/>'
    + '<ellipse cx="16" cy="15" rx="11" ry="4" fill="#fff4e0"/>'
    + '<circle cx="12" cy="14" r="3" fill="#e66b6b"/><circle cx="19" cy="14" r="3" fill="#6ec47e"/>',
  ),
  espresso_cup: svg(
    '<path d="M8 10h16l-2 17H10Z" fill="#f4e6d2"/><rect x="6.5" y="7" width="19" height="3.5" rx="1.5" fill="#d96b52"/>'
    + '<rect x="9.2" y="15" width="13.6" height="6" fill="#6f422b"/>',
  ),
  lockpick_set: svg(
    '<path d="M7 25 22 10l3 3-3 1-1 3-11 11Z" fill="#cfd8e8"/><path d="M6 12h10l3-4 2 2-3 4H6Z" fill="#a78bfa"/>',
  ),
  signal_jammer: svg(
    '<rect x="9" y="11" width="14" height="16" rx="3" fill="#3a2f6b"/><path d="M13 11V6M19 11V5" stroke="#5fe0d0" stroke-width="2.2" stroke-linecap="round"/>'
    + '<circle cx="16" cy="19" r="3.2" fill="#ff7f9e"/>',
  ),
  skate_deck: svg(
    '<rect x="4" y="11" width="24" height="10" rx="5" transform="rotate(-18 16 16)" fill="#ff8f73"/>'
    + '<circle cx="10" cy="21" r="2.6" fill="#5fe0d0"/><circle cx="22" cy="17" r="2.6" fill="#5fe0d0"/>',
  ),
  copper_gadget: svg(
    '<rect x="5" y="8" width="22" height="16" rx="3.5" fill="#d9844c"/><rect x="8" y="11" width="9" height="6" rx="1" fill="#1d2547"/>'
    + '<circle cx="22" cy="14" r="2.4" fill="#ffd27e"/><circle cx="22" cy="20" r="1.8" fill="#5fe0d0"/>',
  ),
  hack_charge: svg(
    '<rect x="9" y="5" width="14" height="22" rx="3.5" fill="#3a2f6b" stroke="#7cf2dc" stroke-width="1.6"/>'
    + '<path d="M17.5 9.5 12 16.5h4.5L14.5 23l5.5-7h-4.5Z" fill="#7cf2dc"/>',
  ),
  copper_bar: svg(
    '<path d="M4 21 9 12h14l5 9-3 4H7Z" fill="#d97b43"/><path d="M9 12h14l3 6H6Z" fill="#f7b074"/>',
  ),
  steel_plate: svg(
    '<rect x="5" y="6" width="22" height="20" rx="3" fill="#8d99ae" stroke="#dbe2ec" stroke-width="1.5"/>'
    + '<circle cx="9" cy="10" r="1.4" fill="#2b3248"/><circle cx="23" cy="10" r="1.4" fill="#2b3248"/>'
    + '<circle cx="9" cy="22" r="1.4" fill="#2b3248"/><circle cx="23" cy="22" r="1.4" fill="#2b3248"/>',
  ),
  focus_tonic: svg(
    '<rect x="11" y="4" width="10" height="4" rx="1.5" fill="#dbe2ec"/>'
    + '<path d="M10 10h12l2 14a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3Z" fill="#6ee7b7"/>'
    + '<path d="M16 14v8M12.5 18h7" stroke="#17203a" stroke-width="2.2" stroke-linecap="round"/>',
  ),
  urban_herb: svg(
    '<path d="M16 26V13" stroke="#52b86a" stroke-width="2.4" stroke-linecap="round"/>'
    + '<path d="M16 18c-6 0-9-4-9-9 5 0 9 3 9 9Z" fill="#82dc7e"/>'
    + '<path d="M16 15c6 0 9-4 9-9-5 0-9 3-9 9Z" fill="#52b86a"/>',
  ),
  // interface
  skills: line('<path d="M5 20v-7M12 20V4M19 20v-11"/>', 2.6),
  bag: line('<path d="M6 9.500A6 6 0 0 1 12 4a6 6 0 0 1 6 5.500V18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z"/><path d="M9 21v-6h6v6M9.500 9h5"/>'),
  market: line('<path d="m3.500 16.500 5.500-6 4 3.500 7-8"/><path d="M15 6h5v5M4 21h16"/>'),
  log: line('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M8 10h8M8 13h5"/>'),
  quests: line('<path d="M7 4h11v13a3 3 0 0 1-3 3H6"/><path d="M7 4a2 2 0 0 0-2 2v2h2M6 20a2 2 0 0 1-2-2v-1h8v1a2 2 0 0 0 3 2"/><path d="M10 9h5M10 12.500h5"/>'),
  close: line('<path d="m7 7 10 10M17 7 7 17"/>', 2.4),
  lock: line('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'),
  wallet: line('<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M16 12.5h5v2.5h-5a1.25 1.25 0 0 1 0-2.5ZM6 6V4.5A1.5 1.5 0 0 1 7.5 3h9"/>'),
  // north is up: the minimap turns the whole mark with the camera
  compass: svg(
    '<path d="M13 10V2.500l6 7.500V2.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="m16 12.500 4.500 8h-9Z" fill="#ff8a6b"/><path d="m16 30-4.500-9.500h9Z" fill="currentColor" fill-opacity=".6"/>',
  ),
  jobs: line('<rect x="4" y="7" width="16" height="12" rx="2"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M4 12h16"/>'),
  car: line('<path d="M5 14l2-5h10l2 5v4H5Z"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/>'),
  star: svg('<path d="m16 4 3.6 7.4 8.2 1.2-5.9 5.8 1.4 8.2L16 22.8 8.7 26.6l1.4-8.2-5.9-5.8 8.2-1.2Z" fill="currentColor"/>'),
  brand: svg(
    '<rect width="32" height="32" rx="6" fill="#3a2d1f"/><circle cx="16" cy="21" r="8" fill="#c9793f"/>'
    + '<path d="M5 27V15h6v12Zm8 0V8h6v19Zm8 0V13h6v14Z" fill="#e3cd9c"/><path d="M15 11h2m-2 4h2m-2 4h2M7 18h2m14-2h2" stroke="#3a2d1f" stroke-width="1.600"/>',
  ),
};
