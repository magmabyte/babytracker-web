// Zusatz-Einträge: Anzeige im Verlauf und ein gemeinsames Formular zum Anlegen und Bearbeiten.
import { MIN } from './model.js';
import { ICONS } from './icons.js';
import { decimal, esc, localInput } from './format.js';
import { PLACES, SYMPTOMS } from './health.js';
import { REACTIONS, foodOf } from './feeding.js';
import { milestoneName, milestoneOf } from './milestones.js';
import { WISHES } from './wishes.js';

const foodName = (ev) => (ev.v === 'own' ? ev.d?.name : foodOf(ev.v)?.name) || 'Lebensmittel';
const list = (...parts) => parts.filter(Boolean).join(', ');
export const EXTRA = {
  temp: { name: 'Temperatur', color: '#ff9c86', title: (ev) => `${decimal(ev.n ?? 0)} °C`, sub: (ev) => PLACES[ev.v] },
  med: { name: 'Medikament', color: '#c7b3ff', title: (ev) => ev.d?.name || 'Medikament', sub: (ev) => ev.d?.dose },
  symptom: { name: 'Symptom', color: '#ffc27a', title: (ev) => SYMPTOMS[ev.v]?.name ?? 'Symptom', sub: (ev) => ev.d?.note },
  growth: { name: 'Wachstum', color: '#9ee6a0', title: (ev) => list(ev.d?.kg && `${decimal(ev.d.kg, 2)} kg`, ev.d?.cm && `${decimal(ev.d.cm)} cm`), sub: () => 'Gewicht und Größe' },
  taste: { name: 'Probiert', color: '#ffd76b', title: foodName, sub: (ev) => list(REACTIONS[ev.d?.react], ev.d?.note) },
  milestone: { name: 'Meilenstein', color: '#ffd23f', title: milestoneName, sub: (ev) => ev.d?.note },
  wish: { name: 'Wunsch erfüllt', color: '#ffd23f', title: (ev) => WISHES.find((w) => w.id === ev.v)?.text ?? 'Wunsch', sub: () => 'Wunsch erfüllt' },
};
const ICON = { taste: 'spoon', milestone: 'album', wish: 'star' };
export const extraIcon = (ev) => ICONS[ev.type === 'milestone' ? milestoneOf(ev.v)?.icon ?? 'star' : ICON[ev.type] ?? ev.type];

const chips = (field, options, on) => `<div class="chips filter" data-choice="${field}" style="margin:0">${Object.entries(options).map(([k, l]) => `<button type="button" class="chip plain" data-pick="${k}" aria-pressed="${k === on}">${l}</button>`).join('')}</div>`;
const number = (id, label, value, hint) => `<label>${label}<input id="${id}" inputmode="decimal" autocomplete="off" placeholder="${hint}" value="${value ?? ''}"></label>`;
const note = (ev, label = 'Notiz') => `<label>${label}<input id="x-note" maxlength="200" autocomplete="off" value="${esc(ev.d?.note ?? '')}"></label>`;
const toNumber = (s) => (s.trim() ? Number(s.trim().replace(',', '.')) : null);
const show = (n) => (n == null ? '' : String(n).replace('.', ','));

