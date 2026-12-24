// Was im Kinderzimmer gerade zu sehen ist. Reine Funktionen: (Einträge, Geburtstag, Zeit) -> Beschreibung.
// Gezeichnet wird sie in scene.js.

const MIN = 60_000;
const DAY = 1440 * MIN;
const LATITUDE = (50 * Math.PI) / 180;

export const FOAM_MIN = 45; // so lange nach dem Baden schäumt es noch
export const MEAL_MIN = 40; // so lange steht das Geschirr noch da
export const PLAY_MIN = 90; // so lange liegt das Spielzeug noch herum
export const MAX_USED = 7;
export const MAX_TROPHIES = 6;

/** Sonnenauf- und -untergang in Stunden der Ortszeit, auf rund eine Viertelstunde genau. */
export function sunTimes(now) {
  const d = new Date(now);
  const year = d.getFullYear();
  const day = Math.round((new Date(year, d.getMonth(), d.getDate()) - new Date(year, 0, 1)) / DAY) + 1;
  const tilt = ((-23.44 * Math.PI) / 180) * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const half = (12 / Math.PI) * Math.acos(-Math.tan(LATITUDE) * Math.tan(tilt));
  const standard = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  const noon = 12.3 + (standard - d.getTimezoneOffset()) / 60; // Mitte Deutschlands, Sommerzeit eine Stunde später
  return { rise: noon - half, set: noon + half };
}

/** 'night' | 'dawn' | 'day' | 'dusk' */
export function skyOf(now) {
  const d = new Date(now);
  const h = d.getHours() + d.getMinutes() / 60;
  const { rise, set } = sunTimes(now);
  if (h < rise - 0.6 || h >= set + 0.7) return 'night';
  if (h < rise + 0.6) return 'dawn';
  return h < set - 0.6 ? 'day' : 'dusk';
}

/** Ostersonntag nach Gauß/Butcher. */
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** 'christmas' | 'winter' | 'easter' | 'spring' | 'summer' | 'autumn' */
export function seasonOf(now) {
  const d = new Date(now);
  const m = d.getMonth() + 1;
  if (m === 12 || (m === 1 && d.getDate() <= 6)) return 'christmas';
  const toEaster = Math.round((easterSunday(d.getFullYear()) - new Date(d.getFullYear(), m - 1, d.getDate())) / DAY);
  if (toEaster >= -1 && toEaster <= 14) return 'easter';
  if (m <= 2) return 'winter';
  if (m <= 5) return 'spring';
  return m <= 8 ? 'summer' : 'autumn';
}

/** Vollendete Monate, null ohne gültiges Geburtsdatum. Vor der Geburt 0. */
export function monthsOld(birth, now) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(birth ?? '');
  if (!m) return null;
  const d = new Date(now);
  const months = (d.getFullYear() - m[1]) * 12 + d.getMonth() + 1 - m[2] - (d.getDate() < Number(m[3]) ? 1 : 0);
  return Math.max(0, months);
}

export function roomWorld({ events = [], birth = '', now, sick = false, trophies = 0 }) {
  const today = new Date(now).setHours(0, 0, 0, 0);
  const last = {};
  let diapers = 0;
  for (const e of events) {
    if (!(e.t <= now)) continue;
    if (!last[e.type] || e.t > last[e.type].t) last[e.type] = e;
    if (e.type === 'diaper' && e.t >= today) diapers++;
  }
  const within = (type, minutes) => !!last[type] && now - last[type].t < minutes * MIN;
  const asleep = !!last.sleep && !last.sleep.end;

  const age = monthsOld(birth, now);
  const from = (months) => age !== null && age >= months;
  const known = age !== null;
  return {
    season: seasonOf(now),
    // Einrichtung wächst mit
    mobile: known && age < 5, // danach zieht sich ein Baby daran hoch
    chair: known && age < 6 ? 'bouncer' : 'highchair',
    play: !known || age >= 6 ? 'blocks' : age >= 3 ? 'gym' : 'soft',
    gate: from(8),
    walker: from(11),
    // Spuren des Tages
    clean: Math.max(1, 5 - Math.floor(diapers / 2)),
    used: Math.min(MAX_USED, diapers),
    toys: within('play', PLAY_MIN) && !asleep && !sick ? 'scattered' : 'tidy',
    bath: within('bath', FOAM_MIN) ? 'fresh' : 'calm',
    meal: within('food', MEAL_MIN) ? ({ solid: 'bowl', breast: 'cloth' }[last.food.v] ?? 'bottle') : null,
    trophies: Math.min(MAX_TROPHIES, Math.max(0, Math.floor(trophies) || 0)),
    sick: !!sick,
  };
}
