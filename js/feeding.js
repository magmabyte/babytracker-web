// Beikost: Zeitfenster, Schritte, Lebensmittel und Vorschläge. Reine Funktionen und Daten.
// Grundlage: Österreichische Beikostempfehlungen (Mai 2025), S3-Leitlinie Allergieprävention (2022),
// Netzwerk Gesund ins Leben, S3-Leitlinie Stilldauer (Februar 2026) samt Sondervoten, DAAB (September 2026).
import { DAY, ageOf, birthPlus, startOfDay } from './model.js';

export const SOURCES = [
  ['Österreichische Beikostempfehlungen, Mai 2025', 'https://www.richtigessenvonanfangan.at/wp-content/uploads/2025/05/2025_05_22_Oesterreichische_Beikostempfehlungen.pdf'],
  ['Netzwerk Gesund ins Leben: Beikosteinführung', 'https://www.gesund-ins-leben.de/fuer-fachkreise/bestens-unterstuetzt-durchs-1-lebensjahr/handlungsempfehlungen/beikost/beikosteinfuehrung/'],
  ['Allergie- und Asthmabund: Ei, Erdnuss und Co., September 2026', 'https://www.daab.de/2026/09/allergiepraevention-und-beikost-wann-ei-erdnuss-co-einfuehren'],
  ['Kinderärzte zur neuen Still-Leitlinie, Februar 2026', 'https://biermann-medizin.de/berufsverband-der-kinder-und-jugendaerzte-kritisiert-neue-still-leitlinie/'],
];

export const READY = {
  head: 'Hält den Kopf sicher', sit: 'Sitzt aufrecht mit wenig Hilfe', interest: 'Interessiert sich für euer Essen', tongue: 'Schiebt den Löffel nicht mehr mit der Zunge heraus',
};

export const STEPS = [
  { name: 'Die ersten Löffel', body: 'Einmal am Tag 2–3 Teelöffel feiner Brei, wenn alle Ruhe haben. Danach wie gewohnt stillen oder Milch geben. Nicht drängen: Kopf wegdrehen heißt satt.' },
  { name: 'Eine Mahlzeit', body: 'Langsam mehr werden lassen: Gemüse und Kartoffel mit etwas Öl und täglich einer guten Eisenquelle, etwa 30 g Fleisch oder Fisch, einem kleinen Ei, Hülsenfrüchten oder Getreideflocken. Vitamin C aus Obst oder Gemüse hilft beim Eisen.' },
  { name: 'Zweite Mahlzeit', body: 'Dazu ein Milch-Getreide-Brei. Kuhmilch darin erst ab Beginn des 6. Monats, mit 100 ml anfangen, höchstens 200 ml am Tag. Naturjoghurt geht statt Milch.' },
  { name: 'Dritte Mahlzeit', body: 'Dazu ein Getreide-Obst-Brei ohne Milch. Wasser zu den Mahlzeiten anbieten. Weiche Stücke zum Selbstessen passen gut neben den Brei, wenn dein Baby aufrecht sitzt.' },
  { name: 'Mit am Familientisch', body: 'Etwa ab dem 10. Monat isst dein Baby zunehmend bei euch mit: weich, klein geschnitten und ohne Salz. Dazu weiter stillen oder Säuglingsmilch.' },
];

export const NEVER = [
  ['Honig', 'im ganzen ersten Jahr, wegen Säuglingsbotulismus'],
  ['Ganze Nüsse, Kerne, rohe Hülsenfrüchte, ganze Beeren', 'können in die Luftröhre geraten'],
  ['Rohes oder halbgares Ei, Fleisch, Fisch', 'auch kein Rührei, wegen Keimen und Allergierisiko'],
  ['Salz, Zucker, Süßes, Wurst', 'auch nicht zum Abschmecken'],
  ['Kuhmilch als Getränk', 'im ersten Jahr nur als kleine Menge im Brei'],
  ['Thunfisch, Schwertfisch, Heilbutt, Hecht', 'oft mit Quecksilber belastet'],
  ['Reisdrinks und Leber', 'wegen Arsen, Schwermetallen und viel Vitamin A'],
];

export const GROUPS = { veg: 'Gemüse', grain: 'Kartoffel und Getreide', protein: 'Fleisch, Fisch, Ei, Hülsenfrüchte', fruit: 'Obst', dairy: 'Milch', nuts: 'Nüsse als Mus' };
export const ALLERGENS = { egg: 'Ei', fish: 'Fisch', peanut: 'Erdnuss', nuts: 'Nüsse', milk: 'Kuhmilch', wheat: 'Weizen' };

