// Bedürfnis-Modell. Reine Funktionen: (Einträge, Einstellungen, Zeitpunkt) -> Zustand.
// Es läuft kein Zähler mit; jeder Wert wird aus dem Protokoll berechnet und stimmt
// deshalb auch, wenn die App stundenlang geschlossen war.
//
// Eintrag:  { id, type, t, end?, v?, n?, d? }   t/end in ms, end nur bei "sleep" (null = schläft noch)
//           n = Zahl (Temperatur), d = weitere Angaben, beides nur bei den Zusatz-Arten

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

/** Wert, bei dem ein Bedürfnis "fällig" ist. Darunter wird es rot. */
export const DUE = 30;

export const NEEDS = ['food', 'diaper', 'sleep', 'play', 'bath'];

/** Einträge ohne Leiste: Gesundheit, probierte Lebensmittel, Meilensteine, erfüllte Wünsche. */
export const EXTRAS = ['temp', 'med', 'symptom', 'growth', 'taste', 'milestone', 'wish'];

/** Wie schnell ein Bedürfnis im Schlaf sinkt (1 = wie im Wachzustand, 0 = pausiert). */
export const ASLEEP_RATE = { food: 0.5, diaper: 0.5, play: 0, bath: 1 };

/** Einträge, die dichter liegen, gelten beim Lernen als ein Ereignis (Minuten). */
const SAME_EVENT = { food: 25, diaper: 10, play: 20, bath: 360 };

const WEIGHT = { food: 3, diaper: 2, sleep: 3, play: 1.5, bath: 0.5 };
const LEARN_DAYS = 21;

export const DEFAULTS = {
  name: '',
  birth: '', // 'JJJJ-MM-TT'
  eczema: '', // Neurodermitis: '' = nicht beantwortet | 'none' | 'mild' | 'severe'
  createdAt: 0,
  bubbles: true, // Sprüche in der Sprechblase
  sound: true,
  feeding: { started: '', ready: [], step: 0 },
  meds: [],
  needs: {
    food: { every: 180, learn: true },
    diaper: { every: 120, learn: true },
    play: { every: 120, learn: true },
    bath: { every: 3 * 1440, learn: false },
  },
  sleep: { bed: 19 * 60 + 30, wake: 6 * 60 + 30, window: 120, napLen: 60, naps: [], learn: true },
};

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const num = (x, fallback, lo, hi) =>
  typeof x === 'number' && Number.isFinite(x) ? clamp(Math.round(x), lo, hi) : fallback;

const text = (x, max) => (typeof x === 'string' ? x.slice(0, max) : '');
const isDate = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(new Date(`${x}T00:00`).getTime());

/** Macht aus beliebigen gespeicherten Daten gültige Einstellungen. */
export function normalizeSettings(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const d = DEFAULTS;
  const needs = {};
  for (const k of Object.keys(d.needs)) {
    const n = r.needs?.[k] ?? {};
    needs[k] = {
      every: num(n.every, d.needs[k].every, 15, 30 * 1440),
      learn: typeof n.learn === 'boolean' ? n.learn : d.needs[k].learn,
    };
  }
  const s = r.sleep ?? {};
  return {
    name: typeof r.name === 'string' ? r.name.slice(0, 40) : '',
    birth: isDate(r.birth) ? r.birth : '',
    eczema: ['none', 'mild', 'severe'].includes(r.eczema) ? r.eczema : '',
    createdAt: num(r.createdAt, 0, 0, 1e14),
    bubbles: r.bubbles !== false,
    sound: r.sound !== false,
    feeding: {
      started: isDate(r.feeding?.started) ? r.feeding.started : '',
      ready: (Array.isArray(r.feeding?.ready) ? r.feeding.ready : []).filter((x) => typeof x === 'string').slice(0, 10),
      step: num(r.feeding?.step, 0, 0, 9),
    },
    meds: (Array.isArray(r.meds) ? r.meds : []).filter((m) => typeof m?.id === 'string' && typeof m.name === 'string').slice(0, 30).map((m) => ({
      id: m.id.slice(0, 40),
      name: m.name.slice(0, 60),
      agent: text(m.agent, 60),
      dose: text(m.dose, 60),
      gap: num(m.gap, 0, 0, 7 * 1440), // Mindestabstand in Minuten, 0 = nicht angegeben
      max: num(m.max, 0, 0, 24), // Gaben in 24 Stunden, 0 = nicht angegeben
    })),
    needs,
    sleep: {
      bed: num(s.bed, d.sleep.bed, 0, 1439),
      wake: num(s.wake, d.sleep.wake, 0, 1439),
      window: num(s.window, d.sleep.window, 20, 720),
      napLen: num(s.napLen, d.sleep.napLen, 10, 300),
      learn: typeof s.learn === 'boolean' ? s.learn : true,
      naps: (Array.isArray(s.naps) ? s.naps : [])
        .slice(0, 8)
        .map((n) => ({ start: num(n?.start, 720, 0, 1439), len: num(n?.len, 60, 10, 300) }))
        .sort((a, b) => a.start - b.start),
    },
  };
}

