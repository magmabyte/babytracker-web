// Das Kinderzimmer: isometrisch und aufgeschnitten wie ein Puppenhaus.
// Koordinaten in "Kacheln": x läuft nach rechts unten, y nach links unten, z nach oben.
const S = 30;
const C = Math.cos(Math.PI / 6);
const px = (x, y) => (x - y) * C * S;
const py = (x, y, z = 0) => (x + y) * 0.5 * S - z * S;
const f1 = (n) => n.toFixed(1);
const P = (x, y, z) => `${f1(px(x, y))},${f1(py(x, y, z))}`;

const poly = (pts, fill, extra = '') => `<polygon points="${pts.map((p) => P(...p)).join(' ')}" fill="${fill}" ${extra}/>`;
const line = (pts, stroke, w = 2) => `<polyline points="${pts.map((p) => P(...p)).join(' ')}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** Quader; Farben: oben, linke Fläche (hell), rechte Fläche (Schatten). */
function box(x, y, z, w, d, h, [top, left, right]) {
  return poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left)
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right)
    + poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top);
}
/** Liegende Ellipse in der Ebene z. */
const disc = (x, y, z, r, fill, extra = '') => `<ellipse cx="${f1(px(x, y))}" cy="${f1(py(x, y, z))}" rx="${f1(r * S * 1.2247)}" ry="${f1(r * S * 0.7071)}" fill="${fill}" ${extra}/>`;
const ball = (x, y, z, r, fill, extra = '') => `<circle cx="${f1(px(x, y))}" cy="${f1(py(x, y, z))}" r="${f1(r * S)}" fill="${fill}" ${extra}/>`;
const shadow = (x, y, w, d) => poly([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]], '#7a4a2c', 'opacity=".28"');

const WOOD = ['#fff6e6', '#f3dcb8', '#d9b98c'];
const WHITE = ['#ffffff', '#e8f1f8', '#c3d5e6'];
const N = 10; // Raumgröße
const H = 5.6; // Wandhöhe

function shell() {
  let s = '';
  // Sockel
  s += poly([[0, N, 0], [N, N, 0], [N, N, -0.7], [0, N, -0.7]], '#a9623a');
  s += poly([[N, 0, 0], [N, N, 0], [N, N, -0.7], [N, 0, -0.7]], '#83482a');
  // Dielen
  for (let i = 0; i < N; i++) s += poly([[0, i, 0], [N, i, 0], [N, i + 1, 0], [0, i + 1, 0]], i % 2 ? '#e0a874' : '#e8b480');
  for (let i = 0; i < N; i++) s += line([[(i * 3.7) % N, i, 0], [(i * 3.7) % N, i + 1, 0]], '#c98d5a', 1);
  // Linke Wand (x = 0)
  for (let i = 0; i < N; i++) s += poly([[0, i, 0], [0, i + 1, 0], [0, i + 1, H], [0, i, H]], i % 2 ? '#9fe0dc' : '#aee8e3');
  // Rechte Wand (y = 0)
  for (let i = 0; i < N; i++) s += poly([[i, 0, 0], [i + 1, 0, 0], [i + 1, 0, H], [i, 0, H]], i % 2 ? '#7cc9cb' : '#89d3d3');
  // Fußleisten und Wandstärke
  s += poly([[0, 0, 0], [0, N, 0], [0, N, 0.35], [0, 0, 0.35]], '#ffffff') + poly([[0, 0, 0], [N, 0, 0], [N, 0, 0.35], [0, 0, 0.35]], '#dcebf2');
  s += poly([[0, 0, H], [0, N, H], [-0.35, N, H], [-0.35, -0.35, H], [N, -0.35, H], [N, 0, H]], '#ffffff');
  s += poly([[0, N, 0], [-0.35, N, 0], [-0.35, N, H], [0, N, H]], '#d3e4ee') + poly([[N, 0, 0], [N, -0.35, 0], [N, -0.35, H], [N, 0, H]], '#b7cddb');
  return s;
}

function windowAndWall() {
  const y0 = 5.4, y1 = 8.6, z0 = 2.3, z1 = 4.8;
  const w = (y, z) => [0, y, z];
  return poly([w(y0 - 0.2, z0 - 0.2), w(y1 + 0.2, z0 - 0.2), w(y1 + 0.2, z1 + 0.2), w(y0 - 0.2, z1 + 0.2)], '#ffffff')
    + poly([w(y0, z0), w(y1, z0), w(y1, z1), w(y0, z1)], 'var(--pane)')
    + `<g class="day-only">${poly([w(y0, z0), w(y1, z0), w(y1, z0 + 0.7), w(6.4, z0 + 1.1), w(y0, z0 + 0.5)], '#7cc65a')}${ball(0, 6.2, 4.2, 0.26, '#fff2a8')}</g>`
    + `<g class="night-only">${ball(0, 6.2, 4.1, 0.3, '#fff6cf')}${ball(0, 7.7, 4.3, 0.05, '#fff')}${ball(0, 7.2, 3.3, 0.05, '#fff')}${ball(0, 8.2, 3.5, 0.05, '#fff')}</g>`
    + line([w(7, z0), w(7, z1)], '#ffffff', 5) + line([w(y0, 3.55), w(y1, 3.55)], '#ffffff', 5)
    // Vorhänge
    + poly([w(y0 - 0.7, 5.15), w(y0 + 0.35, 5.15), w(y0 + 0.05, 3.4), w(y0 - 0.1, 1.7), w(y0 - 0.7, 1.7)], '#ff9f80')
    + poly([w(y1 + 0.7, 5.15), w(y1 - 0.35, 5.15), w(y1 - 0.05, 3.4), w(y1 + 0.1, 1.7), w(y1 + 0.7, 1.7)], '#ff8a6b')
    + line([w(y0 - 0.9, 5.15), w(y1 + 0.9, 5.15)], '#b3592f', 4)
    // Wimpelkette rechts
    + [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const x = 2.4 + i * 1, sag = 5 - Math.sin(((i + 0.5) / 7) * Math.PI) * 0.6;
      return poly([[x + 0.1, 0, sag], [x + 0.85, 0, sag], [x + 0.48, 0, sag - 0.75]], ['#ffd23f', '#ff7a59', '#ffffff', '#4f9fe8'][i % 4]);
    }).join('');
}

/** Wanduhr mit echter Uhrzeit; die Zeiger setzt tick(). */
function clock() {
  const cx = 4.3, cz = 3.2, r = 0.62;
  const ring = (rad, fill) => poly(Array.from({ length: 28 }, (_, i) => [cx + Math.cos((i / 14) * Math.PI) * rad, 0, cz + Math.sin((i / 14) * Math.PI) * rad]), fill);
  return ring(r + 0.12, '#1d5ea8') + ring(r, '#ffffff') + '<g id="hands"></g>';
}
function clockHands(now) {
  const d = new Date(now);
  const hand = (turn, len, w) => {
    const a = turn * 2 * Math.PI;
    return line([[4.3, 0, 3.2], [4.3 + Math.sin(a) * len, 0, 3.2 + Math.cos(a) * len]], '#12345c', w);
  };
  return hand((d.getHours() % 12) / 12 + d.getMinutes() / 720, 0.32, 3.5) + hand(d.getMinutes() / 60, 0.5, 2.2);
}

function crib() {
  const x = 0.7, y = 1, w = 3.1, d = 2.2, top = 2;
  const slats = (from, to, fn) => Array.from({ length: 8 }, (_, i) => fn(from + ((to - from) * i) / 7)).join('');
  let s = shadow(x + 0.1, y + 0.2, w + 0.5, d + 0.4);
  // hintere Gitter
  s += slats(y, y + d, (v) => line([[x, v, 0.3], [x, v, top]], '#d9b98c', 3)) + slats(x, x + w, (v) => line([[v, y, 0.3], [v, y, top]], '#d9b98c', 3));
  s += line([[x, y + d, top], [x, y, top], [x + w, y, top]], '#f3dcb8', 6);
  // Matratze, Kissen, Decke
  s += box(x + 0.1, y + 0.1, 0.5, w - 0.2, d - 0.2, 0.5, ['#ffffff', '#dfeaf5', '#c3d5e6']);
  s += box(x + 0.25, y + 0.5, 1, 0.7, d - 1, 0.16, ['#ffffff', '#e3edf7', '#cddcec']);
  s += box(x + 1.25, y + 0.15, 1, w - 1.4, d - 0.3, 0.1, ['#6fb4f2', '#4f97dc', '#3f83c6']);
  s += `<g class="asleep-only"><path d="M${P(x + 1.15, y + 1.55, 1.05)} Q${P(x + 1.6, y + 1.1, 2.1)} ${P(x + 2.75, y + 0.75, 1.15)} Q${P(x + 2.2, y + 1.7, 1)} ${P(x + 1.15, y + 1.55, 1.05)}Z" fill="#8cc6fa"/></g>`;
  // vordere Gitter
  s += slats(x, x + w, (v) => line([[v, y + d, 0.3], [v, y + d, top]], '#fff1da', 3.4)) + slats(y, y + d, (v) => line([[x + w, v, 0.3], [x + w, v, top]], '#ecd2a9', 3.4));
  s += line([[x, y + d, 0.35], [x + w, y + d, 0.35], [x + w, y, 0.35]], '#ecd2a9', 6);
  s += line([[x, y + d, top], [x + w, y + d, top], [x + w, y, top]], '#fff6e6', 7);
  for (const [a, b] of [[x, y + d], [x + w, y + d], [x + w, y]]) s += line([[a, b, 0], [a, b, top + 0.15]], '#fff6e6', 7);
  s += `<g class="asleep-only zzz" fill="#fff" font-family="Nunito, sans-serif" font-weight="900">
    <text x="${f1(px(1.8, 2) + 26)}" y="${f1(py(1.8, 2, 2.2))}" font-size="20">z</text>
    <text x="${f1(px(1.8, 2) + 42)}" y="${f1(py(1.8, 2, 2.9))}" font-size="27">z</text>
    <text x="${f1(px(1.8, 2) + 62)}" y="${f1(py(1.8, 2, 3.7))}" font-size="35">Z</text></g>`;
  return s;
}

function changingTable() {
  const x = 6.1, y = 0.4, w = 3, d = 1.7;
  let s = shadow(x + 0.1, y + 0.2, w + 0.3, d + 0.4);
  s += box(x, y, 0, w, d, 2.1, WHITE);
  // Schubladen vorne
  for (const z of [0.2, 0.85, 1.5]) {
    s += poly([[x + 0.15, y + d, z], [x + w - 0.15, y + d, z], [x + w - 0.15, y + d, z + 0.5], [x + 0.15, y + d, z + 0.5]], '#8fd0f0');
    s += line([[x + 1.3, y + d, z + 0.27], [x + 1.7, y + d, z + 0.27]], '#ffffff', 4);
  }
  s += box(x + 0.1, y + 0.1, 2.1, 2, d - 0.2, 0.22, ['#ffe08a', '#f2c65c', '#dcae45']);
  // Windelstapel
  for (let i = 0; i < 4; i++) s += box(x + 2.25, y + 0.35, 2.1 + i * 0.2, 0.62, 0.95, 0.16, ['#ffffff', '#e6f0f8', '#bcd2e4']);
  return s;
}

function tub() {
  const x = 1.75, y = 7.1;
  const cx = px(x, y), top = py(x, y, 1.35), bot = py(x, y, 0.1);
  const rx = 58, ry = 34;
  let s = disc(x + 0.25, y + 0.25, 0, 1.75, '#7a4a2c', 'opacity=".28"');
  s += `<path d="M${f1(cx - rx)},${f1(top)} C${f1(cx - rx)},${f1(bot + 12)} ${f1(cx - 34)},${f1(bot + 24)} ${f1(cx)},${f1(bot + 24)} S${f1(cx + rx)},${f1(bot + 12)} ${f1(cx + rx)},${f1(top)}Z" fill="#ffffff"/>`;
  s += `<path d="M${f1(cx + rx)},${f1(top)} C${f1(cx + rx)},${f1(bot + 12)} ${f1(cx + 34)},${f1(bot + 24)} ${f1(cx)},${f1(bot + 24)} C${f1(cx + 22)},${f1(bot + 10)} ${f1(cx + 34)},${f1(top + 36)} ${f1(cx + 34)},${f1(top + 24)}Z" fill="#c9dcec"/>`;
  s += `<ellipse cx="${f1(cx)}" cy="${f1(top)}" rx="${rx + 4}" ry="${ry + 3}" fill="#f4f9fd"/><ellipse cx="${f1(cx)}" cy="${f1(top + 2)}" rx="${rx - 5}" ry="${ry - 6}" fill="#4fb8ea"/>`;
  s += `<ellipse cx="${f1(cx + 6)}" cy="${f1(top + 6)}" rx="${rx - 17}" ry="${ry - 15}" fill="#74cdf3"/>`;
  for (const [dx, dy, r] of [[-34, -4, 11], [-22, -13, 13], [-6, -17, 10], [-26, 4, 9], [-12, -6, 8]]) s += `<circle cx="${f1(cx + dx)}" cy="${f1(top + dy)}" r="${r}" fill="#ffffff"/><circle cx="${f1(cx + dx - r * 0.3)}" cy="${f1(top + dy - r * 0.3)}" r="${f1(r * 0.28)}" fill="#cdeaf8"/>`;
  // Quietscheente
  s += `<g transform="translate(${f1(cx + 20)} ${f1(top + 2)})"><path d="M-14,0 C-16,-10 -8,-9 -3,-7 C6,-8 15,-8 14,-1 C13,8 -12,9 -14,0Z" fill="#ffcf2e"/><circle cx="8" cy="-13" r="8.5" fill="#ffcf2e"/><path d="M15,-14 l8,2.5 -8,3z" fill="#ff7b2e"/><circle cx="10.5" cy="-15" r="1.6" fill="#27324a"/><path d="M-6,-2 q6,5 11,-1" stroke="#e6a90c" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
  return s;
}

