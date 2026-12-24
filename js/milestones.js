// Meilensteine: Liste und automatische Erkennung aus den Einträgen. Reine Funktionen.
// span: Alter in Monaten, in dem gesunde Kinder das lernen (1. bis 99. Perzentile, WHO-Studie 2006).
// Die App zeigt nie "überfällig" an.
import { HOUR, startOfDay } from './model.js';

export const MILESTONES = [
  { id: 'smile', name: 'Erstes Lächeln', icon: 'smile' },
  { id: 'laugh', name: 'Lacht laut', icon: 'smile' },
  { id: 'head', name: 'Hält den Kopf', icon: 'star' },
  { id: 'grab', name: 'Greift gezielt', icon: 'hand' },
  { id: 'roll', name: 'Dreht sich', icon: 'star' },
  { id: 'tooth', name: 'Erster Zahn', icon: 'tooth' },
  { id: 'sit', name: 'Sitzt frei', icon: 'star', span: [3.8, 9.2] },
  { id: 'crawl', name: 'Krabbelt', icon: 'foot', span: [5.2, 13.5], hint: 'Manche Kinder lassen das Krabbeln ganz aus.' },
  { id: 'pull', name: 'Steht mit Festhalten', icon: 'foot', span: [4.8, 11.4] },
  { id: 'cruise', name: 'Läuft an der Hand', icon: 'foot', span: [5.9, 13.7] },
  { id: 'stand', name: 'Steht allein', icon: 'foot', span: [6.9, 16.9] },
  { id: 'walk', name: 'Läuft allein', icon: 'foot', span: [8.2, 17.6] },
  { id: 'wave', name: 'Winkt', icon: 'hand' },
  { id: 'word', name: 'Erstes Wort', icon: 'smile' },
  { id: 'trip', name: 'Erster Ausflug', icon: 'star' },
];

const nth = (list, n) => (list.length >= n ? list[n - 1].t : null);
const nightOf = (hours) => (ev) => ev.filter((e) => e.type === 'sleep' && e.end && e.end - e.t >= hours * HOUR && e.end - e.t <= 14 * HOUR)[0]?.end ?? null;
/** Von der App erkannt: at(events) liefert den Zeitpunkt oder null. */
export const AUTO = [
  { id: 'a-diaper100', name: '100. Windel', icon: 'diaper', how: '100 Windeln eintragen', at: (ev) => nth(ev.filter((e) => e.type === 'diaper'), 100) },
  { id: 'a-sleep6', name: '6 Stunden Schlaf am Stück', icon: 'sleep', how: 'Ein Schlaf-Eintrag ab 6 Stunden', at: nightOf(6) },
  { id: 'a-sleep8', name: '8 Stunden Schlaf am Stück', icon: 'sleep', how: 'Ein Schlaf-Eintrag ab 8 Stunden', at: nightOf(8) },
  {
    id: 'a-week', name: 'Eine Woche lückenlos', icon: 'log', how: '7 Tage hintereinander eintragen',
    at: (ev) => {
      let run = 0;
      let day = 0;
      for (const e of ev) {
        const d = startOfDay(e.t);
        if (d === day) continue;
        run = d === startOfDay(day, 1) ? run + 1 : 1;
        day = d;
        if (run === 7) return e.t;
      }
      return null;
    },
  },
  { id: 'a-taste1', name: 'Der erste Löffel', icon: 'spoon', how: 'Ein Lebensmittel probieren', at: (ev) => nth(ev.filter((e) => e.type === 'taste'), 1) },
  {
    id: 'a-taste10', name: '10 Lebensmittel probiert', icon: 'spoon', how: '10 verschiedene Lebensmittel probieren',
    at: (ev) => {
      const seen = new Set();
      return ev.find((e) => e.type === 'taste' && seen.add(e.d?.name ?? e.v).size === 10)?.t ?? null;
    },
  },
  { id: 'a-wish5', name: '5 Wünsche erfüllt', icon: 'star', how: '5 Tageswünsche erfüllen', at: (ev) => nth(ev.filter((e) => e.type === 'wish'), 5) },
];

/** Erreichte Meilensteine: Kennung -> Eintrag. */
export const reached = (events) => new Map(events.filter((e) => e.type === 'milestone').map((e) => [e.v === 'own' ? e.id : e.v, e]));

/** Neu erkannte, noch nicht gespeicherte. Feste Kennung, damit zwei Geräte keinen doppelt anlegen. */
export function newlyReached(events) {
  const have = reached(events);
  return AUTO.filter((m) => !have.has(m.id)).map((m) => ({ id: `m-${m.id}`, type: 'milestone', v: m.id, t: m.at(events) })).filter((e) => e.t);
}
export const milestoneOf = (id) => MILESTONES.find((m) => m.id === id) ?? AUTO.find((m) => m.id === id);
export const milestoneName = (ev) => (ev.v === 'own' ? ev.d?.title : milestoneOf(ev.v)?.name) || 'Meilenstein';