/** Verwirft kaputte Einträge und sortiert nach Zeit. */
export function normalizeEvents(list) {
  return (Array.isArray(list) ? list : [])
    .filter((e) => e && typeof e.id === 'string' && (NEEDS.includes(e.type) || EXTRAS.includes(e.type)) && Number.isFinite(e.t))
    .map((e) => {
      const o = { id: e.id, type: e.type, t: e.t };
      if (typeof e.v === 'string') o.v = e.v;
      if (e.type === 'sleep') o.end = Number.isFinite(e.end) ? Math.max(e.end, e.t) : null;
      if (EXTRAS.includes(e.type)) {
        if (Number.isFinite(e.n)) o.n = e.n;
        const d = Object.entries(e.d && typeof e.d === 'object' ? e.d : {})
          .filter(([, v]) => (typeof v === 'string' && v) || Number.isFinite(v))
          .map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 300) : v]);
        if (d.length) o.d = Object.fromEntries(d);
      }
      return o;
    })
    .sort((a, b) => a.t - b.t);
}

// ---------- Zeit ----------

export function minuteOfDay(ts) {
  const d = new Date(ts);
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}

export function startOfDay(ts, offset = 0) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset).getTime();
}

/** Alter in vollendeten Tagen, Wochen und Monaten; null ohne (gültiges) Geburtsdatum. */
export function ageOf(birth, now) {
  if (!isDate(birth)) return null;
  const [y, m, d] = birth.split('-').map(Number);
  const n = new Date(now);
  const days = Math.round((startOfDay(now) - new Date(y, m - 1, d).getTime()) / DAY);
  if (days < 0) return null;
  // Am 31. geboren: In kürzeren Monaten zählt deren letzter Tag.
  const lastDay = new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate();
  const months = (n.getFullYear() - y) * 12 + n.getMonth() - (m - 1) - (n.getDate() < Math.min(d, lastDay) ? 1 : 0);
  return { days, weeks: Math.floor(days / 7), months, monthDay: days > 0 && n.getDate() === Math.min(d, lastDay) };
}
/** Zeitpunkt (lokale Mitternacht) `days` Tage nach der Geburt. */
export function birthPlus(birth, days) {
  const [y, m, d] = birth.split('-').map(Number);
  return new Date(y, m - 1, d + days).getTime();
}

function atMinute(ts, dayOffset, minute) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dayOffset, 0, Math.round(minute)).getTime();
}

const wrapDiff = (a, b) => ((((a - b + 720) % 1440) + 1440) % 1440) - 720;
const wrapDay = (m) => ((m % 1440) + 1440) % 1440;

/** Nachtfenster, das `ts` enthält oder als nächstes kommt. */
function nightFor(ts, bed, wake) {
  const len = wrapDay(wake - bed) || 1440;
  for (let o = -1; o <= 2; o++) {
    const start = atMinute(ts, o, bed);
    const end = atMinute(ts, o, bed + len);
    if (end > ts) return { start, end };
  }
}

export function isNight(ts, plan) {
  return nightFor(ts, plan.bed, plan.wake).start <= ts;
}

// ---------- Schlaf-Hilfen ----------

const sleepsOf = (events) => events.filter((e) => e.type === 'sleep');

function asleepBetween(sleeps, from, to) {
  let sum = 0;
  let cursor = from;
  for (const s of sleeps) {
    const a = Math.max(s.t, cursor);
    const b = Math.min(s.end ?? to, to);
    if (b > a) {
      sum += b - a;
      cursor = b;
    }
  }
  return sum;
}