function highChair() {
  const x = 7.1, y = 3.9;
  const leg = (a, b, c, d) => line([[a, b, 0], [c, d, 1.7]], '#f3dcb8', 6);
  let s = shadow(x, y + 0.1, 2, 1.9);
  s += leg(x, y, x + 0.3, y + 0.3) + leg(x + 1.8, y, x + 1.5, y + 0.3) + leg(x, y + 1.8, x + 0.3, y + 1.5) + leg(x + 1.8, y + 1.8, x + 1.5, y + 1.5);
  s += box(x + 0.2, y + 0.2, 1.6, 1.4, 1.4, 0.25, WOOD);
  s += box(x + 0.2, y + 0.2, 1.85, 0.25, 1.4, 1.5, ['#ff9f80', '#ff8a6b', '#e96f50']);
  s += box(x + 0.75, y - 0.05, 2.3, 1.25, 1.95, 0.16, WHITE);
  // Flasche und Schälchen auf dem Tablett
  const bx = px(x + 1.35, y + 1.35), by = py(x + 1.35, y + 1.35, 2.46);
  s += `<rect x="${f1(bx - 8)}" y="${f1(by - 27)}" width="16" height="27" rx="5" fill="#ffffff"/><rect x="${f1(bx - 8)}" y="${f1(by - 17)}" width="16" height="17" rx="5" fill="#ffe9c4"/><rect x="${f1(bx - 9)}" y="${f1(by - 32)}" width="18" height="6.5" rx="2.5" fill="#4f9fe8"/><path d="M${f1(bx - 5)},${f1(by - 32)} q5,-12 10,0z" fill="#ffc48f"/>`;
  s += disc(x + 1.35, y + 0.5, 2.5, 0.36, '#ff7a59') + disc(x + 1.35, y + 0.5, 2.55, 0.26, '#ffd98a');
  return s;
}