const SOFT = 'Weich garen und fein pürieren, später als weiche Stücke.';
const LEAF = 'Weich garen. Speichert viel Nitrat: höchstens eine Mahlzeit am Tag, nicht bei Magen-Darm-Infekt.';
const PULSE = 'Sehr weich kochen und pürieren. Klein anfangen, kann blähen. Mit Vitamin C kombinieren.';
const FISH = 'Ganz durchgaren und sorgfältig alle Gräten entfernen.';
const MEAT = 'Ganz durchgaren und fein pürieren. Rund 30 g reichen.';
const NUT = 'Nur als feines Mus ohne Salz und Zucker, wenig, gut in den Brei gerührt. Nie ganze Nüsse, Stücke oder Mus pur vom Löffel.';
const f = (id, name, group, prep, more = {}) => ({ id, name, group, prep, ...more });
export const FOODS = [
  f('carrot', 'Karotte', 'veg', SOFT), f('parsnip', 'Pastinake', 'veg', SOFT), f('pumpkin', 'Kürbis', 'veg', SOFT), f('zucchini', 'Zucchini', 'veg', SOFT),
  f('broccoli', 'Brokkoli', 'veg', SOFT, { c: true }), f('cauliflower', 'Blumenkohl', 'veg', SOFT, { c: true }), f('kohlrabi', 'Kohlrabi', 'veg', SOFT, { c: true }), f('fennel', 'Fenchel', 'veg', SOFT),
  f('peas', 'Erbsen', 'veg', 'Weich garen und pürieren oder zerdrücken, nie ganz geben.'), f('pepper', 'Paprika', 'veg', `${SOFT} Haut entfernen.`, { c: true }),
  f('tomato', 'Tomate', 'veg', 'Ohne Haut, gegart. Kleine Tomaten nie ganz geben.', { c: true }), f('spinach', 'Spinat', 'veg', LEAF), f('beet', 'Rote Bete', 'veg', LEAF),
  f('potato', 'Kartoffel', 'grain', SOFT), f('sweetpotato', 'Süßkartoffel', 'grain', SOFT), f('oats', 'Haferflocken', 'grain', 'Zarte Flocken gut aufkochen. Mit Obst kombinieren.', { iron: true }),
  f('millet', 'Hirse', 'grain', 'Als Flocken kochen oder sehr weich garen.', { iron: true }), f('semolina', 'Weizengrieß', 'grain', 'Gut aufkochen. Mit kleinen Mengen anfangen.', { allergen: 'wheat' }),
  f('pasta', 'Nudeln', 'grain', 'Sehr weich kochen, ohne Salz.', { allergen: 'wheat' }), f('bread', 'Brot', 'grain', 'Ein weiches Stück ohne Körner, erst wenn dein Baby sicher sitzt.', { allergen: 'wheat' }),
  f('rice', 'Reis', 'grain', 'Weich kochen. Kann Arsen enthalten, deshalb mit anderem Getreide abwechseln.'), f('polenta', 'Polenta', 'grain', 'Weich kochen.'),
  f('beef', 'Rind', 'protein', MEAT, { iron: true }), f('pork', 'Schwein', 'protein', MEAT, { iron: true }), f('chicken', 'Huhn', 'protein', MEAT),
  f('salmon', 'Lachs', 'protein', FISH, { allergen: 'fish' }), f('cod', 'Kabeljau oder Seelachs', 'protein', FISH, { allergen: 'fish' }), f('trout', 'Forelle', 'protein', FISH, { allergen: 'fish' }),
  f('egg', 'Ei', 'protein', 'Nur hart gekocht (10 Minuten) oder verbacken, dann fein zerdrückt. Kein Rührei, kein weiches Ei.', { allergen: 'egg' }),
  f('lentils', 'Linsen', 'protein', PULSE, { iron: true }), f('chickpeas', 'Kichererbsen', 'protein', PULSE, { iron: true }), f('beans', 'Weiße Bohnen', 'protein', PULSE, { iron: true }),
  f('apple', 'Apfel', 'fruit', 'Gegart als Mus oder sehr fein gerieben. Keine rohen Stücke.'), f('pear', 'Birne', 'fruit', 'Reif und weich, zerdrückt oder als Mus.'), f('banana', 'Banane', 'fruit', 'Reif, mit der Gabel zerdrückt.'),
  f('peach', 'Pfirsich', 'fruit', 'Reif, ohne Haut, zerdrückt.'), f('mango', 'Mango', 'fruit', 'Reif und püriert.', { c: true }), f('kiwi', 'Kiwi', 'fruit', 'Reif und zerdrückt.', { c: true }),
  f('orange', 'Orange', 'fruit', 'Etwas Saft oder Fruchtfleisch ohne Haut in den Brei.', { c: true }), f('berries', 'Beeren', 'fruit', 'Immer zerdrücken, nie ganz. Tiefgekühlte vorher durchkochen.', { c: true }),
  f('grapes', 'Weintrauben', 'fruit', 'Nur ohne Kerne und längs geviertelt, nie ganz.'), f('avocado', 'Avocado', 'fruit', 'Reif, mit der Gabel zerdrückt.'),
  f('yogurt', 'Naturjoghurt', 'dairy', 'Ohne Zucker. Zusammen mit Milch höchstens 200 g am Tag.', { allergen: 'milk', from: 5 }),
  f('milk', 'Kuhmilch im Brei', 'dairy', 'Vollmilch, mit 100 ml anfangen, höchstens 200 ml am Tag. Nicht als Getränk.', { allergen: 'milk', from: 5 }),
  f('peanut', 'Erdnussmus', 'nuts', NUT, { allergen: 'peanut' }), f('almond', 'Mandelmus', 'nuts', NUT, { allergen: 'nuts' }), f('hazelnut', 'Haselnussmus', 'nuts', NUT, { allergen: 'nuts' }),
];
export const foodOf = (id) => FOODS.find((x) => x.id === id);
export const REACTIONS = { love: 'Mag es', meh: 'Skeptisch', bad: 'Beschwerden' };