/** Vergangene Minuten, wobei Schlaf je nach Bedürfnis langsamer zählt. */
export function effectiveMinutes(type, from, to, sleeps) {
  if (to <= from) return 0;
  const asleep = asleepBetween(sleeps, from, to);
  return (to - from - asleep + asleep * ASLEEP_RATE[type]) / MIN;
}

// ---------- Lernen ----------

/** Median; jüngere Beobachtungen zählen mehr (Halbwertszeit 5 Tage). */
function weightedMedian(obs, now) {
  const a = obs
    .map((o) => ({ x: o.x, w: 0.5 ** ((now - o.t) / (5 * DAY)) }))
    .sort((p, q) => p.x - q.x);
  const half = a.reduce((s, o) => s + o.w, 0) / 2;
  let acc = 0;
  for (const o of a) {
    acc += o.w;
    if (acc >= half) return o.x;
  }
}

/** Anteil des Gelernten: 3 Beobachtungen ≈ 27 %, 8 = 50 %, 24 = 75 %, höchstens 90 %. */
const trust = (n) => (n < 3 ? 0 : Math.min(0.9, n / (n + 8)));

function mix(set, obs, now, { circular = false, learn = true } = {}) {
  const n = obs.length;
  const w = learn ? trust(n) : 0;
  const learned = n >= 3 ? weightedMedian(obs, now) : null;
  if (circular) {
    return {
      set, n, w,
      learned: learned === null ? null : wrapDay(set + learned),
      value: learned === null ? set : wrapDay(set + w * learned),
    };
  }
  return { set, n, w, learned, value: learned === null ? set : set + w * (learned - set) };
}

export function intervalObservations(type, set, events, sleeps, now) {
  const list = events.filter((e) => e.type === type && e.t <= now && e.t > now - LEARN_DAYS * DAY);
  const obs = [];
  let prev = null;
  for (const e of list) {
    if (prev) {
      const gap = effectiveMinutes(type, prev.t, e.t, sleeps);
      if (gap < SAME_EVENT[type]) continue; // gehört noch zum vorigen Ereignis
      // Eine volle Windel kommt, wann sie will: Sie sagt nichts über den Routine-Rhythmus.
      const unplanned = type === 'diaper' && e.v === 'poop';
      // Sehr lange Lücken sind fast immer vergessene Einträge.
      if (!unplanned && gap <= set * 3) obs.push({ x: gap, t: e.t });
    }
    prev = e;
  }
  return obs;
}

