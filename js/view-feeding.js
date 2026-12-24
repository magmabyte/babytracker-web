// Ansicht "Beikost": Start, Schritte, Ideen für heute und das Album der probierten Lebensmittel.
import { DAY, ageOf } from './model.js';
import { ICONS } from './icons.js';
import { dateText, dayName, esc, when } from './format.js';
import { ALLERGENS, FOODS, GROUPS, NEVER, READY, SOURCES, STEPS, allergenState, blockedBy, foodOf, ideas, phaseOf, tasted } from './feeding.js';
import { openExtra } from './extras.js';
import { newId } from './store.js';

const isoDay = (ts) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const TIMING = `<p>Die Empfehlungen widersprechen sich gerade: Allergie-Leitlinie und Kinderärzte nennen je nach Reife den Beginn des 5. bis Beginn des 7. Monats. Die neue Still-Leitlinie vom Februar 2026 rät, sechs Monate voll zu stillen, also ab dem 7. Monat. Besprecht den Start in der Kinderarztpraxis, bei Frühgeborenen auf jeden Fall.</p>`;

export function feedingView(ctx) {
  const { data, settings, sheet, openSheet, edit } = ctx;
  const open = new Set();
  const details = (id, title, body) => `<details class="card" data-details="${id}" ${open.has(id) ? 'open' : ''}><summary>${title}</summary>${body}</details>`;

  function startHtml(s, now) {
    const p = phaseOf(s, now);
    if (p.phase === 'unknown') {
      return `<section class="card"><h3>Wann geht es los?</h3><p>Mit dem Geburtsdatum zeigt die App, ab wann Beikost infrage kommt.</p><button type="button" class="btn go" id="b-birth" data-goto="settings">Geburtsdatum eintragen</button>${TIMING}</section>`;
    }
    const intro = {
      early: `<p><b>Frühestens ab ${dateText(p.earliest)}</b>, dann ist euer Baby 17 Wochen alt. Bis dahin reicht Milch völlig.</p>`,
      window: `<p><b>Jetzt möglich, wenn euer Baby reif dafür ist.</b> Spätestens ab ${dateText(p.latest)} (26 Wochen) braucht es zusätzlich zur Milch auch Eisen aus Beikost.</p>`,
      time: '<p><b>Jetzt ist Zeit für Beikost.</b> Ab dem 7. Monat reicht Milch allein nicht mehr sicher für Eisen und andere Nährstoffe. Zeigt euer Baby noch kein Interesse, fragt in der Praxis nach.</p>',
    }[p.phase];
    const all = Object.keys(READY).every((k) => s.feeding.ready.includes(k));
    return `<section class="card"><h3>Wann geht es los?</h3>${intro}${p.phase === 'early' ? '' : `
      <h3>Reifezeichen</h3>${Object.entries(READY).map(([k, l]) => `<label class="switch"><input type="checkbox" id="b-r-${k}" data-ready="${k}" ${s.feeding.ready.includes(k) ? 'checked' : ''}>${l}</label>`).join('')}
      <button type="button" class="btn ${all ? 'go' : 'ghost'}" id="b-start" data-start>Wir haben angefangen</button>`}${TIMING}</section>`;
  }

  function html(now) {
    const s = settings();
    const going = !!s.feeding.started;
    const got = tasted(data.events);
    const own = [...got].filter(([k]) => k.startsWith('own:'));
    const step = STEPS[Math.min(s.feeding.step, STEPS.length - 1)];
    const chip = (id, name) => {
      const t = got.get(id);
      return `<button type="button" class="food${t ? ' got' : ''}${t?.bad ? ' bad' : ''}" id="fd-${esc(id)}" data-food="${esc(id)}"${t ? ` aria-label="${esc(name)}, ${t.bad ? 'Beschwerden' : 'probiert'}"` : ''}>${t ? ICONS[t.bad ? 'close' : 'check'] : ''}${esc(name)}</button>`;
    };
    const known = FOODS.filter((x) => got.has(x.id)).length;
    return `<h2>Beikost</h2>
      ${going ? '' : startHtml(s, now)}
      ${going && !s.eczema ? `<section class="card"><h3>Hat euer Baby Neurodermitis?</h3><p>Davon hängt ab, wie ihr mit Erdnuss umgeht.</p><div class="chips"><button type="button" class="btn ghost" id="b-e0" data-eczema="none">Nein</button><button type="button" class="btn ghost" id="b-e1" data-eczema="mild">Leicht</button><button type="button" class="btn ghost" id="b-e2" data-eczema="severe">Mittel oder schwer</button></div></section>` : ''}
      ${going ? `<section class="card"><h3>Ideen für heute</h3>${ideas(s, data.events, now).map(({ food, why }) => `<button type="button" class="item idea" id="id-${food.id}" data-food="${food.id}" style="--k:#ffd76b"><span class="ico">${ICONS.spoon}</span><span>${food.name} <small>${why}</small></span><span class="more">Ansehen</span></button>`).join('')}</section>
      <section class="card"><div class="row"><h3>Schritt ${Math.min(s.feeding.step, STEPS.length - 1) + 1} von ${STEPS.length}: ${step.name}</h3></div><p>${step.body}</p>
        <div class="fields"><button type="button" class="btn ghost" id="b-prev" data-step="-1" ${s.feeding.step ? '' : 'disabled'}>Zurück</button><button type="button" class="btn" id="b-next" data-step="1" ${s.feeding.step < STEPS.length - 1 ? '' : 'disabled'}>Klappt gut, weiter</button></div>
        <p class="soft">Geht in eurem Tempo. Die Reihenfolge der Breie ist nicht entscheidend, Eisen und Vielfalt sind es.</p></section>` : ''}
      <section class="card"><div class="row"><h3>Schon probiert</h3><b>${known} von ${FOODS.length}</b></div>
        <span class="bar" style="--c:#ffd23f"><i style="width:${((known / FOODS.length) * 100).toFixed(1)}%"></i></span>
        ${Object.entries(GROUPS).map(([g, name]) => `<div><p class="soft">${name}</p><div class="foods">${FOODS.filter((x) => x.group === g).map((x) => chip(x.id, x.name)).join('')}</div></div>`).join('')}
        ${own.length ? `<div><p class="soft">Eigene</p><div class="foods">${own.map(([k, t]) => chip(k, t.name)).join('')}</div></div>` : ''}
        <button type="button" class="btn ghost" id="b-own" data-food="own">Anderes Lebensmittel</button></section>
      <section class="card"><h3>Allergene nicht meiden</h3><p>Früh und regelmäßig geben kann Allergien vorbeugen. Eins nach dem anderen und erst kleine Mengen.</p>
        ${allergenState(data.events).map((a) => `<div class="row line"><b>${ALLERGENS[a.id]}</b><span class="${a.bad ? 'err' : 'soft'}">${a.bad ? 'Beschwerden: ärztlich klären' : a.count ? `zuletzt ${dayName(a.last, now)}${['egg', 'fish'].includes(a.id) && now - a.last > 10 * DAY ? ', mal wieder geben' : ''}` : 'noch nicht probiert'}</span></div>`).join('')}</section>
      ${details('never', 'Tabu im ersten Jahr', `<ul>${NEVER.map(([a, b]) => `<li><b>${a}</b>: ${b}</li>`).join('')}</ul>`)}
      ${details('src', 'Worauf das beruht', `${going ? TIMING : ''}<ul>${SOURCES.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul><p class="soft">Stand Dezember 2026. Für gesunde, reif geborene Babys. Ersetzt keine ärztliche Beratung.</p>`)}`;
  }

  function openFood(id) {
    const now = Date.now();
    if (id === 'own') return taste('own');
    if (id.startsWith('own:')) return taste('own', tasted(data.events).get(id)?.name);
    const food = foodOf(id);
    const s = settings();
    const t = tasted(data.events).get(id);
    const block = blockedBy(food, s, data.events, now);
    const age = ageOf(s.birth, now);
    const early = age && age.weeks < 17;
    const tags = [food.iron && 'Gute Eisenquelle', food.c && 'Vitamin C, hilft beim Eisen', food.allergen && `Allergen: ${ALLERGENS[food.allergen]}`].filter(Boolean);
    openSheet(food.name, `<div class="stack">
      ${tags.length ? `<div class="tags">${tags.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
      ${block || early ? `<p class="alert warn">${block || 'Vor der 17. Woche noch keine Beikost geben.'}</p>` : ''}
      <p>${food.prep}</p>
      ${food.allergen === 'peanut' ? `<p>Sinnvoll, wenn ihr selbst regelmäßig Erdnuss esst. Dann auch regelmäßig weitergeben, etwa dreimal pro Woche.${s.eczema ? '' : ' Bei mittlerer oder schwerer Neurodermitis vorher ärztlich testen lassen.'}</p>` : ''}
      ${food.allergen === 'egg' ? '<p>Wenn euer Baby es verträgt, regelmäßig weitergeben. So beugt ihr einer Ei-Allergie vor.</p>' : ''}
      ${t ? `<p class="soft">${t.count}-mal probiert, zuletzt ${when(t.last.t, now)}.</p>` : ''}
      <button type="button" class="btn ${block || early ? 'ghost' : 'go'}" data-taste>Probiert</button>
      ${t ? `<button type="button" class="btn ghost" data-last>Letzten Eintrag ändern</button>` : ''}</div>`);
    sheet.querySelector('[data-taste]').onclick = () => taste(id);
    const last = sheet.querySelector('[data-last]');
    if (last) last.onclick = () => openExtra(ctx, t.last);
  }
  function taste(id, name) {
    openExtra(ctx, { id: newId(), type: 'taste', v: id, t: Date.now(), ...(name && { d: { name } }) }, {
      title: id === 'own' ? 'Lebensmittel probiert' : `${foodOf(id).name} probiert`,
      after: (ev, isNew, saving) => {
        if (!settings().feeding.started && !(ageOf(settings().birth, ev.t)?.weeks < 17)) edit((s) => { s.feeding.started = isoDay(ev.t); });
        ctx.showToast({ text: 'Ins Album eingetragen', saving, undo: () => ctx.store.remove(ev.id) });
        if (ev.d?.react !== 'bad') ctx.celebrateNew();
      },
    });
  }

  function click(b) {
    const d = b.dataset;
    if (d.goto) ctx.setView(d.goto);
    else if (d.food) openFood(d.food);
    else if (d.eczema) edit((s) => { s.eczema = d.eczema; });
    else if ('start' in d) edit((s) => { s.feeding.started = isoDay(Date.now()); });
    else if (d.step) edit((s) => { s.feeding.step = Math.max(0, Math.min(STEPS.length - 1, s.feeding.step + Number(d.step))); });
  }
  const change = (el) => el.dataset.ready && edit((s) => {
    s.feeding.ready = s.feeding.ready.filter((x) => x !== el.dataset.ready);
    if (el.checked) s.feeding.ready.push(el.dataset.ready);
  });
  return { html, click, change, toggle: (el) => (el.open ? open.add(el.dataset.details) : open.delete(el.dataset.details)) };
}
