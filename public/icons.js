// Simple line icons, drawn as SVG.
const PATHS = {
  eco: '<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9.5M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2.1M14 16l-3 3 3 3M8.3 13.6 7.2 9.5 3.1 10.6M9.3 5.8l1.1-1.9a1.8 1.8 0 0 1 3.1 0l4 6.8M13.4 9.6l4.1 1.1 1.1-4.1"/>',
  civic: '<path d="M9.3 6.2 5.5 20M14.7 6.2 18.5 20M8.2 10.5h7.6M7 15h10M3 20.5h18M9.3 6.2 10 3.5h4l.7 2.7"/>',
  plant: '<path d="M12 21v-9M12 12C12 7.5 9 5 3.5 5 3.500 10 6.500 12.500 12 12.500M12 14c0-4 2.800-7 8.500-7 0 5-3 7.500-8.500 7.500"/>',
  food: '<path d="M4 3v6a3 3 0 0 0 6 0V3M7 3v18M17 21v-7h-3V8c0-3 1.500-5 3-5v11"/>',
  learn: '<path d="M12 6.500C10 5 7 4.500 3 4.500v14c4 0 7 .5 9 2 2-1.500 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.500v14"/>',
  scan: '<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16"/><circle cx="12" cy="12" r="3.500"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1.500 1.500 0 0 0 1.500 1.500h13A1.500 1.500 0 0 0 20 19v-3"/>',
  camera: '<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20A1.500 1.500 0 0 1 21.500 9v9a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500z"/><circle cx="12" cy="13" r="3.500"/>',
  trophy: '<path d="M7.500 4h9v6a4.500 4.500 0 0 1-9 0zM7.500 5.500H4V7a3.500 3.500 0 0 0 3.500 3.500M16.500 5.500H20V7a3.500 3.500 0 0 1-3.500 3.500M12 14.500V18M8 20.500h8M9.500 20.500 10 18h4l.5 2.500"/>',
  bolt: '<path d="M13 2.500 5 13.500h6l-1 8 8-11h-6z"/>',
  bookmark: '<path d="M6.500 3.500h11v17L12 16.500l-5.500 4z"/>',
  layers: '<path d="m12 3.500 9 4.500-9 4.500L3 8zM3 12l9 4.500 9-4.500M3 16l9 4.500 9-4.500"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  route: '<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H16a3.250 3.250 0 0 0 0-6.500H8a3.250 3.250 0 0 1 0-6.500h7.500"/>',
  shield: '<path d="M12 3 4.500 6v5.500c0 4.500 3 7.700 7.500 9.500 4.500-1.800 7.500-5 7.500-9.500V6zM8.800 12l2.300 2.300 4.200-4.500"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  alert: '<path d="M12 4 2.800 19.500h18.400zM12 10v4.500M12 17v.1"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  trash: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500 7 20.500h10l1-14M10 10.500v6M14 10.500v6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="2"/><path d="M15.500 8.500v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3"/>',
  home: '<path d="M3.500 11 12 4l8.500 7M6 9.500V20h12V9.500M10 20v-5.500h4V20"/>',
  user: '<circle cx="12" cy="8.500" r="4"/><path d="M4.500 20.500c.6-4 3.500-6 7.500-6s6.900 2 7.500 6"/>',
};

export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${PATHS[name] ?? PATHS.scan}</svg>`;

// Coloured pictures for the five modules.
const ART = {
  eco: '<g fill="none" stroke="#6fce5f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="m15 20 6.500-11a3.500 3.500 0 0 1 6 0l4.500 7.500M33 9.500 32 17l-7.500-1.500"/><path d="m37 22 5 8.500a3.500 3.500 0 0 1-3 5.300H27.500M32.500 30.500l-5.500 5.300 5.500 5.200"/><path d="M19 35.800H9a3.500 3.500 0 0 1-3-5.300L11 22M4 23.500l7.500-2 2 7.500"/></g>',
  civic: '<path d="M5 38.500h38v4.500H5z" fill="#d9480f"/><path d="M21 5h6l10 33.500H11z" fill="#f07a35"/><path d="m18.300 14-2.200 7.500h15.800L29.700 14zM14 28.500 12 35h24l-2-6.500z" fill="#fff4e6"/>',
  plant: '<path d="M24 44V25" fill="none" stroke="#4fd15f" stroke-width="4" stroke-linecap="round"/><path d="M23 28C22 16 14 10 3 10c0 12 8 18 20 18z" fill="#6fce5f"/><path d="M25 32c0-13 8-20 20-21 1 13-7 21-20 21z" fill="#6fce5f"/><path d="M9 14c5 2 9 6 12 11M39 16c-5 3-9 7-12 12" fill="none" stroke="#0b5a2a" stroke-width="1.600" stroke-linecap="round" opacity=".6"/>',
  food: '<path d="M9 4v11M15 4v11M21 4v11" stroke="#f2b84b" stroke-width="3.200" stroke-linecap="round"/><path d="M7.400 14h15.200c0 6-2 9-5.100 10l.8 18a3.300 3.300 0 0 1-6.600 0l.8-18c-3.100-1-5.100-4-5.100-10z" fill="#f2b84b"/><path d="M39 4v38a3.200 3.200 0 0 1-6.400 0V29H29V17C29 9 33 4.500 39 4z" fill="#f2b84b"/>',
  learn: '<path d="M24 12C19 8 12 7 4 7v30c8 0 15 1 20 5 5-4 12-5 20-5V7c-8 0-15 1-20 5z" fill="#0d6f86" fill-opacity=".45" stroke="#5cc8dc" stroke-width="3" stroke-linejoin="round"/><path d="M24 12v30M10 15c4 0 7 .7 9 1.800M10 22c4 0 7 .7 9 1.800M38 15c-4 0-7 .7-9 1.800M38 22c-4 0-7 .7-9 1.800" fill="none" stroke="#5cc8dc" stroke-width="2.400" stroke-linecap="round"/>',
};
export const art = (id) => `<svg class="art" viewBox="0 0 48 48" aria-hidden="true">${ART[id]}</svg>`;