function learnSleep(cfg, sleeps, now) {
  const done = sleeps.filter((s) => s.end !== null && s.end <= now && s.t > now - LEARN_DAYS * DAY && s.end - s.t >= 5 * MIN);
  const nights = new Map();
  const naps = [];
  for (const s of done) {
    const n = nightFor(s.t, cfg.bed, cfg.wake);
    const overlap = Math.max(0, Math.min(s.end, n.end) - Math.max(s.t, n.start));
    if (overlap >= (s.end - s.t) / 2) {
      const g = nights.get(n.start) ?? { from: Infinity, to: 0, sum: 0 };
      g.from = Math.min(g.from, s.t);
      g.to = Math.max(g.to, s.end);
      g.sum += s.end - s.t;
      nights.set(n.start, g);
    } else naps.push(s);
  }

  const bedObs = [];
  const wakeObs = [];
  for (const g of nights.values()) {
    if (g.sum < 3 * HOUR) continue;
    const b = wrapDiff(minuteOfDay(g.from), cfg.bed);
    const w = wrapDiff(minuteOfDay(g.to), cfg.wake);
    if (Math.abs(b) <= 180) bedObs.push({ x: b, t: g.from });
    if (Math.abs(w) <= 180) wakeObs.push({ x: w, t: g.to });
  }

  // Wachphasen am Tag: Ende eines Schlafs bis zum Beginn des nächsten.
  const windowObs = [];
  for (let i = 1; i < done.length; i++) {
    const gap = (done[i].t - done[i - 1].end) / MIN;
    const night = nightFor(done[i - 1].end, cfg.bed, cfg.wake);
    const wokeAtNight = night.start <= done[i - 1].end && night.end - done[i - 1].end > 45 * MIN;
    if (!wokeAtNight && gap >= 20 && gap <= cfg.window * 3) windowObs.push({ x: gap, t: done[i].t });
  }

  const opt = { learn: cfg.learn };
  const slots = cfg.naps.map((n) => ({ ...n, starts: [], lens: [] }));
  const rest = [];
  for (const s of naps) {
    const m = minuteOfDay(s.t);
    let best = null;
    for (const slot of slots) {
      const d = Math.abs(wrapDiff(m, slot.start));
      if (d <= 75 && (!best || d < best.d)) best = { slot, d };
    }
    if (best) {
      best.slot.starts.push({ x: wrapDiff(m, best.slot.start), t: s.t });
      best.slot.lens.push({ x: (s.end - s.t) / MIN, t: s.t });
    } else rest.push({ s, m });
  }
  const planned = slots.map((slot) => ({
    start: mix(slot.start, slot.starts, now, { circular: true, ...opt }).value,
    len: mix(slot.len, slot.lens, now, opt).value,
    n: slot.starts.length,
    found: false,
  }));

  // Regelmäßige Nickerchen, die niemand eingestellt hat.
  if (cfg.learn && rest.length) {
    const days = new Set(done.map((s) => startOfDay(s.t))).size;
    rest.sort((a, b) => a.m - b.m);
    const groups = [];
    for (const r of rest) {
      const g = groups.at(-1);
      if (g && r.m - g.at(-1).m <= 40 && r.m - g[0].m <= 150) g.push(r);
      else groups.push([r]);
    }
    for (const g of groups) {
      const onDays = new Set(g.map((r) => startOfDay(r.s.t))).size;
      if (onDays < 5 || onDays < days * 0.6) continue;
      planned.push({
        start: weightedMedian(g.map((r) => ({ x: r.m, t: r.s.t })), now),
        len: weightedMedian(g.map((r) => ({ x: (r.s.end - r.s.t) / MIN, t: r.s.t })), now),
        n: g.length,
        found: true,
      });
    }
  }

  const bed = mix(cfg.bed, bedObs, now, { circular: true, ...opt });
  const wake = mix(cfg.wake, wakeObs, now, { circular: true, ...opt });
  const window = mix(cfg.window, windowObs, now, opt);
  const napLen = mix(cfg.napLen, naps.map((s) => ({ x: (s.end - s.t) / MIN, t: s.t })), now, opt);
  return {
    bed: bed.value, wake: wake.value, window: window.value, napLen: napLen.value,
    naps: planned.sort((a, b) => a.start - b.start),
    explicit: cfg.naps.length > 0,
    info: { bed, wake, window, napLen },
  };
}

/** Der geltende Rhythmus: eingestellte Werte, je nach Datenlage mit Gelerntem gemischt. */
export function buildPlan(events, settings, now) {
  const sleeps = sleepsOf(events);
  const needs = {};
  for (const [k, cfg] of Object.entries(settings.needs)) {
    needs[k] = mix(cfg.every, intervalObservations(k, cfg.every, events, sleeps, now), now, { learn: cfg.learn });
  }
  return { needs, sleep: learnSleep(settings.sleep, sleeps, now) };
}

// ---------- Schlafbedarf ----------

/** Wann das Baby wieder schlafen sollte, wenn es um `woke` aufgewacht ist. */
export function nextSleepAt(woke, p) {
  const night = nightFor(woke, p.bed, p.wake);
  if (night.start <= woke) {
    if (night.end - woke > 45 * MIN) return woke + 30 * MIN; // nachts wach: bald weiterschlafen
  }
  const bedAt = night.start > woke ? night.start : nightFor(night.end + MIN, p.bed, p.wake).start;
  const soonest = woke + p.window * 0.4 * MIN;
  let nap = Infinity;
  for (const s of p.naps) {
    for (const o of [0, 1]) {
      const at = atMinute(woke, o, s.start);
      if (at >= soonest && at < nap) nap = at;
    }
  }
  if (p.explicit) return Math.min(nap, bedAt);

  let due = woke + p.window * MIN;
  const slack = p.window * 0.5 * MIN;
  if (Math.abs(nap - due) <= slack) due = nap;
  return bedAt - due < slack ? bedAt : due;
}

function expectedWake(start, p) {
  const night = nightFor(start, p.bed, p.wake);
  if (start >= night.start - 60 * MIN) {
    return { at: Math.max(night.end, start + 20 * MIN), full: 180 };
  }
  const m = minuteOfDay(start);
  const slot = p.naps.find((s) => Math.abs(wrapDiff(m, s.start)) <= 75);
  const len = slot ? slot.len : p.napLen;
  return { at: start + len * MIN, full: len };
}