function playMat() {
  const x = 5.1, y = 7.4;
  let s = disc(x, y, 0.02, 1.9, '#4f9fe8') + disc(x, y, 0.04, 1.55, '#ffe08a') + disc(x, y, 0.06, 1.1, '#ffffff');
  const cube = (a, b, z, c) => box(a, b, z, 0.72, 0.72, 0.72, c);
  s += cube(4, 6.7, 0, ['#ff9d85', '#f77357', '#d9573c']) + cube(4.9, 6.45, 0, ['#8fd86a', '#69bd45', '#4c9c2d']) + cube(4.42, 6.55, 0.72, ['#ffe27a', '#fccb35', '#dda917']);
  // Ball
  const bx = px(5.9, 7.7), by = py(5.9, 7.7, 0.55);
  s += disc(6, 7.8, 0.06, 0.5, '#7a4a2c', 'opacity=".25"');
  s += `<circle cx="${f1(bx)}" cy="${f1(by)}" r="17" fill="#ffffff"/><path d="M${f1(bx)},${f1(by - 17)} A17,17 0 0 0 ${f1(bx - 17)},${f1(by)} Q${f1(bx - 8)},${f1(by - 4)} ${f1(bx)},${f1(by - 17)}Z M${f1(bx)},${f1(by - 17)} Q${f1(bx + 14)},${f1(by - 4)} ${f1(bx + 6)},${f1(by + 16)} A17,17 0 0 0 ${f1(bx)},${f1(by - 17)}Z" fill="#ff7a59"/><path d="M${f1(bx - 17)},${f1(by)} Q${f1(bx - 6)},${f1(by - 2)} ${f1(bx + 6)},${f1(by + 16)} A17,17 0 0 1 ${f1(bx - 17)},${f1(by)}Z" fill="#4f9fe8"/>`;
  return s;
}

