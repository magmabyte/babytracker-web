// Was das Baby "sagt": Sprüche aus den Leisten und ein kleiner Wunsch am Tag. Reine Funktionen.
import { DUE, MIN, NEEDS, minuteOfDay, startOfDay } from './model.js';

const LINES = {
  food: ['Mein Bauch knurrt.', 'Hat die Milchbar offen?', 'Hunger! Aber flott.'],
  diaper: ['Hier riecht’s komisch.', 'Ich war’s nicht. Doch, ich.', 'Einmal frische Windel, bitte!'],
  sleep: ['Ich bin NICHT müde.', 'Meine Augen fallen zu …', 'Gähn. Nur noch kurz.'],
  play: ['Mir ist langweilig.', 'Spielt jemand mit mir?', 'Die Decke kenne ich schon.'],
  bath: ['Die Ente wartet schon.', 'Baden? Baden!', 'Ich dufte … interessant.'],
};
const CALM = { food: 'Ich habe Hunger.', diaper: 'Ich brauche eine Windel.', sleep: 'Ich bin müde.', play: 'Bleibst du bei mir?', bath: 'Baden hat Zeit.' };
const DONE = {
  food: ['Satt und zufrieden.', 'Das war lecker!'], diaper: ['Ahh. Viel besser.', 'Frisch wie neu!'], sleep: ['Guten Morgen!', 'Da bin ich wieder!'],
  play: ['Noch mal!', 'Das war lustig!'], bath: ['Sauber und warm.', 'Ich dufte!'],
};
const ASLEEP = ['Psst …', 'Zzz …', 'Ich träume von Milch.'];
const HAPPY = ['Mir geht’s prima!', 'Schön hier.', 'Ihr macht das super.'];
const OKAY = ['Was machen wir jetzt?', 'Ich gucke nur mal.', 'Nimmst du mich hoch?'];

/** from/to: Alter in vollendeten Monaten. play = zählt zugleich als Spielen. */
export const WISHES = [
  { id: 'tummy', text: 'Heute Bauchlage?', how: 'Ein paar Minuten auf dem Bauch, wach und mit dir daneben.', from: 0, to: 7, play: true },
  { id: 'sing', text: 'Sing mir was vor!', how: 'Irgendein Lied. Schief zählt auch.', from: 0, to: 36 },
  { id: 'cuddle', text: 'Eine Runde kuscheln?', how: 'Haut an Haut, so lange ihr mögt.', from: 0, to: 36 },
  { id: 'faces', text: 'Mach mal Grimassen!', how: 'Ganz nah ran, Zunge raus, und warten, was zurückkommt.', from: 0, to: 9, play: true },
  { id: 'window', text: 'Was ist da draußen?', how: 'Zusammen aus dem Fenster schauen und erzählen, was ihr seht.', from: 0, to: 24 },
  { id: 'walk', text: 'Gehen wir raus?', how: 'Eine Runde an die frische Luft.', from: 0, to: 36 },
  { id: 'massage', text: 'Massierst du mir die Füße?', how: 'Warme Hände, sanfter Druck, zwei Minuten.', from: 0, to: 18 },
  { id: 'tell', text: 'Erzähl mir was!', how: 'Von deinem Tag. Dein Baby hört gern deine Stimme.', from: 0, to: 36 },
  { id: 'dance', text: 'Tanz mit mir!', how: 'Auf dem Arm, ganz sanft, zu eurem Lieblingslied.', from: 1, to: 36, play: true },
  { id: 'rattle', text: 'Wo ist die Rassel?', how: 'Langsam von links nach rechts bewegen und schauen, ob der Blick folgt.', from: 1, to: 8, play: true },
  { id: 'book', text: 'Liest du mir vor?', how: 'Ein Buch mit großen Bildern, egal wie kurz.', from: 2, to: 36, play: true },
  { id: 'mirror', text: 'Wer ist das im Spiegel?', how: 'Zusammen in den Spiegel schauen.', from: 3, to: 18, play: true },
  { id: 'peek', text: 'Kuckuck!', how: 'Gesicht hinter den Händen verstecken und wieder auftauchen.', from: 4, to: 24, play: true },
  { id: 'tower', text: 'Bau einen Turm!', how: 'Du baust, dein Baby wirft um. So ist der Deal.', from: 7, to: 36, play: true },
  { id: 'ball', text: 'Roll mir den Ball!', how: 'Auf dem Boden hin und her rollen.', from: 7, to: 36, play: true },
];

const pick = (list, seed) => list[((seed % list.length) + list.length) % list.length];
const dayNo = (now) => Math.round((startOfDay(now) - new Date(2024, 0, 1).getTime()) / 86_400_000);

/** Heutiger Wunsch, oder null, wenn heute schon einer erfüllt wurde. skip = "Anderer Wunsch". */
export function wishOfDay(events, age, now, skip = 0) {
  if (events.some((e) => e.type === 'wish' && e.t >= startOfDay(now) && e.t <= now)) return null;
  const months = age?.months ?? 3;
  // Mit 5 multipliziert, damit nicht jeden Tag der Listennachbar drankommt.
  return pick(WISHES.filter((w) => months >= w.from && months <= w.to), dayNo(now) * 5 + skip);
}
export const stars = (events) => events.filter((e) => e.type === 'wish').length;

/** Das drängendste fällige Bedürfnis; Baden nur, wenn sonst nichts ansteht. */
export function mostUrgent(needs) {
  const due = NEEDS.filter((k) => needs[k].value <= DUE).sort((a, b) => needs[a].value - needs[b].value);
  return due.find((k) => k !== 'bath') ?? due[0] ?? null;
}

/**
 * Was in der Sprechblase steht.
 * -> { text, need?, wish?, health? }: worauf ein Tipp führt.
 */
export function speak({ state, events, age, now, night = false, sick = false, wish = null }) {
  const slot = Math.floor(now / (10 * MIN)); // alle 10 Minuten ein neuer Spruch
  if (sick) {
    const k = state.asleep ? null : mostUrgent(state.needs);
    return k ? { text: CALM[k], need: k } : { text: state.asleep ? 'Schlaf tut gut.' : 'Mir geht’s nicht so gut. Bleib bei mir.', health: true };
  }
  if (state.asleep) return { text: pick(ASLEEP, slot), need: 'sleep' };
  const urgent = mostUrgent(state.needs);
  const last = events.filter((e) => NEEDS.includes(e.type) && (e.end ?? e.t) <= now).sort((a, b) => (a.end ?? a.t) - (b.end ?? b.t)).at(-1);
  const since = last ? now - (last.end ?? last.t) : Infinity;
  if (since < (urgent ? 1 : 4) * MIN) return { text: pick(DONE[last.type], slot), need: last.type };
  if (urgent) return { text: pick(LINES[urgent], slot), need: urgent };
  if (age?.monthDay && age.months > 0 && slot % 3 === 0) return { text: `Heute bin ich ${age.months} ${age.months === 1 ? 'Monat' : 'Monate'} alt!` };
  const m = minuteOfDay(now);
  if (wish && !night && m > 7 * 60 && m < 20 * 60 && slot % 3) return { text: wish.text, wish: wish.id };
  return { text: pick(state.mood.value >= 58 ? HAPPY : OKAY, slot) };
}
