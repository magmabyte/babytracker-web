import {
  DAY, DEFAULTS, DUE, MIN, NEEDS, ageOf, buildPlan, getState, isNight, needColor, normalizeEvents, normalizeSettings, startOfDay,
} from './model.js';
import { NB, clock, dayName, dur, esc, hhmm, inDur, localInput, round5, toMin } from './format.js';
import { EXTRA, extraIcon, openExtra } from './extras.js';
import { mostUrgent, speak } from './wishes.js';
import { reached } from './milestones.js';
import { roomWorld, skyOf } from './room.js';
import { feedingView } from './view-feeding.js';
import { healthView } from './view-health.js';
import { albumView } from './view-album.js';
import { ICONS } from './icons.js';
import { createScene } from './scene.js';
import { createStore, newId } from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);

const TYPES = {
  food: { name: 'Essen', act: 'Gefüttert', due: 'Hunger', todo: 'Füttern', color: '#ffb84d', variants: { breast: 'Stillen', bottle: 'Flasche', solid: 'Brei' } },
  diaper: { name: 'Windel', act: 'Gewickelt', due: 'Windel', todo: 'Windel wechseln', color: '#7fe3c4', variants: { wet: 'Nass', poop: 'Groß' } },
  sleep: { name: 'Schlafen', act: 'Schläft ein', due: 'Müde', todo: 'Schlafen legen', color: '#93a9ff' },
  play: { name: 'Spielen', act: 'Gespielt', due: 'Langeweile', todo: 'Spielen', color: '#ff9cc2' },
  bath: { name: 'Baden', act: 'Gebadet', due: 'Baden', todo: 'Baden', color: '#6fd0ff' },
};
const STORED = {
  app: 'Gespeichert in der App auf diesem Gerät. Beim Löschen der App gehen die Einträge verloren, sichere sie ab und zu.',
  browser: 'Gespeichert nur in diesem Browser auf diesem Gerät. Sichere sie ab und zu.',
  shared: 'Gespeichert in deinem Claude-Konto. Alle Geräte, die diese Seite öffnen, sehen denselben Stand.',
};
const NAV = { home: ['Zustand', 'home'], log: ['Verlauf', 'log'], feeding: ['Beikost', 'spoon'], health: ['Gesundheit', 'health'], album: ['Album', 'album'] };
const VIEWS = [...Object.keys(NAV), 'settings'];

// ---------- Zustand der Oberfläche ----------

let view = 'home';
let shownDays = 7;
const hidden = new Set();
let toast = null;
let toastTimer = 0;
let planCache = null;
let booted = false; // der Speicher meldet sich, bevor die Oberfläche steht

const store = createStore(() => {
  planCache = null;
  if (booted) render();
});
const data = store.state;
const settings = () => data.settings ?? normalizeSettings(DEFAULTS);
function plan(now) {
  if (!planCache || now - planCache.at > 5 * MIN) planCache = { at: now, value: buildPlan(data.events, settings(), now) };
  return planCache.value;
}
const byId = (id) => data.events.find((e) => e.id === id);
const openSleep = () => data.events.findLast((e) => e.type === 'sleep' && e.end === null);

// ---------- Aufbau ----------

$('#nav').innerHTML = Object.entries(NAV).map(([k, [name, icon]]) => `<button type="button" data-view="${k}">${ICONS[icon]}<span>${name}</span></button>`).join('');
$('#needs').innerHTML = NEEDS.map((k) => `
  <div class="need" data-need="${k}">
    <button type="button" class="info" data-detail="${k}">
      <span class="ico">${ICONS[k]}</span>
      <span><span class="lbl"><b>${TYPES[k].name}</b><span></span></span>
      <span class="bar"><i></i></span></span>
    </button>
    <button type="button" class="btn" data-act="${k}">${TYPES[k].act}</button>
  </div>`).join('');
const scene = createScene($('#room'), ICONS, Object.fromEntries(NEEDS.map((k) => [k, TYPES[k].todo])), act);

function statusText(k, n, st) {
  if (k === 'sleep') {
    if (st.asleep) return `seit ${dur((Date.now() - st.asleep.since) / MIN)}`;
    return n.dueIn >= 1 ? `in ${inDur(n.dueIn)}` : 'jetzt müde';
  }
  if (n.paused && n.value > DUE) return 'pausiert';
  if (n.dueIn >= 1) return `in ${inDur(n.dueIn)}`;
  return n.dueIn > -10 || n.dueIn === -Infinity ? 'jetzt fällig' : `seit ${inDur(-n.dueIn)} fällig`;
}

function headline(st) {
  if (st.asleep) {
    return st.asleep.until > Date.now() ? `Wacht gegen ${clock(Math.round(st.asleep.until / (5 * MIN)) * 5 * MIN)} auf` : 'Wacht bald auf';
  }
  const urgent = mostUrgent(st.needs);
  if (urgent) return `Jetzt: ${TYPES[urgent].todo}`;
  const next = NEEDS.map((k) => ({ k, ...st.needs[k] })).sort((a, b) => a.dueIn - b.dueIn)[0];
  return `${TYPES[next.k].todo} in ${inDur(next.dueIn)}`;
}

const canUse = () => data.status !== 'loading' && !(data.status === 'error' && data.kind === 'app');

