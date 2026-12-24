// Ansicht "Album": Tageswunsch, Sterne und Meilensteine samt Feier.
import { ageOf, isNight } from './model.js';
import { ICONS } from './icons.js';
import { dateText, decimal, esc } from './format.js';
import { AUTO, MILESTONES, milestoneName, milestoneOf, newlyReached, reached } from './milestones.js';
import { stars, wishOfDay, WISHES } from './wishes.js';
import { extraIcon, openExtra } from './extras.js';
import { newId } from './store.js';

const COLORS = ['#ffd23f', '#ff7a59', '#54bfe8', '#7bd05a', '#ff9cc2', '#ffffff'];
const confetti = () => `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${COLORS[i % 6]};animation-delay:${(i % 9) * 0.09}s;--x:${((i * 53) % 120) - 60}px;--r:${(i * 97) % 720}deg"></i>`).join('')}</div>`;

let audio = null;
/** Kleine Fanfare. Braucht keine Datei. */
function fanfare() {
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    audio.resume?.();
    const out = audio.createGain();
    out.gain.value = 0.12;
    out.connect(audio.destination);
    [[523, 0, 0.13], [659, 0.13, 0.13], [784, 0.26, 0.13], [1047, 0.4, 0.5], [784, 0.4, 0.5]].forEach(([hz, at, len]) => {
      const o = audio.createOscillator();
      const g = audio.createGain();
      const t = audio.currentTime + 0.03 + at;
      o.type = 'triangle';
      o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(1, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(out);
      o.start(t);
      o.stop(t + len + 0.05);
    });
  } catch { /* Ohne Ton geht es auch. */ }
}

export function albumView(ctx) {
  const { data, settings, store, openSheet } = ctx;
  let skip = 0;
  const wish = (now) => wishOfDay(data.events, ageOf(settings().birth, now), now, skip);

  function html(now) {
    const have = reached(data.events);
    const badge = (m) => {
      const ev = have.get(m.id);
      const auto = 'at' in m;
      const sub = ev ? dateText(ev.t) : auto ? m.how : m.span ? `meist ${decimal(m.span[0])}–${decimal(m.span[1])} Monate` : 'Antippen, wenn es so weit ist';
      return `<button type="button" class="badge${ev ? ' won' : ''}" id="ms-${m.id}" ${ev ? `data-edit="${esc(ev.id)}"` : auto ? 'disabled' : `data-reach="${m.id}"`}><span class="medal">${ICONS[m.icon]}</span><b>${m.name}</b><small>${sub}</small></button>`;
    };
    const order = (list) => [...list].sort((a, b) => (have.get(b.id)?.t ?? 0) - (have.get(a.id)?.t ?? 0));
    const own = [...have.values()].filter((e) => e.v === 'own').reverse();
    const w = wish(now);
    const count = stars(data.events);
    return `<div class="row"><h2>Album</h2><span class="starcount" aria-label="${count} Sterne">${ICONS.star}<b>${count}</b></span></div>
      <section class="card wish">${w ? `<h3>Wunsch des Tages</h3><p class="quote">„${w.text}“</p><p>${w.how}</p><div class="fields"><button type="button" class="btn ghost" id="w-skip" data-skip>Anderer Wunsch</button><button type="button" class="btn go" id="w-done" data-fulfil="${w.id}">Erfüllt</button></div>` : '<h3>Wunsch des Tages erfüllt</h3><p>Morgen gibt es einen neuen.</p>'}</section>
      <div class="dayhead"><h3>Meilensteine</h3><small>${have.size} geschafft</small></div>
      <div class="badges">${own.map((ev) => `<button type="button" class="badge won" id="ms-${esc(ev.id)}" data-edit="${esc(ev.id)}"><span class="medal">${ICONS.star}</span><b>${esc(milestoneName(ev))}</b><small>${dateText(ev.t)}</small></button>`).join('')}${order(MILESTONES).map(badge).join('')}</div>
      <button type="button" class="btn ghost wide" id="ms-own" data-reach="own">Eigener Meilenstein</button>
      <div class="dayhead"><h3>Von selbst erkannt</h3></div><div class="badges">${order(AUTO).map(badge).join('')}</div>
      <p class="soft foot">Jedes Kind hat sein eigenes Tempo. Die Spannen stammen aus einer WHO-Studie mit gesunden Kindern; fast alle lernen es irgendwann in diesem Zeitraum.</p>`;
  }

  /** Feier; stumm, wenn das Baby schläft, es Nacht ist oder Töne aus sind. */
  function celebrate(list) {
    if (!list.length) return;
    const now = Date.now();
    const quiet = !settings().sound || ctx.openSleep() || isNight(now, ctx.plan(now).sleep);
    openSheet(list.length === 1 ? 'Neuer Meilenstein!' : `${list.length} neue Meilensteine!`, `${confetti()}<div class="stack party">
      ${list.map((ev) => `<div class="won"><span class="medal big">${extraIcon(ev)}</span><h3>${esc(milestoneName(ev))}</h3><p class="soft">${dateText(ev.t)}</p></div>`).join('')}
      <button type="button" class="btn go" data-close>Hurra!</button></div>`);
    if (!quiet) fanfare();
    navigator.vibrate?.([30, 40, 30, 40, 90]);
  }

  /** Nach eigenen Einträgen: erkannte Meilensteine speichern und feiern. */
  async function celebrateNew() {
    const fresh = newlyReached(data.events);
    if (!fresh.length) return;
    const saved = [];
    for (const ev of fresh) if (await store.put(ev)) saved.push(ev);
    celebrate(saved);
  }

  function reach(id) {
    const m = id === 'own' ? null : milestoneOf(id);
    const intro = m?.span ? `<p>Gesunde Kinder lernen das im Alter von ${decimal(m.span[0])} bis ${decimal(m.span[1])} Monaten.${m.hint ? ` ${m.hint}` : ''}</p>` : '';
    openExtra(ctx, { id: id === 'own' ? newId() : `m-${id}`, type: 'milestone', v: id, t: Date.now() }, {
      title: m?.name ?? 'Eigener Meilenstein', intro,
      after: async (ev, isNew, saving) => { if (await saving) celebrate([ev]); },
    });
  }

  function fulfil(id) {
    const w = WISHES.find((x) => x.id === id);
    const now = Date.now();
    const ev = { id: newId(), type: 'wish', v: id, t: now };
    // Ein Spiel-Wunsch füllt auch die Leiste "Spielen", außer dort steht gerade schon etwas.
    const last = data.events.findLast((e) => e.type === 'play');
    const play = w.play && !ctx.openSleep() && !(last && now - last.t < 15 * 60000) ? { id: newId(), type: 'play', t: now } : null;
    skip = 0;
    const saving = store.put(ev);
    if (play) store.put(play);
    ctx.showToast({
      text: `Ein Stern!${play ? ' Spielen ist mit eingetragen.' : ''}`, saving,
      undo: () => {
        store.remove(ev.id);
        if (play) store.remove(play.id);
      },
    });
    celebrateNew();
  }
  function openWish() {
    const w = wish(Date.now());
    if (!w) return ctx.setView('album');
    openSheet(w.text, `<div class="stack"><p>${w.how}</p><button type="button" class="btn go" data-ok>Erfüllt</button><button type="button" class="btn ghost" data-other>Anderer Wunsch</button></div>`);
    ctx.sheet.querySelector('[data-ok]').onclick = () => {
      ctx.closeSheet();
      fulfil(w.id);
    };
    ctx.sheet.querySelector('[data-other]').onclick = () => {
      skip++;
      ctx.render();
      openWish();
    };
  }

  function click(b) {
    const d = b.dataset;
    if (d.reach) reach(d.reach);
    else if (d.fulfil) fulfil(d.fulfil);
    else if ('skip' in d) {
      skip++;
      ctx.render();
    }
  }
  return { html, click, wish, openWish, celebrateNew };
}
