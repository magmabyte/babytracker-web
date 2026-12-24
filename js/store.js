// Speicherung. Drei Varianten mit derselben Schnittstelle:
//  - App: der Speicher des Betriebssystems (Capacitor Preferences), den kein Browser aufräumt
//  - lokal (localStorage): Standard im Browser
//  - geteilt: Datenbank von claude.ai, wenn die App dort als Artifact läuft (alle Geräte live)
import { EXTRAS, normalizeEvents, normalizeSettings } from './model.js';

const KEY = 'babytracker.v1';
const LIMIT = 1000; // Einträge, die geladen werden (rund 7 Wochen)

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/**
 * state.status: 'loading' | 'ready' | 'offline' | 'error'
 * state.settings ist null, solange noch nichts eingerichtet wurde.
 */
// put und remove liefern (ein Promise auf) true, sobald wirklich gespeichert ist, sonst false.
export function createStore(onChange) {
  const state = { events: [], settings: null, status: 'loading', kind: 'browser', message: '' };
  const changed = (patch) => {
    Object.assign(state, patch);
    onChange(state);
  };
  let backend = null;

  async function init() {
    if (window.Capacitor?.isNativePlatform?.()) {
      backend = await nativeBackend(window.Capacitor.Plugins.Preferences, state, changed);
      return;
    }
    if (typeof window.claude?.use === 'function') {
      const slow = setTimeout(() => changed({ status: 'offline', message: 'Die Daten sind gerade nicht erreichbar …' }), 12_000);
      const db = await window.claude.use('db').catch(() => null);
      if (db) {
        backend = sharedBackend(db, state, changed, slow);
        return;
      }
      clearTimeout(slow);
    }
    backend = localBackend(state, changed);
  }
  init();

  return {
    state,
    put: (event) => backend?.put(event),
    putMany: (events) => backend?.putMany(events),
    remove: (id) => backend?.remove(id),
    saveSettings: (settings) => backend?.saveSettings(settings),
  };
}

const upsert = (events, list) => {
  const ids = new Set(list.map((e) => e.id));
  return normalizeEvents([...events.filter((e) => !ids.has(e.id)), ...list]);
};

/** Installierte App: Android SharedPreferences, iOS UserDefaults. */
export async function nativeBackend(prefs, state, changed) {
  let saved;
  try {
    const { value } = await prefs.get({ key: KEY });
    saved = value ? JSON.parse(value) : {};
  } catch {
    // Nichts zulassen, was die vorhandenen Daten überschreiben könnte.
    changed({ kind: 'app', status: 'error', message: 'Die gespeicherten Daten sind nicht lesbar. Bitte die App neu starten.' });
    return null;
  }

  let queue = Promise.resolve();
  const write = (patch) => {
    changed(patch);
    queue = queue.then(async () => {
      const value = JSON.stringify({ settings: state.settings, events: state.events });
      try {
        await prefs.set({ key: KEY, value });
        if (state.message) changed({ message: '' });
        return true;
      } catch {
        changed({ message: 'Nicht gespeichert. Ist der Speicher des Geräts voll?' });
        return false;
      }
    });
    return queue;
  };

  changed({
    kind: 'app',
    events: normalizeEvents(saved.events),
    settings: saved.settings ? normalizeSettings(saved.settings) : null,
    status: 'ready',
    message: '',
  });
  return {
    put: (ev) => write({ events: upsert(state.events, [ev]) }),
    putMany: (list) => write({ events: upsert(state.events, list) }),
    remove: (id) => write({ events: state.events.filter((e) => e.id !== id) }),
    saveSettings: (settings) => write({ settings: normalizeSettings(settings) }),
  };
}

function localBackend(state, changed) {
  const read = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      return { events: normalizeEvents(raw?.events), settings: raw?.settings ? normalizeSettings(raw.settings) : null };
    } catch {
      return { events: [], settings: null };
    }
  };
  const write = (patch) => {
    // Vor dem Schreiben neu lesen, damit ein zweiter Tab nichts verliert.
    const cur = read();
    const next = { ...cur, ...patch(cur) };
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      changed({ ...next, status: 'ready', message: '' });
      return true;
    } catch {
      changed({ status: 'error', message: 'Speichern nicht möglich: Der Browser erlaubt keinen Speicher.' });
      return false;
    }
  };
  const putMany = (list) => write((cur) => ({ events: upsert(cur.events, list) }));
  addEventListener('storage', (e) => e.key === KEY && changed(read()));
  changed({ ...read(), status: 'ready', message: '' });
  navigator.storage?.persist?.().catch(() => {});
  return {
    put: (ev) => putMany([ev]),
    putMany,
    remove: (id) => write((cur) => ({ events: cur.events.filter((e) => e.id !== id) })),
    saveSettings: (settings) => write(() => ({ settings: normalizeSettings(settings) })),
  };
}