function render() {
  const now = Date.now();
  const p = plan(now);
  const st = getState(data.events, settings(), now, p);
  const ready = canUse();

  document.body.dataset.view = view;
  const sky = skyOf(now);
  document.body.dataset.sky = sky;
  document.body.classList.toggle('night', sky === 'night');
  document.body.classList.toggle('asleep', !!st.asleep);
  document.documentElement.style.setProperty('--mood', needColor(st.mood.value));
  const name = settings().name || 'Unser Baby';
  $('#name').textContent = name;
  $('#mood').textContent = ready ? (st.asleep ? 'Schläft' : st.mood.label) : data.status === 'loading' ? 'Lädt …' : '';
  renderSpeech(st, now, p, ready);

  for (const k of NEEDS) {
    const n = st.needs[k];
    const el = $(`[data-need=${k}]`);
    const text = ready ? statusText(k, n, st) : '';
    el.style.setProperty('--c', needColor(n.value));
    el.classList.toggle('due', ready && n.value <= DUE && !(k === 'sleep' && st.asleep));
    $('.bar i', el).style.width = `${n.value.toFixed(1)}%`;
    $('.lbl span', el).textContent = text;
    $('.info', el).setAttribute('aria-label', `${TYPES[k].name}: ${Math.round(n.value)} von 100, ${text}. Details`);
    const btn = $('.btn', el);
    btn.disabled = !ready;
    if (k === 'sleep') btn.textContent = st.asleep ? 'Aufgewacht' : TYPES.sleep.act;
  }
  scene.update(st, now, needColor, DUE, roomWorld({ events: data.events, birth: settings().birth, now, sick: views.health.state(now).sick, trophies: reached(data.events).size }));
  tintStatusBar(view === 'home' && (sky === 'day' || sky === 'dawn'));

  $('#notice').hidden = !data.message;
  $('#notice').textContent = data.message;
  for (const b of document.querySelectorAll('#nav button')) {
    if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  for (const v of VIEWS) $('#' + v).hidden = v !== view;
  renderKeepingFocus($('#today'), todayHtml(now));
  if (view === 'log') renderKeepingFocus($('#log'), logHtml(now));
  if (view === 'settings') renderKeepingFocus($('#settings'), settingsHtml(p));
  if (views[view]) renderKeepingFocus($('#' + view), views[view].html(now));
  renderToast();
  if (data.status === 'ready' && !data.settings && !$('#sheet').open) openWelcome();
}

/** Sprechblase: oben, was das Baby "sagt", darunter die sachliche Angabe. */
let speech = {};
function renderSpeech(st, now, p, ready) {
  const fact = ready ? headline(st) : '';
  const s = settings();
  const show = ready && s.bubbles;
  speech = show
    ? speak({ state: st, events: data.events, age: ageOf(s.birth, now), now, night: isNight(now, p.sleep), sick: views.health.state(now).sick, wish: views.album.wish(now) })
    : { need: mostUrgent(st.needs) };
  $('#next').hidden = !ready;
  $('#next').classList.toggle('plain', !show);
  const line = show ? speech.text : fact;
  if ($('#next b').textContent !== line) $('#next b').textContent = line;
  $('#next small').textContent = show ? (speech.wish ? 'Wunsch des Tages' : fact) : '';
}
$('#next').addEventListener('click', () => {
  if (!canUse()) return;
  if (!data.settings) return openWelcome();
  if (speech.wish) views.album.openWish();
  else if (speech.health) setView('health');
  else openDetail(speech.need ?? NEEDS.map((k) => ({ k, v: getState(data.events, settings(), Date.now()).needs[k].dueIn })).sort((a, b) => a.v - b.v)[0].k);
});

// Während ein Finger oder die Maus gedrückt ist, darf die Taste darunter nicht ausgetauscht werden.
let pressing = false;
addEventListener('pointerdown', () => { pressing = true; }, true);
for (const type of ['pointerup', 'pointercancel']) {
  addEventListener(type, () => setTimeout(() => {
    pressing = false;
    render();
  }), true);
}

/** Tauscht den Inhalt aus, ohne jemanden beim Tippen zu stören. */
function renderKeepingFocus(root, html) {
  if (root._html === html || (pressing && root._html)) return;
  const active = root.contains(document.activeElement) ? document.activeElement : null;
  if (active?.matches('input:not([type=checkbox]),textarea')) return;
  root._html = html;
  root.innerHTML = html;
  if (active?.id) document.getElementById(active.id)?.focus();
}

// ---------- Eintragen ----------

function act(type) {
  if (!canUse()) return;
  if (!data.settings) return openWelcome();
  const now = Date.now();
  navigator.vibrate?.(12);
  const sleeping = openSleep();

  if (type === 'sleep') {
    if (!sleeping) {
      const ev = { id: newId(), type, t: now, end: null };
      const saving = store.put(ev);
      return showToast({ id: ev.id, field: 't', base: now, text: 'Schläft ein', saving, undo: () => store.remove(ev.id) });
    }
    if (now - sleeping.t < MIN) { // direkt wieder angetippt: war ein Versehen
      store.remove(sleeping.id);
      return showToast({ text: 'Schlaf wieder gelöscht', undo: () => store.put(sleeping) });
    }
    const saving = store.put({ ...sleeping, end: now });
    celebrateAfter(saving);
    return showToast({ id: sleeping.id, field: 'end', base: now, text: 'Aufgewacht', saving, undo: () => store.put(sleeping) });
  }

  const last = data.events.findLast((e) => e.type === type);
  if (last && Math.abs(now - last.t) < MIN) {
    return showToast({ id: last.id, field: 't', base: last.t, text: `${TYPES[type].act}, schon eingetragen`, undo: () => store.remove(last.id) });
  }
  const ev = { id: newId(), type, t: now };
  const saving = store.put(ev);
  celebrateAfter(saving);
  // Wer spielt oder badet, schläft nicht mehr.
  const woke = sleeping && (type === 'play' || type === 'bath');
  if (woke) store.put({ ...sleeping, end: now });
  showToast({
    id: ev.id, field: 't', base: now, saving, text: TYPES[type].act + (woke ? ', Schlaf beendet' : ''),
    undo: () => {
      store.remove(ev.id);
      if (woke) store.put(sleeping);
    },
  });
}

async function celebrateAfter(saving) {
  if (await saving) views.album.celebrateNew();
}

const TOAST_MS = 7000;
function showToast(t) {
  toast = { ago: 0, status: 'saved', ...t };
  trackSaving(t.saving);
  renderToast();
  holdToast();
}
/** Zeigt "Gespeichert" erst, wenn der Speicher es bestätigt hat. */
function trackSaving(result) {
  if (!result?.then) return;
  const mine = toast;
  mine.saving = result;
  mine.status = 'saving';
  result.then((ok) => {
    if (mine.saving !== result) return; // inzwischen wurde noch etwas geändert
    mine.status = ok ? 'saved' : 'failed';
    if (toast === mine) renderToast();
  });
}
function holdToast() {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, TOAST_MS);
  // Die Linie am unteren Rand läuft ab, solange die Meldung noch stehen bleibt.
  const line = $('#toast .timer');
  if (line) line.replaceWith(line.cloneNode());
}
function hideToast() {
  clearTimeout(toastTimer);
  toast = null;
  renderToast();
}
const SAVE_STATUS = { saved: 'Gespeichert', saving: 'Wird gespeichert …', failed: 'Nicht gespeichert' };
function renderToast() {
  const box = $('#toast');
  if (toast?.id && !byId(toast.id)) return hideToast();
  box.hidden = !toast;
  if (!toast) return;
  if (!box.firstChild) box.innerHTML = `<div class="body"></div><i class="timer" style="animation-duration:${TOAST_MS}ms"></i>`;
  const ev = toast.id && byId(toast.id);
  const variants = ev && TYPES[ev.type]?.variants;
  const chip = (id, attr, on, label) => `<button type="button" class="chip" id="t-${id}" ${attr} aria-pressed="${on}">${label}</button>`;
  const html = `<div class="top ${toast.status}"><span class="tick">${toast.status === 'failed' ? ICONS.close : ICONS.check}</span>
      <span><b>${esc(toast.text)}${ev ? ` um ${clock(ev[toast.field] ?? ev.t)}` : ''}</b><small>${SAVE_STATUS[toast.status]}</small></span></div>`
    + (variants ? `<div class="chips">${Object.entries(variants).map(([k, l]) => chip(k, `data-v="${k}"`, ev.v === k, l)).join('')}</div>` : '')
    + (ev ? `<div class="chips">${[5, 15, 30].map((m) => chip(m, `data-ago="${m}" aria-label="vor ${m} Minuten"`, toast.ago === m, `−${m}${NB}Min`)).join('')}<button type="button" class="chip" data-edit="${esc(ev.id)}" aria-label="Andere Zeit wählen">Zeit …</button></div>` : '')
    + '<div class="ends"><button type="button" class="undo" data-undo>Rückgängig</button><button type="button" class="done" data-done>Fertig</button></div>';
  const body = $('.body', box);
  if (body._html === html) return;
  const focused = body.contains(document.activeElement) ? document.activeElement.id : '';
  body.innerHTML = body._html = html;
  if (focused) document.getElementById(focused)?.focus();
}
// Antippen neben der Meldung schließt sie. Läuft vor den Tasten, die eine neue Meldung zeigen.
document.addEventListener('click', (e) => {
  if (toast && !e.target.closest('#toast')) hideToast();
}, true);

