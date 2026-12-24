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
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5" stroke-width="3.2"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};