/** 'unknown' | 'early' (vor 17 Wochen) | 'window' | 'time' (ab 26 Wochen) | 'going' */
export function phaseOf(settings, now) {
  if (settings.feeding.started) return { phase: 'going' };
  const age = ageOf(settings.birth, now);
  if (!age) return { phase: 'unknown' };
  const earliest = birthPlus(settings.birth, 17 * 7);
  const latest = birthPlus(settings.birth, 26 * 7);
  return { phase: now < earliest ? 'early' : now < latest ? 'window' : 'time', earliest, latest };
}

/** Stand je Lebensmittel: wie oft probiert, zuletzt wann, Beschwerden. */
export function tasted(events) {
  const map = new Map();
  for (const e of events) {
    if (e.type !== 'taste') continue;
    const key = e.v === 'own' ? `own:${(e.d?.name ?? '').toLowerCase()}` : e.v;
    const old = map.get(key) ?? { count: 0, bad: false };
    map.set(key, { count: old.count + 1, bad: old.bad || e.d?.react === 'bad', last: e, name: e.v === 'own' ? e.d?.name : foodOf(e.v)?.name });
  }
  return map;
}
export function allergenState(events) {
  const got = tasted(events);
  return Object.keys(ALLERGENS).map((id) => {
    const all = FOODS.filter((x) => x.allergen === id).map((x) => got.get(x.id)).filter(Boolean);
    return { id, count: all.reduce((n, x) => n + x.count, 0), bad: all.some((x) => x.bad), last: Math.max(0, ...all.map((x) => x.last.t)) };
  });
}

/** Warum ein Lebensmittel gerade nicht passt, sonst ''. */
export function blockedBy(food, settings, events, now) {
  if (tasted(events).get(food.id)?.bad || (food.allergen && allergenState(events).find((a) => a.id === food.allergen).bad)) {
    return 'Nach Beschwerden bitte erst ärztlich klären, bevor ihr es wieder gebt.';
  }
  if (food.allergen === 'peanut' && settings.eczema === 'severe') return 'Bei mittlerer oder schwerer Neurodermitis vorher ärztlich auf Erdnussallergie testen lassen.';
  const age = ageOf(settings.birth, now);
  if (food.from && age && age.months < food.from) return `Erst ab Beginn des ${food.from + 1}. Monats.`;
  return '';
}

const MILD = ['carrot', 'parsnip', 'pumpkin', 'zucchini', 'potato', 'sweetpotato'];

/** Drei Vorschläge für heute: Eisen, ein noch fehlendes Allergen, etwas Neues. Bleiben den ganzen Tag gleich. */
export function ideas(settings, events, now) {
  const before = events.filter((e) => e.t < startOfDay(now));
  const got = tasted(before);
  const ok = FOODS.filter((x) => !blockedBy(x, settings, events, now));
  const day = Math.round(startOfDay(now) / DAY);
  const rank = (list) => [...list].sort((a, b) => (got.get(a.id)?.last.t ?? 0) - (got.get(b.id)?.last.t ?? 0));
  const turn = (list) => list[day % Math.max(1, list.length)];
  const out = [];
  const add = (food, why) => food && !out.some((o) => o.food === food) && out.push({ food, why });

  const iron = ok.filter((x) => x.iron);
  const freshIron = iron.filter((x) => !got.has(x.id));
  add(freshIron.length ? turn(freshIron) : rank(iron)[0], 'Gute Eisenquelle');

  // Allergene erst nach ein paar gut vertragenen Lebensmitteln und einzeln. Erdnuss schlägt die App nie von selbst vor:
  // Sie ist nur sinnvoll, wenn die Familie sie regelmäßig isst.
  if (got.size >= 3) {
    const state = allergenState(before);
    const open = ['egg', 'fish', 'wheat', 'milk'].filter((a) => !state.find((s) => s.id === a).count);
    const next = open.map((a) => ok.find((x) => x.allergen === a)).find(Boolean);
    if (next) add(next, `Neu: ${ALLERGENS[next.allergen]}, erst eine kleine Menge`);
    else {
      const again = state.filter((s) => ['egg', 'fish'].includes(s.id) && s.count && now - s.last > 6 * DAY)[0];
      add(again && ok.find((x) => x.allergen === again.id), 'Weiter regelmäßig geben');
    }
  }
  const easy = ok.filter((x) => ['veg', 'fruit', 'grain'].includes(x.group) && !x.allergen && !x.iron);
  // Zum Einstieg mildes Gemüse, danach alles.
  const fresh = easy.filter((x) => !got.has(x.id) && (got.size >= 3 || MILD.includes(x.id)));
  add(fresh.length ? turn(fresh) : rank(easy)[0], fresh.length ? 'Noch nie probiert' : 'Lange nicht gegessen');
  return out;
}