$('#toast').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || !toast) return;
  if ('done' in b.dataset) return hideToast();
  holdToast();
  if ('undo' in b.dataset) {
    toast.undo();
    return hideToast();
  }
  const ev = byId(toast.id);
  if (!ev) return;
  if (b.dataset.edit) {
    hideToast();
    return openEntry(ev);
  }
  const save = (next) => {
    trackSaving(store.put(next));
    renderToast();
  };
  if (b.dataset.v) return save({ ...ev, v: ev.v === b.dataset.v ? undefined : b.dataset.v });
  const ago = Number(b.dataset.ago);
  toast.ago = toast.ago === ago ? 0 : ago;
  let t = toast.base - toast.ago * MIN;
  if (toast.field === 'end') t = Math.max(t, ev.t + MIN);
  if (ev.type === 'sleep' && toast.field === 't') {
    const before = data.events.findLast((o) => o.type === 'sleep' && o.id !== ev.id && o.end);
    if (before) t = Math.max(t, Math.min(before.end, toast.base));
  }
  save({ ...ev, [toast.field]: t });
});

// ---------- Blätter (Dialoge) ----------

const sheet = $('#sheet');
let locked = false;
function openSheet(title, body, { lock = false } = {}) {
  locked = lock;
  sheet.innerHTML = `<div class="head"><h2 id="sheet-title">${esc(title)}</h2>${lock ? '' : `<button type="button" class="x" data-close aria-label="Schließen">${ICONS.close}</button>`}</div>${body}`;
  sheet.setAttribute('aria-labelledby', 'sheet-title');
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
const closeSheet = () => {
  locked = false;
  if (sheet.open) sheet.close();
};
sheet.addEventListener('cancel', (e) => locked && e.preventDefault());
sheet.addEventListener('click', (e) => {
  if ((e.target === sheet && !locked) || e.target.closest('[data-close]')) closeSheet();
});

/** Öffnet das passende Formular für jede Art von Eintrag. */
const openEntry = (ev) => (TYPES[ev.type] ? openEdit(ev) : openExtra(ctx, ev));
function openEdit(ev) {
  const isNew = !byId(ev.id);
  const type = TYPES[ev.type];
  const sleep = ev.type === 'sleep';
  openSheet(isNew ? `${type.name} nachtragen` : `${type.name} bearbeiten`, `
    <form class="stack">
      <label>${sleep ? 'Eingeschlafen' : 'Wann'}<input id="ed-t" type="datetime-local" required value="${localInput(ev.t)}"></label>
      ${sleep ? `<label>Aufgewacht (leer = schläft noch)<input id="ed-end" type="datetime-local" value="${ev.end ? localInput(ev.end) : ''}"></label>` : ''}
      ${type.variants ? `<div class="chips filter" style="margin:0">${Object.entries(type.variants).map(([k, l]) => `<button type="button" class="chip" style="--k:${type.color}" data-v="${k}" aria-pressed="${ev.v === k}">${l}</button>`).join('')}</div>` : ''}
      <p class="err" role="alert" hidden></p>
      <button class="btn go">Speichern</button>
      ${isNew ? '' : '<button type="button" class="btn danger" data-del>Eintrag löschen</button>'}
    </form>`);
  const form = $('form', sheet);
  let v = ev.v;
  form.addEventListener('click', (e) => {
    const c = e.target.closest('[data-v]');
    if (c) {
      v = v === c.dataset.v ? undefined : c.dataset.v;
      for (const b of form.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === v);
    }
    if (e.target.closest('[data-del]')) {
      store.remove(ev.id);
      closeSheet();
      showToast({ text: 'Eintrag gelöscht', undo: () => store.put(ev) });
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fail = (msg) => {
      $('.err', form).textContent = msg;
      $('.err', form).hidden = false;
    };
    const parse = (id, old) => {
      const value = $(id, form)?.value;
      if (!value) return null;
      // Unverändert gelassene Felder behalten ihre Sekunden.
      return old && value === localInput(old) ? old : new Date(value).getTime();
    };
    const t = parse('#ed-t', ev.t);
    const end = sleep ? parse('#ed-end', ev.end) : undefined;
    if (!t) return fail('Bitte eine Zeit angeben.');
    if (t > Date.now() + MIN || (end && end > Date.now() + MIN)) return fail('Die Zeit liegt in der Zukunft.');
    if (sleep && end !== null && end <= t) return fail('Das Aufwachen muss nach dem Einschlafen liegen.');
    if (sleep) {
      const clash = data.events.find((o) => o.type === 'sleep' && o.id !== ev.id && o.t < (end ?? Infinity) && (o.end ?? Infinity) > t);
      if (clash) return fail(`Überschneidet sich mit einem anderen Schlaf (${dayName(clash.t, Date.now())}, ${clock(clash.t)}).`);
    }
    const next = { id: ev.id, type: ev.type, t };
    if (v) next.v = v;
    if (sleep) next.end = end;
    store.put(next);
    closeSheet();
  });
}

const variantName = (ev) => TYPES[ev.type].variants?.[ev.v];
function itemHtml(ev) {
  const x = EXTRA[ev.type];
  if (x) {
    const sub = x.sub(ev);
    return `<button type="button" class="item" data-edit="${esc(ev.id)}" style="--k:${x.color}"><span class="ico">${extraIcon(ev)}</span><span>${esc(x.title(ev))}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><time>${clock(ev.t)}</time></button>`;
  }
  const t = TYPES[ev.type];
  const sub = ev.type === 'sleep' ? (ev.end ? dur((ev.end - ev.t) / MIN) : 'schläft noch') : variantName(ev);
  return `<button type="button" class="item" data-edit="${esc(ev.id)}" style="--k:${t.color}"><span class="ico">${ICONS[ev.type]}</span><span>${t.name}${sub ? ` <small>${esc(sub)}</small>` : ''}</span><time>${clock(ev.t)}${ev.end ? `–${clock(ev.end)}` : ''}</time></button>`;
}

const every = (min) => (min >= 1440 && Math.round(min / 1440) === 1 ? 'jeden Tag' : `alle ${dur(round5(min))}`);
function learnedHtml(m, fmt = every) {
  if (m.learned === null) return `<p class="learned">Gelernt wird ab etwa vier Einträgen.</p>`;
  if (!m.w) return `<p class="learned">Beobachtet: ${fmt(m.learned)}. Es gilt deine Einstellung.</p>`;
  return `<p class="learned">Gelernt aus ${m.n} Abständen: ${fmt(m.learned)}. <b>Es gilt: ${fmt(m.value)}</b></p>`;
}

function openDetail(k) {
  const now = Date.now();
  const p = plan(now);
  const n = getState(data.events, settings(), now, p).needs[k];
  const recent = data.events.filter((e) => e.type === k).slice(-6).reverse();
  const rhythm = k === 'sleep'
    ? sleepSummary(p.sleep)
    : `<p>Fällig ${every(settings().needs[k].every)}${k === 'food' || k === 'diaper' ? ', im Schlaf halb so oft' : ''}.</p>${learnedHtml(p.needs[k])}`;
  let day = '';
  openSheet(TYPES[k].name, `<div class="stack">
    <span class="bar" style="--c:${needColor(n.value)}"><i style="width:${n.value}%"></i></span>
    <div>${rhythm}</div>
    <div>${recent.map((e) => {
      const d = dayName(e.t, now);
      const head = d === day ? '' : `<h3 class="dayhead">${d}</h3>`;
      day = d;
      return head + itemHtml(e);
    }).join('') || '<p class="soft">Noch nichts eingetragen.</p>'}</div>
    <div class="fields"><button type="button" class="btn ghost" data-add="${k}">Nachtragen</button><button type="button" class="btn go" data-now="${k}">${k === 'sleep' && openSleep() ? 'Aufgewacht' : TYPES[k].act}</button></div></div>`);
}
sheet.addEventListener('click', (e) => {
  const add = e.target.closest('[data-add]');
  if (add) openEdit(blank(add.dataset.add));
  const edit = e.target.closest('[data-edit]');
  if (edit && byId(edit.dataset.edit)) openEntry(byId(edit.dataset.edit));
  const direct = e.target.closest('[data-now]');
  if (direct) {
    closeSheet();
    act(direct.dataset.now);
  }
});
const blank = (type) => (type === 'sleep'
  ? { id: newId(), type, t: Date.now() - 60 * MIN, end: Date.now() }
  : { id: newId(), type, t: Date.now() - 30 * MIN });

// ---------- Verlauf ----------

function todayHtml(now) {
  const list = data.events.filter((e) => e.t >= startOfDay(now) || (e.type === 'sleep' && e.end === null)).reverse();
  if (!list.length) return '';
  const asleep = list.concat(data.events.filter((e) => e.type === 'sleep' && e.t < startOfDay(now) && e.end > startOfDay(now)))
    .filter((e) => e.type === 'sleep').reduce((sum, e) => sum + (e.end ?? now) - Math.max(e.t, startOfDay(now)), 0);
  return `<div class="dayhead"><h3>Heute</h3>${asleep ? `<small>${dur(asleep / MIN)} Schlaf</small>` : ''}</div>${list.slice(0, 6).map(itemHtml).join('')}`;
}
$('#today').addEventListener('click', (e) => {
  const b = e.target.closest('[data-edit]');
  if (b) openEntry(byId(b.dataset.edit));
});

function logHtml(now) {
  const days = Array.from({ length: 7 }, (_, i) => startOfDay(now, -i));
  const lanes = { food: 3, diaper: 10, play: 17, bath: 24 };
  const pct = (ts, from) => (((ts - from) / (startOfDay(from, 1) - from)) * 100).toFixed(2);
  const rows = days.map((from) => {
    const to = startOfDay(from, 1);
    const marks = data.events.filter((e) => TYPES[e.type] && !hidden.has(e.type)).map((e) => {
      if (e.type === 'sleep') {
        const a = Math.max(e.t, from), b = Math.min(e.end ?? now, to);
        return b > a ? `<i class="sleep" style="left:${pct(a, from)}%;width:${(pct(b, from) - pct(a, from)).toFixed(2)}%"></i>` : '';
      }
      return e.t >= from && e.t < to ? `<i class="tick" style="left:${pct(e.t, from)}%;top:${lanes[e.type]}px;background:${TYPES[e.type].color}"></i>` : '';
    });
    return `<div class="day"><span>${dayName(from, now, true)}</span><div class="lane">${marks.join('')}</div></div>`;
  }).join('');

  const list = data.events.filter((e) => !hidden.has(TYPES[e.type] ? e.type : 'extra')).reverse();
  const groups = Map.groupBy ? Map.groupBy(list, (e) => startOfDay(e.t)) : list.reduce((m, e) => m.set(startOfDay(e.t), [...(m.get(startOfDay(e.t)) ?? []), e]), new Map());
  const all = [...groups];
  const body = all.slice(0, shownDays).map(([d, evs]) => {
    const asleep = data.events.filter((e) => e.type === 'sleep').reduce((s, e) => s + Math.max(0, Math.min(e.end ?? now, startOfDay(d, 1)) - Math.max(e.t, d)), 0);
    return `<div class="dayhead"><h3>${dayName(d, now)}</h3>${asleep ? `<small>${dur(asleep / MIN)} Schlaf</small>` : ''}</div>${evs.map(itemHtml).join('')}`;
  }).join('');

  return `<div class="row"><h2>Verlauf</h2></div>
    <div class="chips filter">${NEEDS.map((k) => `<button type="button" id="f-${k}" class="chip" style="--k:${k === 'sleep' ? '#5d7ff0' : TYPES[k].color}" data-filter="${k}" aria-pressed="${!hidden.has(k)}">${TYPES[k].name}</button>`).join('')}<button type="button" id="f-extra" class="chip" style="--k:#ffd23f" data-filter="extra" aria-pressed="${!hidden.has('extra')}">Weiteres</button></div>
    <div class="strip" role="img" aria-label="Die letzten sieben Tage auf einer Zeitachse von 0 bis 24 Uhr">${rows}</div>
    <div class="axis" aria-hidden="true"><span>0</span><span>6</span><span>12</span><span>18</span><span>24 Uhr</span></div>
    ${body || '<p class="empty">Hier erscheint jeder Eintrag. Tippe unter „Zustand“ auf eine der Tasten, um den ersten zu machen.</p>'}
    ${all.length > shownDays ? '<button type="button" id="more" class="btn ghost" data-more style="width:100%;margin-top:16px">Ältere Tage zeigen</button>' : ''}
    <div class="card"><h3>Etwas vergessen?</h3><div class="chips">${NEEDS.map((k) => `<button type="button" id="add-${k}" class="btn ghost" data-add="${k}">${TYPES[k].name}</button>`).join('')}</div></div>`;
}

$('#log').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.filter) {
    if (!hidden.delete(b.dataset.filter)) hidden.add(b.dataset.filter);
    render();
  } else if (b.dataset.edit) openEntry(byId(b.dataset.edit));
  else if (b.dataset.add) openEdit(blank(b.dataset.add));
  else if ('more' in b.dataset) {
    shownDays += 14;
    render();
  }
});

