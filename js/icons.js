// Eigene Symbole, 24er-Raster, gezeichnet in currentColor.
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  food: svg('<path d="M10 2.5h4v2.2c0 .8 2.8 1.6 2.8 4V19a2.5 2.5 0 0 1-2.5 2.5H9.7A2.5 2.5 0 0 1 7.2 19V8.7c0-2.4 2.8-3.2 2.8-4z"/><path d="M7.2 9h9.6"/><path d="M7.5 13.5h9V19a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z" fill="currentColor" stroke="none"/>'),
  diaper: svg('<path d="M2.8 6.5h18.4v3.8c-4.2.3-6.7 3-7 7.2H9.8c-.3-4.2-2.8-6.9-7-7.2z" fill="currentColor"/><path d="M2.8 6.5h18.4" />'),
  sleep: svg('<path d="M19.5 14.7A8.3 8.3 0 0 1 9.3 4.5a8.3 8.3 0 1 0 10.2 10.2z" fill="currentColor"/><path d="M14.5 4h5l-5 5.5h5" stroke-width="1.8"/>'),
  play: svg('<rect x="2.8" y="13" width="8.4" height="8" rx="1.5" fill="currentColor"/><path d="M12 3.2l4.6 7.8H7.4z" fill="currentColor"/><circle cx="17.3" cy="17" r="4" fill="currentColor"/>'),
  bath: svg('<path d="M2.5 12.5h19c0 4.5-2 7-5.5 7H8c-3.5 0-5.5-2.5-5.5-7z" fill="currentColor"/><path d="M7 19.5V21M17 19.5V21"/><circle cx="9" cy="7.5" r="2"/><circle cx="14.5" cy="5" r="1.5"/><circle cx="15.5" cy="9" r=".8" fill="currentColor"/>'),
  sun: svg('<circle cx="12" cy="12" r="4.2" fill="currentColor"/><path d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>'),
  home: svg('<path d="M12 2.5l5 8.5-5 10.5L7 11z" fill="currentColor"/>'),
  log: svg('<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.8 2.3"/>'),
  settings: svg('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.7" fill="currentColor"/><circle cx="8" cy="17" r="2.7" fill="currentColor"/>'),
  temp: svg('<path d="M10 14.200V5a2.5 2.5 0 0 1 5 0v9.200a4.5 4.5 0 1 1-5 0z"/><circle cx="12.5" cy="17.5" r="2" fill="currentColor"/><path d="M12.5 9v7"/>'),
  med: svg('<rect x="2.8" y="8" width="18.4" height="8.4" rx="4.2" transform="rotate(-40 12 12)"/><path d="M8.9 9.200l6 6.5" /><path d="M14.2 5.700l4-1.2 2 3.6-3.8 5.8-1.5 1.3-6-6.200z" fill="currentColor" stroke="none"/>'),
  health: svg('<path d="M12 20.500C5.5 16 2.8 12.5 2.8 8.900A4.7 4.7 0 0 1 12 7.300a4.7 4.7 0 0 1 9.2 1.600c0 3.6-2.7 7.1-9.2 11.600z" fill="currentColor"/>'),
  symptom: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 16.300c1.8-2 5.2-2 7 0M9 9.500v.500M15 9.500v.5"/>'),
  growth: svg('<path d="M4 20.500V3.500h5v17zM4 8h2.500M4 12h2.500M4 16h2.5"/><path d="M16.5 20V6M13 9.500L16.5 6 20 9.5"/>'),
  spoon: svg('<ellipse cx="8" cy="7" rx="4.2" ry="5" transform="rotate(-38 8 7)" fill="currentColor"/><path d="M10.8 10.800l9.2 9.7" stroke-width="3"/>'),
  album: svg('<path d="M7 3.500h10V9a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H3.500c0 3.5 1.5 5 4 5.300M17 5h3.500c0 3.5-1.5 5-4 5.300M12 14v3.500M8 20.500h8M9.5 17.500h5v3h-5z"/>'),
  star: svg('<path d="M12 2.800l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.900z" fill="currentColor"/>'),
  smile: svg('<circle cx="12" cy="12" r="9"/><path d="M7.5 13.500c1.5 4.3 7.5 4.3 9 0zM9 9v.500M15 9v.5"/>'),
  hand: svg('<path d="M7.5 12V6.200a1.5 1.5 0 0 1 3 0V11 4.200a1.5 1.5 0 0 1 3 0V11 6a1.5 1.5 0 0 1 3 0v8.500c0 4-2 6.5-5 6.5-3.5 0-4.8-2-7.5-6.5-1-1.7 1-2.9 2.2-1.500z" fill="currentColor"/>'),
  foot: svg('<path d="M8.5 11c0-3 1.7-4.5 4-4.5 3 0 4.3 2.5 4 6-.3 4-1.5 8.5-4.5 8.5-2.5 0-3-2-2.7-4.5.2-2-.8-3-.8-5.500z" fill="currentColor"/><path d="M6.8 6.500v.200M9.3 3.700v.200M12.8 2.900v.200M16 3.900v.200M18.3 6.300v.2" stroke-width="2.8"/>'),
  tooth: svg('<path d="M12 5.500C9.5 3 4.5 3.5 4.5 8.500c0 3 1.5 4 2 7 .4 2.5.8 5 2.2 5 1.8 0 1.3-5.5 3.3-5.500s1.5 5.5 3.3 5.500c1.4 0 1.8-2.5 2.2-5 .5-3 2-4 2-7 0-5-5-5.5-7.5-3z" fill="currentColor"/>'),
  gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.800v3M12 18.200v3M2.8 12h3M18.2 12h3M5.5 5.500l2.1 2.100M16.4 16.400l2.1 2.100M18.5 5.500l-2.1 2.100M7.6 16.400l-2.1 2.1" stroke-width="3"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="3.2"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};