/** Je Art: Felder und Auswertung. read liefert die Angaben oder wirft eine Meldung. */
const FORMS = {
  temp: {
    html: (ev) => `${number('x-n', 'Temperatur in °C', show(ev.n), 'z. B. 37,4')}${chips('v', PLACES, ev.v ?? 'rectal')}<p class="soft">Bei Babys ist die Messung im Po am genauesten.</p>`,
    read: (q, pick) => {
      const n = toNumber(q('#x-n').value);
      if (!(n >= 30 && n <= 44)) throw new Error('Bitte eine Temperatur zwischen 30 und 44 °C eingeben.');
      return { n: Math.round(n * 10) / 10, v: pick.v };
    },
  },
  med: {
    html: (ev) => `<label>Menge<input id="x-dose" maxlength="60" autocomplete="off" value="${esc(ev.d?.dose ?? '')}"></label>${note(ev)}`,
    read: (q, _, ev) => ({ v: ev.v, d: { ...ev.d, dose: q('#x-dose').value.trim(), note: q('#x-note').value.trim() } }),
  },
  symptom: {
    html: (ev) => `${chips('v', Object.fromEntries(Object.entries(SYMPTOMS).map(([k, s]) => [k, s.name])), ev.v)}${note(ev)}`,
    read: (q, pick) => {
      if (!pick.v) throw new Error('Bitte ein Symptom auswählen.');
      return { v: pick.v, d: { note: q('#x-note').value.trim() } };
    },
  },
  growth: {
    html: (ev) => `<div class="fields">${number('x-kg', 'Gewicht in kg', show(ev.d?.kg), 'z. B. 6,25')}${number('x-cm', 'Größe in cm', show(ev.d?.cm), 'z. B. 63,5')}</div>`,
    read: (q) => {
      const kg = toNumber(q('#x-kg').value);
      const cm = toNumber(q('#x-cm').value);
      if (kg === null && cm === null) throw new Error('Bitte Gewicht oder Größe eingeben.');
      if (kg !== null && !(kg >= 0.4 && kg <= 40)) throw new Error('Das Gewicht bitte in Kilogramm, zum Beispiel 6,25.');
      if (cm !== null && !(cm >= 25 && cm <= 130)) throw new Error('Die Größe bitte in Zentimetern, zum Beispiel 63,5.');
      return { d: { ...(kg !== null && { kg }), ...(cm !== null && { cm }) } };
    },
  },
  taste: {
    html: (ev) => `${ev.v === 'own' ? `<label>Was gab es?<input id="x-name" maxlength="60" autocomplete="off" value="${esc(ev.d?.name ?? '')}"></label>` : ''}
      <h3>Wie war’s?</h3>${chips('react', REACTIONS, ev.d?.react)}
      <p class="alert bad" data-if="react:bad">Bei Atemnot, Schwellungen im Gesicht oder wenn dein Baby schlaff wird: sofort 112. Bei Quaddeln, Erbrechen oder Ausschlag das Lebensmittel weglassen und ärztlich abklären.</p>${note(ev)}`,
    read: (q, pick, ev) => {
      const name = q('#x-name')?.value.trim();
      if (ev.v === 'own' && !name) throw new Error('Bitte das Lebensmittel eintragen.');
      return { v: ev.v, d: { ...(name && { name }), react: pick.react, note: q('#x-note').value.trim() } };
    },
  },
  milestone: {
    html: (ev) => `${ev.v === 'own' ? `<label>Was ist passiert?<input id="x-title" maxlength="60" autocomplete="off" value="${esc(ev.d?.title ?? '')}"></label>` : ''}${note(ev, 'Notiz fürs Album')}`,
    read: (q, _, ev) => {
      const title = q('#x-title')?.value.trim();
      if (ev.v === 'own' && !title) throw new Error('Bitte einen Namen für den Meilenstein eintragen.');
      return { v: ev.v, d: { ...(title && { title }), note: q('#x-note').value.trim() } };
    },
  },
  wish: { html: () => '', read: (_, __, ev) => ({ v: ev.v }) },
};

/**
 * Formular für einen Zusatz-Eintrag. ctx: { store, sheet, byId, openSheet, closeSheet, showToast }
 * after(eintrag, neu) läuft nach dem Speichern.
 */
export function openExtra(ctx, ev, { title, intro = '', after } = {}) {
  const { store, sheet, byId, openSheet, closeSheet, showToast } = ctx;
  const isNew = !byId(ev.id);
  const kind = FORMS[ev.type];
  const pick = { v: ev.v ?? (ev.type === 'temp' ? 'rectal' : undefined), react: ev.d?.react };
  openSheet(title ?? (isNew ? `${EXTRA[ev.type].name} eintragen` : EXTRA[ev.type].title(ev)), `<form class="stack" novalidate>${intro}${kind.html(ev)}
    <label>Wann<input id="x-t" type="datetime-local" required value="${localInput(ev.t)}"></label>
    <p class="err" role="alert" hidden></p>
    <button class="btn go">Speichern</button>
    ${isNew ? '' : '<button type="button" class="btn danger" data-del>Eintrag löschen</button>'}</form>`);
  const form = sheet.querySelector('form');
  const q = (sel) => form.querySelector(sel);
  const conditions = () => {
    for (const el of form.querySelectorAll('[data-if]')) {
      const [field, value] = el.dataset.if.split(':');
      el.hidden = pick[field] !== value;
    }
  };
  conditions();
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (b) {
      const box = b.closest('[data-choice]');
      pick[box.dataset.choice] = b.dataset.pick;
      for (const c of box.children) c.setAttribute('aria-pressed', c === b);
      conditions();
    }
    if (e.target.closest('[data-del]')) {
      store.remove(ev.id);
      closeSheet();
      showToast({ text: 'Eintrag gelöscht', undo: () => store.put(ev) });
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    try {
      const raw = q('#x-t').value;
      const t = raw === localInput(ev.t) ? ev.t : new Date(raw).getTime();
      if (!t) throw new Error('Bitte eine Zeit angeben.');
      if (t > Date.now() + MIN) throw new Error('Die Zeit liegt in der Zukunft.');
      const next = { id: ev.id, type: ev.type, t, ...kind.read(q, pick, ev) };
      const saving = store.put(next);
      closeSheet();
      if (after) after(next, isNew, saving);
      else showToast({ text: `${EXTRA[ev.type].name} ${isNew ? 'eingetragen' : 'geändert'}`, saving, undo: () => (isNew ? store.remove(ev.id) : store.put(ev)) });
    } catch (err) {
      q('.err').textContent = err.message;
      q('.err').hidden = false;
    }
  });
}