// ---------- Einstellungen ----------

const stepOf = (k, v) => (k === 'bath' ? 1440 : v >= 240 ? 30 : 15);
const stepper = (id, value) => `<div class="step"><button type="button" class="btn" id="${id}-dn" data-step="${id}:-1" aria-label="Weniger">−</button><output>${dur(value)}</output><button type="button" class="btn" id="${id}-up" data-step="${id}:1" aria-label="Mehr">+</button></div>`;
const toggle = (id, on, label) => `<label class="switch"><input type="checkbox" id="${id}" data-learn="${id.slice(6)}" ${on ? 'checked' : ''}>${label}</label>`;

function sleepFields(s) {
  return `<div class="fields">
      <label>Nachts ab<input type="time" id="s-bed" data-time="bed" required value="${hhmm(s.bed)}"></label>
      <label>bis<input type="time" id="s-wake" data-time="wake" required value="${hhmm(s.wake)}"></label>
    </div>
    ${s.naps.map((n, i) => `<div class="nap">
      <label>Nickerchen ab<input type="time" id="s-n${i}a" data-nap="${i}:start" required value="${hhmm(n.start)}"></label>
      <label>bis<input type="time" id="s-n${i}b" data-nap="${i}:end" required value="${hhmm(n.start + n.len)}"></label>
      <button type="button" class="x btn ghost" style="padding:11px" id="s-n${i}x" data-napdel="${i}" aria-label="Nickerchen entfernen">${ICONS.close}</button>
    </div>`).join('')}
    ${s.naps.length < 8 ? '<button type="button" id="s-add" class="btn ghost" data-napadd>Festes Nickerchen hinzufügen</button>' : ''}`;
}

