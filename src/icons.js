// Original SVG icons, as static markup strings.
const svg = (body, view = 32) => `<svg viewBox="0 0 ${view} ${view}" aria-hidden="true" focusable="false">${body}</svg>`;

const line = (body, width = 2) => svg(
  `<g fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`,
  24,
);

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
  // items
  logs: svg(
    '<g stroke="#3b2330" stroke-width=".8" stroke-linejoin="round">'
    + '<path d="M9 8.500 24 5a5 5 0 0 1 2 9.500L12 18.500Z" fill="#b4764f"/><ellipse cx="10.500" cy="13.500" rx="4.300" ry="5.200" transform="rotate(-14 10.500 13.500)" fill="#f0cc9b"/>'
    + '<path d="M9.500 18.500 25 15a5 5 0 0 1 2 9.500L12.500 28.500Z" fill="#9a6044"/><ellipse cx="11" cy="23.500" rx="4.300" ry="5.200" transform="rotate(-14 11 23.500)" fill="#e6bb88"/></g>'
    + '<g fill="none" stroke="#b9865c" stroke-width="1"><ellipse cx="10.500" cy="13.500" rx="2" ry="2.600"/><ellipse cx="11" cy="23.500" rx="2" ry="2.600"/></g>'
    + '<path d="M17 9.500 23 8m-4 12 6-1.400" stroke="#f0cc9b" stroke-opacity=".45" stroke-width="1.400" stroke-linecap="round"/>',
  ),
  ore: svg(
    '<path d="M3.500 22 8 11l9-5.500L27 12l2 10-8 6.500-13-1Z" fill="#857d99"/>'
    + '<path d="M8 11l9-5.500L27 12l-9 3.500Z" fill="#b4acc4"/><path d="m18 15.500 9-3.500 2 10-8 6.500Z" fill="#665e7e"/>'
    + '<path d="m10 15.500 4-1.500 2.500 4.500-3.500 3.500-4-2Zm11 2 3.500 1.500-1 4.500-3.500-1.500ZM16 8.500l3.500 1-2 3-3-1.500Z" fill="#ffb054"/>'
    + '<path d="m10 15.500 4-1.500 1 2-4 1.500Z" fill="#ffe0a6"/>',
  ),
  // interface
  skills: line('<path d="M5 20v-7M12 20V4M19 20v-11"/>', 2.6),
  bag: line('<path d="M6 9.500A6 6 0 0 1 12 4a6 6 0 0 1 6 5.500V18a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z"/><path d="M9 21v-6h6v6M9.500 9h5"/>'),
  market: line('<path d="m3.500 16.500 5.500-6 4 3.500 7-8"/><path d="M15 6h5v5M4 21h16"/>'),
  log: line('<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="M8 10h8M8 13h5"/>'),
  close: line('<path d="m7 7 10 10M17 7 7 17"/>', 2.4),
  lock: line('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'),
  compass: svg(
    '<circle cx="16" cy="16" r="11.500" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="2"/>'
    + '<path d="m16 7 4 9h-8Z" fill="#ff8a6b"/><path d="m16 25-4-9h8Z" fill="currentColor"/>',
  ),
  brand: svg(
    '<rect width="32" height="32" rx="9" fill="#1d2547"/><circle cx="16" cy="21" r="8" fill="#ff9a78"/>'
    + '<path d="M5 27V15h6v12Zm8 0V8h6v19Zm8 0V13h6v14Z" fill="#5fd9cc"/><path d="M15 11h2m-2 4h2m-2 4h2M7 18h2m14-2h2" stroke="#1d2547" stroke-width="1.600"/>',
  ),
};
