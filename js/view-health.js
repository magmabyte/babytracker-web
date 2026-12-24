// Ansicht "Gesundheit": Einordnung, Medikamente mit Abstand, Verlauf, Wachstum.
import { DAY, startOfDay } from './model.js';
import { ICONS } from './icons.js';
import { clock, dayName, decimal, dur, esc, when } from './format.js';
import { WARNINGS, healthState, medStatus } from './health.js';
import { openExtra } from './extras.js';
import { newId } from './store.js';

const HEALTH = ['temp', 'med', 'symptom', 'growth'];
function inTime(ts, now) {
  const days = Math.round((startOfDay(ts) - startOfDay(now)) / DAY);
  return days <= 0 ? clock(ts) : days === 1 ? `morgen ${clock(ts)}` : `${dayName(ts, now)}, ${clock(ts)}`;
}

export function healthView(ctx) {
  const { data, settings, store, sheet, openSheet, closeSheet, showToast, itemHtml, edit } = ctx;
  let warningsOpen = false;
  const status = (m, now) => medStatus(m, data.events, now);

  function medHtml(m, now) {
    const s = status(m, now);
    const line = !s.last ? 'Noch nicht gegeben'
      : `Zuletzt ${when(s.last.t, now)}${s.other ? ` (${esc(s.last.d?.name)}, gleicher Wirkstoff)` : ''}`;
    const next = s.wait
      ? `<b class="wait">${s.why === 'max' ? `Schon ${s.count}-mal in 24 Std. ` : ''}Wieder ab ${inTime(s.nextAt, now)}</b>`
      : s.last && s.ruled ? '<b class="free">Mindestabstand ist um</b>' : s.ruled ? '' : 'Ohne Abstand kann die App nicht warnen';
    return `<div class="med"><button type="button" class="medinfo" id="med-${esc(m.id)}" data-med="${esc(m.id)}"><b>${esc(m.name)}</b><small>${esc(m.dose)}</small><span>${line}</span><span>${next}</span></button>
      <button type="button" class="btn${s.wait ? ' ghost' : ' go'}" id="give-${esc(m.id)}" data-give="${esc(m.id)}">Gegeben</button></div>`;
  }

  function html(now) {
    const s = settings();
    const h = healthState(data.events, s.birth, now);
    const recent = data.events.filter((e) => HEALTH.includes(e.type)).slice(-12).reverse();
    const grown = data.events.filter((e) => e.type === 'growth');
    const lastOf = (key) => grown.filter((e) => e.d?.[key]).slice(-2);
    const growth = [['kg', 'Gewicht', 2], ['cm', 'Größe', 1]].map(([key, label, digits]) => {
      const [a, b] = lastOf(key).length === 2 ? lastOf(key) : [null, lastOf(key)[0]];
      if (!b) return '';
      const diff = a ? b.d[key] - a.d[key] : 0;
      return `<p>${label}: <b>${decimal(b.d[key], digits)} ${key}</b>${a ? ` <small>${diff < 0 ? '−' : '+'}${decimal(Math.abs(diff), digits)} ${key} seit ${dur((b.t - a.t) / 60000)}</small>` : ''}</p>`;
    }).join('');
    return `<h2>Gesundheit</h2>
      ${h.level === 'none' ? '' : `<section class="alert ${h.level === 'raised' || h.level === 'fever' ? 'warn' : 'bad'}"><h3>${h.title}</h3><p>${h.body}</p>${h.level === 'doctor' ? '<p>Ärztlicher Bereitschaftsdienst in Deutschland: <a href="tel:116117">116 117</a>. Im Notfall: <a href="tel:112">112</a>.</p>' : ''}${h.level === 'emergency' ? '<p><a class="btn call" href="tel:112">112 anrufen</a></p>' : ''}</section>`}
      <div class="tiles">
        <button type="button" class="btn ghost tile" id="h-temp" data-new="temp">${ICONS.temp}<span>Temperatur</span></button>
        <button type="button" class="btn ghost tile" id="h-symptom" data-new="symptom">${ICONS.symptom}<span>Symptom</span></button>
        <button type="button" class="btn ghost tile" id="h-growth" data-new="growth">${ICONS.growth}<span>Wachstum</span></button>
      </div>
      <section class="card"><h3>Medikamente</h3>
        ${s.meds.map((m) => medHtml(m, now)).join('') || '<p class="soft">Leg ein Mittel einmal an, dann reicht für jede Gabe ein Tipp. Die App zeigt, ab wann die nächste passt.</p>'}
        <button type="button" class="btn ghost" id="h-addmed" data-med="">Medikament anlegen</button>
        ${s.meds.length && data.kind !== 'shared' ? '<p class="soft">Achtung: Gaben, die auf einem anderen Handy eingetragen wurden, siehst du hier nicht.</p>' : ''}
      </section>
      ${growth ? `<section class="card"><h3>Wachstum</h3>${growth}</section>` : ''}
      <details class="card" data-details="warn" ${warningsOpen ? 'open' : ''}><summary>Warnzeichen: Wann zum Arzt?</summary><ul>${WARNINGS.map((w) => `<li>${w}</li>`).join('')}</ul><p class="soft">Aus der Elternleitlinie Fieber der Kinder- und Jugendmedizin, 2025.</p></details>
      <div class="dayhead"><h3>Letzte Einträge</h3></div>${recent.map((e) => itemHtml(e, now)).join('') || '<p class="soft">Noch nichts eingetragen.</p>'}
      <p class="soft foot">Diese App dokumentiert nur. Sie ersetzt keinen ärztlichen Rat und berechnet keine Dosis.</p>`;
  }

  function record(m) {
    const now = Date.now();
    const s = status(m, now);
    const ev = { id: newId(), type: 'med', t: now, v: m.id, d: { name: m.name, agent: m.agent, dose: m.dose } };
    const save = () => showToast({ id: ev.id, field: 't', base: now, text: `${m.name} gegeben`, saving: store.put(ev), undo: () => store.remove(ev.id) });
    if (s.last && now - s.last.t < 2 * 60000 && !s.other) return showToast({ id: s.last.id, field: 't', base: s.last.t, text: `${m.name}, schon eingetragen`, undo: () => store.remove(s.last.id) });
    if (!s.wait) return save();
    openSheet('Zu früh', `<div class="stack"><p class="alert bad">${s.last ? `Zuletzt gegeben: ${when(s.last.t, now)}${s.other ? ` (${esc(s.last.d?.name)}, gleicher Wirkstoff)` : ''}.` : ''} ${s.why === 'max' ? `Das waren schon ${s.count} Gaben in 24 Stunden.` : `Euer Mindestabstand ist ${dur(m.gap)}.`} <b>Wieder ab ${inTime(s.nextAt, now)}.</b></p>
      <button type="button" class="btn go" data-close>Nicht geben</button>
      <button type="button" class="btn ghost" data-anyway>Wurde schon gegeben, eintragen</button>
      <p class="soft">Wurde versehentlich zu viel gegeben, ruf in der Praxis oder beim Giftnotruf an.</p></div>`);
    sheet.querySelector('[data-anyway]').onclick = () => {
      closeSheet();
      save();
    };
  }

  function openMed(id) {
    const old = settings().meds.find((m) => m.id === id);
    const m = old ?? { id: newId(), name: '', agent: '', dose: '', gap: 0, max: 0 };
    openSheet(old ? m.name : 'Medikament anlegen', `<form class="stack" novalidate>
      <label>Name<input id="m-name" maxlength="60" autocomplete="off" value="${esc(m.name)}"></label>
      <label>Wirkstoff (steht auf der Packung)<input id="m-agent" maxlength="60" autocomplete="off" value="${esc(m.agent)}"></label>
      <label>Menge pro Gabe, wie ärztlich besprochen<input id="m-dose" maxlength="60" autocomplete="off" value="${esc(m.dose)}"></label>
      <div class="fields"><label>Mindestabstand in Stunden<input id="m-gap" inputmode="decimal" autocomplete="off" value="${m.gap ? String(m.gap / 60).replace('.', ',') : ''}"></label>
      <label>Höchstens in 24 Stunden<input id="m-max" inputmode="numeric" autocomplete="off" value="${m.max || ''}"></label></div>
      <p class="soft">Beides steht im Beipackzettel, oder frag in der Praxis. Mittel mit demselben Wirkstoff zählt die App zusammen, zum Beispiel Saft und Zäpfchen.</p>
      <p class="err" role="alert" hidden></p>
      <button class="btn go">Speichern</button>
      ${old ? '<button type="button" class="btn danger" data-del>Medikament entfernen</button>' : ''}</form>`);
    const form = sheet.querySelector('form');
    const val = (sel) => form.querySelector(sel).value.trim();
    form.onsubmit = (e) => {
      e.preventDefault();
      const fail = (msg) => Object.assign(form.querySelector('.err'), { textContent: msg, hidden: false });
      const gap = val('#m-gap') ? Number(val('#m-gap').replace(',', '.')) : 0;
      const max = val('#m-max') ? Number(val('#m-max')) : 0;
      if (!val('#m-name')) return fail('Bitte einen Namen eintragen.');
      if (!(gap >= 0 && gap <= 168)) return fail('Den Abstand bitte in Stunden angeben, zum Beispiel 6.');
      if (!(Number.isInteger(max) && max >= 0 && max <= 24)) return fail('Die Höchstzahl bitte als ganze Zahl angeben, zum Beispiel 3.');
      const next = { id: m.id, name: val('#m-name'), agent: val('#m-agent'), dose: val('#m-dose'), gap: Math.round(gap * 60), max };
      edit((s) => {
        const i = s.meds.findIndex((x) => x.id === m.id);
        if (i < 0) s.meds.push(next);
        else s.meds[i] = next;
      });
      closeSheet();
    };
    form.querySelector('[data-del]')?.addEventListener('click', () => {
      edit((s) => { s.meds = s.meds.filter((x) => x.id !== m.id); });
      closeSheet();
    });
  }

  function click(b) {
    const d = b.dataset;
    if (d.new) openExtra(ctx, { id: newId(), type: d.new, t: Date.now() });
    else if (d.give) record(settings().meds.find((m) => m.id === d.give));
    else if ('med' in d) openMed(d.med);
  }
  return { html, click, toggle: (el) => { warningsOpen = el.open; }, state: (now) => healthState(data.events, settings().birth, now) };
}