/** Wendet eine Bedienung in den Schlaf-Feldern an; liefert true, wenn sie zuständig war. */
function applySleepField(s, el) {
  const d = el.dataset;
  if (d.time) {
    const m = toMin(el.value);
    if (m !== null) s[d.time] = m;
  } else if (d.nap) {
    const [i, side] = d.nap.split(':');
    const m = toMin(el.value);
    const nap = s.naps[i];
    if (m === null || !nap) return true;
    if (side === 'start') nap.start = m;
    else nap.len = Math.min(300, Math.max(10, (m - nap.start + 1440) % 1440));
  } else if (d.napdel) s.naps.splice(Number(d.napdel), 1);
  else if ('napadd' in d) {
    const last = s.naps.at(-1);
    s.naps.push({ start: last ? Math.min(1200, last.start + last.len + 150) : 12 * 60 + 30, len: 60 });
  } else return false;
  return true;
}

const about = (m) => hhmm(Math.round(m / 5) * 5);
function sleepSummary(p) {
  const naps = p.naps.map((n) => `${about(n.start)}–${about(n.start + n.len)}${n.found ? ' (gelernt)' : ''}`).join(', ');
  return `<p>Nachts etwa ${about(p.bed)}–${about(p.wake)}.${naps ? ` Nickerchen ${naps}.` : ''}${p.explicit ? '' : ` Wach etwa ${dur(round5(p.window))} am Stück.`}</p>
    <p class="learned">${p.info.window.n + p.info.bed.n ? `Beobachtet: ${p.info.bed.n} Nächte, ${p.info.window.n} Wachphasen.` : 'Der Rhythmus wird aus deinen Schlaf-Einträgen gelernt.'}</p>`;
}

