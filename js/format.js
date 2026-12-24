// Zahlen, Zeiten und Texte für die Anzeige.
import { DAY, startOfDay } from './model.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const pad = (n) => String(n).padStart(2, '0');
export const clock = (ts) => `${pad(new Date(ts).getHours())}:${pad(new Date(ts).getMinutes())}`;
export const hhmm = (m) => `${pad(Math.floor(((Math.round(m) + 1440) % 1440) / 60))}:${pad((Math.round(m) + 1440) % 60)}`;
export const toMin = (s) => (/^\d\d:\d\d/.test(s) ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5)) : null);
export const round5 = (m) => (m > 90 ? Math.round(m / 5) * 5 : Math.round(m));
export const NB = '\u00a0'; // geschütztes Leerzeichen, damit "7 Min" nie umbricht
export function dur(min) {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m}${NB}Min`;
  if (m < 36 * 60) return `${Math.floor(m / 60)}${NB}Std${m % 60 ? NB + (m % 60) : ''}`;
  const d = Math.round(m / 144) / 10;
  return `${String(d).replace('.', ',')}${NB}Tage`;
}
export const inDur = (min) => (min < 36 * 60 ? dur(round5(min)) : `${Math.round(min / 1440)}${NB}Tagen`);
export const localInput = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${clock(ts)}`;
};
export function dayName(ts, now, short = false) {
  const diff = Math.round((startOfDay(now) - startOfDay(ts)) / DAY);
  if (diff === 0) return 'Heute';
  if (diff === 1 && !short) return 'Gestern';
  return new Date(ts).toLocaleDateString('de-DE', short ? { weekday: 'short', day: 'numeric' } : { weekday: 'long', day: 'numeric', month: 'long' });
}
export const dateText = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
export const decimal = (n, digits = 1) => n.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
/** "Heute, 14:10" */
export const when = (ts, now) => `${dayName(ts, now)}, ${clock(ts)}`;