/** Blase über einem Möbelstück, sobald das Bedürfnis drängt. */
const bubble = (key, x, y, z, icon) => `<g class="bubble" data-bubble="${key}" transform="translate(${f1(px(x, y))} ${f1(py(x, y, z))})"><g class="bob"><path d="M0,24 l-8,-10 h16z" fill="#fff"/><circle r="19" fill="#fff"/><circle r="15.5" class="dot"/><g transform="translate(-10 -10) scale(.835)" color="#fff">${icon.replace('<svg', '<svg width="24" height="24"')}</g></g></g>`;

const GEM = { x: px(2.25, 2.1), y: py(2.25, 2.1, 5.1) };

/** Kristall: sechsseitige Doppelpyramide, die sich dreht. */
function gemFaces(angle) {
  const R = 25, UP = 40, DOWN = 52, TILT = 0.3;
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = angle + (i * Math.PI) / 3;
    return { x: Math.cos(a) * R, y: Math.sin(a) * R * TILT };
  });
  let s = '';
  for (let i = 0; i < 6; i++) {
    const mid = angle + ((i + 0.5) * Math.PI) / 3;
    if (Math.sin(mid) < -0.12) continue; // abgewandte Flächen
    const a = ring[i], b = ring[(i + 1) % 6];
    const light = 0.5 - Math.cos(mid - 0.5) * 0.5; // Licht von links
    const face = (tip, shade) => `<polygon points="0,${tip} ${f1(a.x)},${f1(a.y)} ${f1(b.x)},${f1(b.y)}" fill="var(--mood)" stroke="var(--mood)" stroke-width=".8"/><polygon points="0,${tip} ${f1(a.x)},${f1(a.y)} ${f1(b.x)},${f1(b.y)}" fill="${shade > 0 ? '#fff' : '#04203f'}" opacity="${Math.abs(shade).toFixed(2)}"/>`;
    s += face(-UP, light * 0.75 - 0.05) + face(DOWN, light * 0.6 - 0.38);
  }
  return s;
}