function settingsHtml(p) {
  const s = settings();
  const need = (k) => `<section class="card"><div class="row"><h3>${TYPES[k].name} alle</h3>${stepper(k, s.needs[k].every)}</div>
    ${toggle(`learn-${k}`, s.needs[k].learn, 'Rhythmus mitlernen')}${learnedHtml(p.needs[k])}</section>`;
  return `<h2>Einstellungen</h2>
    <section class="card"><label>Name<input id="s-name" maxlength="40" autocomplete="off" value="${esc(s.name)}"></label>
      <label>Geburtsdatum<input type="date" id="s-birth" max="${localInput(Date.now()).slice(0, 10)}" value="${s.birth}"></label>
      <p class="soft">Danach richten sich Zimmer, Wünsche, Beikost und Fieberhinweise.</p></section>
    <section class="card"><h3>Neurodermitis</h3><div class="chips filter" style="margin:0">${[['none', 'Nein'], ['mild', 'Leicht'], ['severe', 'Mittel oder schwer']].map(([k, l]) => `<button type="button" class="chip plain" id="s-e-${k}" data-eczema="${k}" aria-pressed="${s.eczema === k}">${l}</button>`).join('')}</div>
      <p class="soft">Wichtig für den Umgang mit Erdnuss in der Beikost.</p></section>
    <section class="card"><h3>Stimmung</h3>
      <label class="switch"><input type="checkbox" id="s-bubbles" data-flag="bubbles" ${s.bubbles ? 'checked' : ''}>Sprüche in der Sprechblase</label>
      <label class="switch"><input type="checkbox" id="s-sound" data-flag="sound" ${s.sound ? 'checked' : ''}>Fanfare bei Meilensteinen</label>
      <p class="soft">Nachts und wenn euer Baby schläft, bleibt es immer still.</p></section>
    <section class="card"><h3>Schlafen</h3>${sleepFields(s.sleep)}
      ${s.sleep.naps.length ? '' : `<div class="row"><span>Wach am Stück etwa</span>${stepper('window', s.sleep.window)}</div>`}
      ${toggle('learn-sleep', s.sleep.learn, 'Rhythmus mitlernen')}
      <div><h3>Damit wird gerechnet</h3>${sleepSummary(p.sleep)}</div></section>
    ${['diaper', 'food', 'play', 'bath'].map(need).join('')}
    <section class="card"><h3>Daten</h3><p class="soft">${STORED[data.kind]}</p>
      <button type="button" id="s-backup" class="btn ghost" data-backup>Sichern oder einspielen</button></section>`;
}

