// Gesundheit: Fieber-Einordnung und Abstände zwischen Medikamentengaben. Reine Funktionen.
// Schwellen und Warnzeichen: Elternleitlinie zur S3-Leitlinie "Fiebermanagement" (AWMF 027-074, 2025).
// Bewusst ohne Dosisberechnung: Abstand und Höchstzahl tragen die Eltern selbst ein.
import { DAY, HOUR, MIN, ageOf } from './model.js';

export const PLACES = { rectal: 'Im Po', ear: 'Im Ohr', other: 'Andere Stelle' };

/** alarm = Warnzeichen, bei dem die App sofort zu ärztlicher Hilfe rät. */
export const SYMPTOMS = {
  cold: { name: 'Schnupfen' }, cough: { name: 'Husten' }, vomit: { name: 'Erbrechen' }, diarrhea: { name: 'Durchfall' },
  rash: { name: 'Ausschlag' }, teeth: { name: 'Zahnen' }, pain: { name: 'Schmerzen' }, drink: { name: 'Trinkt schlecht' },
  breath: { name: 'Atemnot', alarm: 'emergency' }, limp: { name: 'Kaum weckbar', alarm: 'emergency' }, seizure: { name: 'Krampfanfall', alarm: 'emergency' },
  spots: { name: 'Flecken, nicht wegdrückbar', alarm: 'emergency' }, dry: { name: '12 Std keine nasse Windel', alarm: 'doctor' },
};
export const WARNINGS = [
  'benommen, nicht ansprechbar oder stark schläfrig', 'starke Schmerzen, schrilles Schreien oder empfindlich bei Berührung',
  'Hautflecken, die sich mit einem Glas nicht wegdrücken lassen', 'sehr schnelles Atmen oder Luftnot',
  'mehr als 12 Stunden keine nasse Windel', 'unter 3 Monaten: 38,0 °C oder mehr, im Po gemessen',
  'Fieber länger als 3 Tage', 'jeder erste Fieberkrampf', 'dein Kind wirkt schwer krank, oder du machst dir große Sorgen',
];

/** Ab wann eine Messung als Fieber gilt. */
export function feverLimit(birth, t) {
  const age = ageOf(birth, t);
  return age && age.months < 3 ? 38 : 38.5;
}

/**
 * Einordnung der letzten 24 Stunden.
 * level: 'none' | 'raised' | 'fever' | 'doctor' | 'emergency'
 */
export function healthState(events, birth, now) {
  const temps = events.filter((e) => e.type === 'temp' && e.t <= now);
  const last = temps.at(-1);
  const alarms = events.filter((e) => e.type === 'symptom' && e.t <= now && now - e.t < 12 * HOUR && SYMPTOMS[e.v]?.alarm);
  const symptoms = events.some((e) => e.type === 'symptom' && e.v !== 'teeth' && e.t <= now && now - e.t < DAY);
  const out = (level, title, body) => ({ level, title, body, sick: level !== 'none' || symptoms, last });

  const worst = alarms.find((e) => SYMPTOMS[e.v].alarm === 'emergency') ?? alarms.at(-1);
  if (worst) {
    const s = SYMPTOMS[worst.v];
    return s.alarm === 'emergency'
      ? out('emergency', `${s.name}: bitte sofort Hilfe holen`, 'Das ist ein Warnzeichen. Ruf den Notruf 112 oder fahr in die nächste Kinderklinik.')
      : out('doctor', `${s.name}: bitte ärztlich abklären`, 'Das kann auf Austrocknung hindeuten. Ruf jetzt in der Kinderarztpraxis oder beim Bereitschaftsdienst an.');
  }
  if (!last || now - last.t > DAY) return out('none');

  const age = ageOf(birth, last.t);
  // Einmal Fieber reicht, auch wenn die Temperatur danach (vielleicht durch ein Medikament) wieder sinkt.
  if (temps.some((e) => now - e.t <= DAY && e.n >= 38 && ageOf(birth, e.t)?.months < 3)) {
    return out('doctor', 'Bitte jetzt ärztlich abklären lassen', 'Unter 3 Monaten gelten schon 38,0 °C als Fieber. Ruf jetzt in der Praxis, beim Bereitschaftsdienst oder in der Kinderklinik an, auch nachts.');
  }
  if (last.n < 36) return out('doctor', 'Auffällig niedrige Temperatur', 'Miss gleich noch einmal, am besten im Po. Bleibt sie unter 36 °C, lass es ärztlich abklären.');
  if (last.n >= feverLimit(birth, last.t)) {
    // Zusammenhängende Fieberphase: Zwischen zwei Messungen mit Fieber liegen höchstens 36 Stunden.
    let from = last.t;
    for (const e of temps.filter((x) => x.n >= feverLimit(birth, x.t)).reverse()) {
      if (from - e.t > 36 * HOUR) break;
      from = e.t;
    }
    if (last.t - from > 3 * DAY) return out('doctor', 'Fieber seit mehr als 3 Tagen', 'Lass das bitte ärztlich abklären.');
    return out('fever', 'Dein Kind hat Fieber', `${age ? '' : 'Ist dein Baby jünger als 3 Monate, lass es jetzt ärztlich abklären. '}Wichtiger als die Zahl ist, wie es ihm geht: viel trinken, Ruhe und Nähe. Achte auf die Warnzeichen unten.`);
  }
  if (last.n >= 38) {
    return out('raised', 'Leicht erhöhte Temperatur', age
      ? 'Ab 3 Monaten spricht man ab 38,5 °C von Fieber. Miss später noch einmal nach.'
      : 'Unter 3 Monaten gilt das schon als Fieber: Dann bitte jetzt ärztlich abklären lassen. Trag das Geburtsdatum ein, damit die App das richtig einordnet.');
  }
  return out('none');
}

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** Gaben dieses Mittels, auch anderer Mittel mit demselben Wirkstoff. */
const dosesOf = (med, events, now) => events.filter((e) => e.type === 'med' && e.t <= now
  && (e.v === med.id || (med.agent && e.d?.agent && same(e.d.agent, med.agent))));

/** Wann wurde zuletzt gegeben, und ab wann passt die nächste Gabe zu den eingetragenen Regeln? */
export function medStatus(med, events, now) {
  const doses = dosesOf(med, events, now);
  const last = doses.at(-1) ?? null;
  const today = doses.filter((e) => e.t > now - DAY);
  let nextAt = 0;
  let why = '';
  if (last && med.gap && last.t + med.gap * MIN > now) [nextAt, why] = [last.t + med.gap * MIN, 'gap'];
  if (med.max && today.length >= med.max) {
    const free = today[today.length - med.max].t + DAY;
    if (free > nextAt) [nextAt, why] = [free, 'max'];
  }
  return { last, count: today.length, nextAt, why, wait: nextAt > now, ruled: !!(med.gap || med.max), other: !!last && last.v !== med.id };
}