export function createScene(svg, icons, labels, onAct) {
  const hot = (key, body) => `<g class="hot" data-act="${key}" role="button" tabindex="0" aria-label="${labels[key]}">${body}</g>`;
  svg.setAttribute('viewBox', `${f1(-N * C * S - 14)} ${f1(-H * S - 26)} ${f1(2 * N * C * S + 28)} ${f1(N * S + H * S + 58)}`);
  svg.innerHTML = shell() + windowAndWall() + clock()
    + hot('sleep', crib()) + hot('diaper', changingTable()) + hot('food', highChair()) + hot('bath', tub()) + hot('play', playMat())
    + `<g class="dim">${poly([[0, N, -0.7], [N, N, -0.7], [N, 0, -0.7], [N, -0.35, 0], [N, -0.35, H], [-0.35, -0.35, H], [-0.35, N, H], [-0.35, N, 0]], '#0a1748')}</g>`
    + `<g class="night-only glow"><radialGradient id="lamp"><stop stop-color="#ffe3a3" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>${disc(2.25, 2.1, 1, 3.2, 'url(#lamp)')}</g>`
    + bubble('diaper', 7.6, 1.2, 4.3, icons.diaper) + bubble('food', 8, 4.8, 4.6, icons.food) + bubble('bath', 1.75, 7.1, 3, icons.bath) + bubble('play', 4.8, 7, 2.9, icons.play)
    + `<g transform="translate(${f1(GEM.x)} ${f1(GEM.y)})"><g class="float" id="gem">${gemFaces(0.3)}</g></g>`;

  svg.addEventListener('click', (e) => {
    const g = e.target.closest('[data-act]');
    if (g) onAct(g.dataset.act);
  });
  svg.addEventListener('keydown', (e) => {
    const g = e.target.closest('[data-act]');
    if (g && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onAct(g.dataset.act);
    }
  });

  const gem = svg.querySelector('#gem');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let last = 0;
  const spin = (ts) => {
    requestAnimationFrame(spin);
    if (still.matches || ts - last < 40 || !svg.checkVisibility?.()) return;
    last = ts;
    gem.innerHTML = gemFaces(ts / 1500);
  };
  requestAnimationFrame(spin);

  const hands = svg.querySelector('#hands');
  const bubbles = [...svg.querySelectorAll('[data-bubble]')];
  return {
    update(state, now, color, due) {
      hands.innerHTML = clockHands(now);
      for (const b of bubbles) {
        const n = state.needs[b.dataset.bubble];
        b.classList.toggle('on', n.value <= due);
        b.style.color = color(n.value);
      }
    },
  };
}