function edit(fn) {
  const next = structuredClone(settings());
  fn(next);
  store.saveSettings(next);
}
$('#settings').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.step) {
    const [k, dir] = b.dataset.step.split(':');
    edit((s) => {
      const box = k === 'window' ? s.sleep : s.needs[k];
      const key = k === 'window' ? 'window' : 'every';
      const step = stepOf(k, box[key] + (dir < 0 ? -1 : 0));
      const min = k === 'bath' ? 1440 : 30;
      box[key] = Math.max(min, Math.min(k === 'bath' ? 14 * 1440 : 720, box[key] + step * dir));
    });
  } else if ('backup' in b.dataset) openBackup();
  else if (b.dataset.eczema) edit((s) => { s.eczema = s.eczema === b.dataset.eczema ? '' : b.dataset.eczema; });
  else edit((s) => applySleepField(s.sleep, b));
});
$('#settings').addEventListener('change', (e) => {
  const el = e.target;
  // Erst wenn der Fokus im nächsten Feld angekommen ist, sonst ginge er beim Neuzeichnen verloren.
  setTimeout(() => edit((s) => {
    if (el.id === 's-name') s.name = el.value.trim();
    else if (el.id === 's-birth') {
      if (!el.value || ageOf(el.value, Date.now())) s.birth = el.value;
    } else if (el.dataset.flag) s[el.dataset.flag] = el.checked;
    else if (el.dataset.learn === 'sleep') s.sleep.learn = el.checked;
    else if (el.dataset.learn) s.needs[el.dataset.learn].learn = el.checked;
    else applySleepField(s.sleep, el);
  }));
});
$('#settings').addEventListener('focusout', () => setTimeout(render));

function openBackup() {
  openSheet('Sichern oder einspielen', `<div class="stack">
    <label>Deine Daten als Text<textarea id="b-out" readonly>${esc(JSON.stringify({ settings: data.settings, events: data.events }))}</textarea></label>
    <button type="button" class="btn" data-copy>Kopieren</button>
    <label>Gesicherte Daten einfügen<textarea id="b-in" placeholder="Hier einfügen"></textarea></label>
    <p class="err" role="alert" hidden></p>
    <button type="button" class="btn go" data-import>Einspielen</button></div>`);
  $('[data-copy]', sheet).onclick = async (e) => {
    const out = $('#b-out', sheet);
    try {
      await navigator.clipboard.writeText(out.value);
      e.target.textContent = 'Kopiert';
    } catch {
      out.focus();
      out.select();
      e.target.textContent = 'Markiert: jetzt von Hand kopieren';
    }
  };
  $('[data-import]', sheet).onclick = async (e) => {
    const err = $('.err', sheet);
    try {
      const raw = JSON.parse($('#b-in', sheet).value);
      const events = normalizeEvents(raw.events);
      if (!events.length && !raw.settings) throw new Error('leer');
      e.target.disabled = true;
      e.target.textContent = 'Wird eingespielt …';
      if (raw.settings) store.saveSettings(raw.settings);
      await store.putMany(events);
      closeSheet();
    } catch {
      err.textContent = 'Das sind keine gültigen Babytracker-Daten.';
      err.hidden = false;
    }
  };
}