function sharedBackend(db, state, changed, slowTimer) {
  // Zusatz-Einträge liegen getrennt, damit Meilensteine nicht aus dem LIMIT der vielen Windeln fallen.
  const events = db.collection('events');
  const extras = db.collection('extras');
  const homeOf = (event) => (EXTRAS.includes(event?.type) ? extras : events);
  const config = db.doc('config/main');
  const got = { events: false, extras: false, settings: false };
  const queues = new Map(); // pro Dokument immer nur ein Schreibvorgang gleichzeitig

  const failed = (e) => {
    clearTimeout(slowTimer);
    changed({
      status: 'error',
      message: e?.code === 'quota_exceeded' ? 'Der Speicher ist voll.' : 'Keine Verbindung zu den Daten. Bitte die Seite neu öffnen.',
    });
  };
  const arrived = (kind, snap) => {
    if (!snap.metadata.fromCache) got[kind] = true;
    if (got.events && got.extras && got.settings) {
      clearTimeout(slowTimer);
      return { status: 'ready', message: '' };
    }
    return {};
  };
  const run = (key, job) => {
    const next = (queues.get(key) ?? Promise.resolve()).then(async () => {
      try {
        await job();
      } catch (e) {
        if (e?.code === 'unavailable') {
          await new Promise((r) => setTimeout(r, 600 + Math.random() * 900));
          await job();
        } else throw e;
      }
      if (state.message) changed({ message: '' });
      return true;
    }).catch((e) => {
      changed({
        message: e?.code === 'invalid_argument'
          ? 'Nicht gespeichert: Du darfst hier nur ansehen.'
          : 'Nicht gespeichert. Bitte noch einmal versuchen.',
      });
      return false;
    });
    queues.set(key, next);
    return next;
  };

  // Eigene Änderungen gelten sofort, bis die Datenbank sie bestätigt (null = gelöscht).
  let confirmed = [];
  const parts = { events: [], extras: [] };
  const pending = new Map();
  const merged = () => normalizeEvents([
    ...confirmed.filter((e) => !pending.has(e.id)),
    ...[...pending.values()].filter((p) => p.event).map((p) => p.event),
  ]);
  const writeEvent = (id, event) => {
    const mark = { event };
    const ref = homeOf(event ?? state.events.find((e) => e.id === id)).doc(id);
    pending.set(id, mark);
    changed({ events: merged() });
    const { id: _, ...body } = event ?? {};
    return run(id, () => (event ? ref.set(JSON.parse(JSON.stringify(body))) : ref.delete())).then((ok) => {
      if (pending.get(id) !== mark) return ok; // inzwischen erneut geändert
      pending.delete(id);
      if (ok) {
        for (const k of Object.keys(parts)) parts[k] = parts[k].filter((e) => e.id !== id);
        if (event) parts[homeOf(event) === extras ? 'extras' : 'events'].push(event);
        confirmed = [...parts.events, ...parts.extras];
      }
      changed({ events: merged() });
      return ok;
    });
  };

  changed({ kind: 'shared' });
  for (const [kind, from] of Object.entries({ events, extras })) {
    from.orderBy('t', 'desc').limit(LIMIT).onSnapshot((snap) => {
      parts[kind] = snap.docs.map((d) => ({ ...d.data(), id: d.id }));
      confirmed = [...parts.events, ...parts.extras];
      changed({ events: merged(), ...arrived(kind, snap) });
    }, failed);
  }
  let saveTimer = null; // läuft, solange noch ungespeicherte Einstellungen warten
  config.onSnapshot((snap) => {
    const fresh = snap.exists && !saveTimer ? { settings: normalizeSettings(snap.data()) } : {};
    changed({ ...fresh, ...arrived('settings', snap) });
  }, failed);

  const put = (event) => writeEvent(event.id, event);
  return {
    put,
    putMany: async (list) => {
      for (const ev of list) await put(ev);
    },
    remove: (id) => writeEvent(id, null),
    saveSettings: (settings) => {
      // Sofort anzeigen, aber mehrere schnelle Änderungen zusammen speichern.
      changed({ settings: normalizeSettings(settings) });
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = null;
        run('config', () => config.set(state.settings));
      }, 400);
    },
  };
}