const tired = (woke, level, at, p) => {
  const past = 0.43 * p.window * MIN; // vom Fälligkeitspunkt bis ganz leer
  if (level <= DUE) return Math.max(0, level - (DUE * (at - woke)) / past);
  const due = nextSleepAt(woke, p);
  if (at <= due) return level - ((level - DUE) * (at - woke)) / (due - woke);
  return Math.max(0, DUE - (DUE * (at - due)) / past);
};

function sleepState(sleeps, settings, p, now) {
  const recent = sleeps.filter((s) => s.t <= now && (s.end ?? now) > now - 4 * DAY);
  let woke = Math.min(settings.createdAt || now, now);
  if (recent.length) woke = Math.min(woke, recent[0].t);
  woke = Math.max(woke, now - 4 * DAY);
  let level = 75;
  for (const s of recent) {
    const start = Math.max(s.t, woke);
    const end = Math.min(s.end ?? now, now);
    if (end < start) continue;
    level = tired(woke, level, start, p);
    const { at, full } = expectedWake(s.t, p);
    level = Math.min(100, level + ((end - start) / MIN / full) * 100);
    if (s.end === null || s.end > now) {
      return { value: level, asleep: { since: s.t, until: at, id: s.id }, dueIn: (at - now) / MIN };
    }
    woke = end;
  }
  const due = level <= DUE ? woke : nextSleepAt(woke, p);
  return { value: tired(woke, level, now, p), asleep: null, dueIn: (due - now) / MIN };
}

// ---------- Gesamtzustand ----------

export function moodLabel(v) {
  if (v >= 76) return 'Rundum glücklich';
  if (v >= 58) return 'Zufrieden';
  if (v >= 38) return 'Geht so';
  if (v >= 22) return 'Quengelig';
  return 'Unglücklich';
}

export function getState(events, settings, now, plan = buildPlan(events, settings, now)) {
  const sleeps = sleepsOf(events);
  const sleep = sleepState(sleeps, settings, plan.sleep, now);
  const needs = {};
  for (const k of NEEDS) {
    if (k === 'sleep') {
      const last = sleeps.filter((s) => s.t <= now).at(-1) ?? null;
      needs.sleep = { value: sleep.value, dueIn: sleep.dueIn, last, paused: false };
      continue;
    }
    const last = events.filter((e) => e.type === k && e.t <= now).at(-1) ?? null;
    const every = plan.needs[k].value;
    // Ohne Eintrag starten wir bei 75 ab dem Einrichten der App.
    const from = last ? last.t : settings.createdAt || now;
    const top = last ? 100 : 75;
    const used = effectiveMinutes(k, from, now, sleeps);
    const left = (every * (top - DUE)) / (100 - DUE) - used;
    const rate = sleep.asleep ? ASLEEP_RATE[k] : 1;
    needs[k] = {
      value: clamp(top - ((100 - DUE) * used) / every, 0, 100),
      dueIn: left <= 0 ? left : rate ? left / rate : Infinity,
      last,
      paused: rate === 0,
    };
  }

  // Wie bei den Sims zieht ein leeres Bedürfnis die Laune stärker, als volle sie heben.
  let sum = 0;
  let total = 0;
  for (const k of NEEDS) {
    const v = needs[k].value;
    const w = WEIGHT[k] * (1 + (100 - v) / 50);
    sum += v * w;
    total += w;
  }
  const worst = Math.min(needs.food.value, needs.diaper.value, needs.sleep.value);
  const mood = 0.65 * (sum / total) + 0.35 * worst;
  return { needs, asleep: sleep.asleep, mood: { value: mood, label: moodLabel(mood) } };
}

/** Grün (100) über Gelb und Orange nach Rot (0). */
export function needColor(v) {
  const stops = [[0, 355, 82, 52], [30, 14, 92, 54], [55, 46, 96, 52], [78, 84, 68, 48], [100, 112, 66, 46]];
  const x = clamp(v, 0, 100);
  const i = Math.max(1, stops.findIndex((s) => s[0] >= x));
  const [a, b] = [stops[i - 1], stops[i]];
  const f = (x - a[0]) / (b[0] - a[0]);
  const h = ((a[1] > 300 ? a[1] - 360 : a[1]) * (1 - f) + b[1] * f + 360) % 360;
  return `hsl(${h.toFixed(0)} ${(a[2] + (b[2] - a[2]) * f).toFixed(0)}% ${(a[3] + (b[3] - a[3]) * f).toFixed(0)}%)`;
}