function openWelcome() {
  const draft = normalizeSettings(DEFAULTS);
  let name = '';
  let birth = '';
  const draw = () => openSheet('Willkommen im Kinderzimmer', `<form class="stack">
      <label>Wie heißt euer Baby?<input id="w-name" maxlength="40" autocomplete="off" value="${esc(name)}"></label>
      <label>Wann geboren?<input id="w-birth" type="date" max="${localInput(Date.now()).slice(0, 10)}" value="${birth}"></label>
      <h3>Wann schläft es ungefähr?</h3>${sleepFields(draft.sleep)}
      <p class="soft">Grobe Zeiten reichen. Aus euren Einträgen lernt die App den echten Rhythmus dazu. Windeln sind auf alle 2 Stunden eingestellt, Essen auf 3 Stunden, Baden auf 3 Tage. Alles lässt sich später ändern.</p>
      <button class="btn go">Los geht’s</button></form>`, { lock: true });
  draw();
  sheet.onclick = (e) => {
    const b = e.target.closest('[data-napdel],[data-napadd]');
    if (!b) return;
    name = $('#w-name', sheet).value;
    birth = $('#w-birth', sheet).value;
    applySleepField(draft.sleep, b);
    draw();
    bind();
  };
  sheet.onchange = (e) => applySleepField(draft.sleep, e.target);
  const bind = () => {
    $('form', sheet).onsubmit = (e) => {
      e.preventDefault();
      sheet.onclick = sheet.onchange = null;
      const nameNow = $('#w-name', sheet).value.trim();
      const born = $('#w-birth', sheet).value;
      closeSheet();
      if (data.settings) return; // inzwischen auf einem anderen Gerät eingerichtet
      store.saveSettings({ ...draft, name: nameNow, birth: ageOf(born, Date.now()) ? born : '', createdAt: Date.now() });
    };
  };
  bind();
}

// ---------- Beikost, Gesundheit, Album ----------

const ctx = {
  store, data, settings, edit, sheet, openSheet, closeSheet, showToast, itemHtml: (ev, now) => itemHtml(ev).replace('<time>', `<time>${dayName(ev.t, now, true)} `),
  byId, openSleep, plan, setView, render: () => render(), celebrateNew: () => views.album.celebrateNew(),
};
const views = { feeding: feedingView(ctx), health: healthView(ctx), album: albumView(ctx) };
for (const [k, v] of Object.entries(views)) {
  const root = $('#' + k);
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !canUse()) return;
    if (!data.settings) return openWelcome();
    if (b.dataset.edit) openEntry(byId(b.dataset.edit));
    else v.click(b);
  });
  root.addEventListener('change', (e) => v.change?.(e.target));
  root.addEventListener('toggle', (e) => v.toggle?.(e.target), true); // "toggle" steigt nicht auf
}

// ---------- Als installierte App ----------

const native = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins : null;
let barIsLight = null;
/** Dunkle Statusleisten-Symbole auf hellem Himmel, sonst weiße. */
function tintStatusBar(light) {
  if (!native?.SystemBars || light === barIsLight) return;
  barIsLight = light;
  native.SystemBars.setStyle({ style: light ? 'LIGHT' : 'DARK', bar: 'StatusBar' })?.catch?.(() => {});
}
native?.SystemBars?.setStyle({ style: 'DARK', bar: 'NavigationBar' })?.catch?.(() => {});
// Zurück-Taste (Android): Blatt schließen, dann zum Zustand, dann App in den Hintergrund.
native?.App?.addListener('backButton', () => {
  if (sheet.open && !locked) closeSheet();
  else if (view !== 'home') setView('home');
  else native.App.minimizeApp();
});

// ---------- Navigation und Takt ----------

function setView(v) {
  view = v;
  hideToast(); // sonst verdeckt sie Tasten der nächsten Ansicht
  $('main').scrollTop = 0;
  render();
}
$('#gear').innerHTML = ICONS.gear;
$('#gear').addEventListener('click', () => setView(view === 'settings' ? 'home' : 'settings'));
$('#nav').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (b) setView(b.dataset.view);
});
$('#needs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.act) act(b.dataset.act);
  else if (b?.dataset.detail && canUse()) openDetail(b.dataset.detail);
});
document.addEventListener('visibilitychange', () => !document.hidden && render());
setInterval(render, 15_000);
const hudSize = new ResizeObserver(([e]) => document.documentElement.style.setProperty('--hud', `${e.target.offsetHeight}px`));
hudSize.observe($('.hud'));
booted = true;
render();

if ('serviceWorker' in navigator && !window.claude && !native) navigator.serviceWorker.register('sw.js').catch(() => {});
