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

// Ohne Angaben zur Lage steht alles da. Bedeutung der Felder: siehe roomWorld() in room.js.
const EVERYTHING = {
  season: '', mobile: false, chair: 'highchair', play: 'blocks', gate: false, walker: false,
  clean: 4, used: 0, toys: 'scattered', bath: 'foam', meal: 'both', trophies: 0, sick: false,
};
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
/** Zeichnet in Bildschirm-Maßen um einen Punkt im Raum. */
const pin = (x, y, z, body, extra = '') => `<g transform="translate(${f1(px(x, y))} ${f1(py(x, y, z))})" ${extra}>${body}</g>`;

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

function windowAndWall({ season }) {
  const y0 = 5.4, y1 = 8.6, z0 = 2.3, z1 = 4.8;
  const w = (y, z) => [0, y, z];
  const snow = season === 'christmas' || season === 'winter';
  const hill = snow ? '#ffffff' : season === 'autumn' ? '#dda044' : '#7cc65a';
  const hillPts = [w(y0, z0), w(y1, z0), w(y1, z0 + 0.7), w(6.4, z0 + 1.1), w(y0, z0 + 0.5)];
  const flakes = snow ? [[5.8, 3.9], [6.5, 3.7], [7.4, 4.4], [7.6, 3.6], [8.2, 4.1], [6.6, 4.5], [8.3, 3.3]].map(([y, z]) => ball(0, y, z, 0.07, '#fff')).join('') : '';
  const lights = season === 'christmas';
  const garland = lights
    ? line(Array.from({ length: 15 }, (_, i) => [2.4 + i * 0.5, 0, 5 - Math.sin((i / 14) * Math.PI) * 0.55]), '#2f7d4f', 2.5)
      + `<g class="lit">${many(9, (i) => ball(2.7 + i * 0.8, 0, 4.82 - Math.sin(((i + 0.4) / 8.8) * Math.PI) * 0.55, 0.15, ['#ffd23f', '#ff6b57', '#ffffff', '#63d0ff'][i % 4]))}</g>`
    : many(7, (i) => {
      const x = 2.4 + i * 1, sag = 5.25 - Math.sin(((i + 0.5) / 7) * Math.PI) * 0.35;
      return poly([[x + 0.1, 0, sag], [x + 0.85, 0, sag], [x + 0.48, 0, sag - 0.7]], ['#ffd23f', '#ff7a59', '#ffffff', '#4f9fe8'][i % 4]);
    });
  return poly([w(y0 - 0.2, z0 - 0.2), w(y1 + 0.2, z0 - 0.2), w(y1 + 0.2, z1 + 0.2), w(y0 - 0.2, z1 + 0.2)], '#ffffff')
    + poly([w(y0, z0), w(y1, z0), w(y1, z1), w(y0, z1)], 'var(--pane)')
    + `<g class="day-only">${poly(hillPts, hill)}${ball(0, 6.2, 4.2, 0.26, '#fff2a8')}</g>`
    + `<g class="night-only">${poly(hillPts, snow ? '#8fa3dc' : '#22407a')}${ball(0, 6.2, 4.1, 0.3, '#fff6cf')}${ball(0, 7.7, 4.3, 0.05, '#fff')}${ball(0, 7.2, 3.5, 0.05, '#fff')}${ball(0, 8.2, 3.6, 0.05, '#fff')}</g>`
    + `<g class="fine">${flakes}</g>`
    + line([w(7, z0), w(7, z1)], '#ffffff', 5) + line([w(y0, 3.55), w(y1, 3.55)], '#ffffff', 5)
    // Vorhänge; beim Schläfchen am Tag sind sie zugezogen
    + `<g class="nap-only">${many(8, (i) => poly([w(y0 - 0.3 + i * 0.475, 5.1), w(y0 + 0.175 + i * 0.475, 5.1), w(y0 + 0.175 + i * 0.475, 1.8), w(y0 - 0.3 + i * 0.475, 1.8)], i % 2 ? '#ff9576' : '#f5825f'))}</g>`
    + poly([w(y0 - 0.7, 5.15), w(y0 + 0.35, 5.15), w(y0 + 0.05, 3.4), w(y0 - 0.1, 1.7), w(y0 - 0.7, 1.7)], '#ff9f80')
    + poly([w(y1 + 0.7, 5.15), w(y1 - 0.35, 5.15), w(y1 - 0.05, 3.4), w(y1 + 0.1, 1.7), w(y1 + 0.7, 1.7)], '#ff8a6b')
    + line([w(y0 - 0.9, 5.15), w(y1 + 0.9, 5.15)], '#b3592f', 4)
    + garland;
}

/** Wandlampe zwischen Bett und Fenster; leuchtet, wenn es dunkel und das Baby wach ist. */
const LAMP = [0.45, 4.15, 3.5];
function lamp() {
  const [x, y, z] = LAMP;
  const shade = (c) => `<path d="M-8,-13 h16 l6,20 h-28z" fill="${c}"/>`;
  return line([[0, y, z - 0.5], [x, y, z - 0.5], [x, y, z]], '#b3592f', 4)
    + pin(x, y, z, shade('#fff1da') + `<g class="lamp-on">${shade('#ffdf7e')}</g>`);
}

const CUP = '<path d="M-7,-19 c-8,-1 -7,10 1,10 M7,-19 c8,-1 7,10 -1,10" fill="none" stroke="#e0a100" stroke-width="2.6"/><path d="M-9,-22 h18 c0,11 -4,15 -7,16 v3 h5 v3 h-14 v-3 h5 v-3 c-3,-1 -7,-5 -7,-16z" fill="#ffd23f"/><path d="M3,-22 h6 c0,11 -4,15 -7,16 v-1 c2,-4 2,-9 1,-15z" fill="#e8ac14"/>';
const STAR = '<path d="M0,-25 l3.7,7.6 8.3,1.1 -6,5.8 1.5,8.3 -7.5,-4 -7.5,4 1.5,-8.3 -6,-5.8 8.3,-1.1z" fill="#ff8a6b"/><path d="M-6,-1 h12 v3 h-12z" fill="#b3592f"/>';
const MEDAL = '<path d="M-7,-25 h6 l3,9 h-5z" fill="#4f9fe8"/><path d="M7,-25 h-6 l-3,9 h5z" fill="#2f7fcc"/><circle cy="-9" r="8.5" fill="#ffd23f"/><circle cy="-9" r="5" fill="#fff0b3"/>';
/** Wandbrett für erreichte Meilensteine. */
function shelf({ trophies }) {
  if (!trophies) return '';
  const x0 = 5.75, z = 3.1;
  return poly([[x0, 0, z - 0.5], [x0 + 3.7, 0, z - 0.5], [x0 + 3.7, 0, z - 0.16], [x0, 0, z - 0.16]], '#0b4a63', 'opacity=".22"')
    + box(x0, 0, z - 0.16, 3.7, 0.55, 0.16, WOOD)
    + many(trophies, (i) => pin(x0 + 0.4 + i * 0.58, 0.28, z, [CUP, STAR, MEDAL][i % 3]));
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

function crib(world) {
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
  if (world.mobile) s += mobile();
  return s;
}
const ZZZ = `<g class="asleep-only zzz" fill="#fff" font-family="Nunito, sans-serif" font-weight="900">
    <text x="${f1(px(1.8, 2) + 26)}" y="${f1(py(1.8, 2, 2.2))}" font-size="20">z</text>
    <text x="${f1(px(1.8, 2) + 42)}" y="${f1(py(1.8, 2, 2.9))}" font-size="27">z</text>
    <text x="${f1(px(1.8, 2) + 62)}" y="${f1(py(1.8, 2, 3.7))}" font-size="35">Z</text></g>`;

/** Mobile am Kopfende, neben dem Kristall. */
function mobile() {
  const at = [1.1, 2.75], z = 3.75;
  const hang = (dx, len, body) => `<path d="M${dx},0 v${len}" stroke="#ffffff" stroke-width="1.6"/><g transform="translate(${dx} ${len})">${body}</g>`;
  return line([[0.7, 3.2, 1.6], [0.7, 3.2, 3.5], [0.8, 3.05, z + 0.12], [...at, z + 0.12]], '#fff6e6', 4.5)
    + pin(...at, z, `<path d="M-24,0 H24" stroke="#d9b98c" stroke-width="4" stroke-linecap="round"/>`
      + hang(-22, 14, '<path d="M0,-2 l2.6,5.2 5.7,.8 -4.1,4 1,5.7 -5.2,-2.7 -5.2,2.7 1,-5.7 -4.1,-4 5.7,-.8z" fill="#ffd23f"/>')
      + hang(0, 24, '<path d="M-9,8 a5,5 0 0 1 2,-9 a7,7 0 0 1 12,1 a4.5,4.5 0 0 1 3,8z" fill="#ffffff"/>')
      + hang(22, 12, '<path d="M4,-2 a8,8 0 1 0 4,12 a7,7 0 0 1 -4,-12z" fill="#ff9d85"/>'));
}

/** Windeleimer; je mehr heute gewickelt wurde, desto mehr zusammengerollte Windeln liegen da. */
function nappyPail(used) {
  const x = 9.35, y = 2.8;
  const roll = (a, b, z) => pin(a, b, z, '<ellipse rx="11" ry="8.5" fill="#ffffff"/><path d="M-10,3 a11,8.5 0 0 0 20,0 q-10,5 -20,0z" fill="#c9dcec"/><path d="M-4,-6 q4,6 8,0" stroke="#7fc4ee" stroke-width="3" fill="none"/>');
  const c = px(x, y), top = py(x, y, 1), low = py(x, y, 0);
  let s = disc(x + 0.12, y + 0.12, 0, 0.62, '#7a4a2c', 'opacity=".28"');
  s += `<path d="M${f1(c - 17)},${f1(top)} L${f1(c - 13)},${f1(low)} a13,7.5 0 0 0 26,0 L${f1(c + 17)},${f1(top)}z" fill="#5fc2a4"/><path d="M${f1(c + 3)},${f1(low + 7)} q8,-1 10,-7 L${f1(c + 17)},${f1(top)} h-12z" fill="#43a588"/>`;
  s += `<ellipse cx="${f1(c)}" cy="${f1(top)}" rx="18" ry="10" fill="#8fe0c8"/><ellipse cx="${f1(c)}" cy="${f1(top)}" rx="14" ry="7" fill="#2f7f68"/>`;
  const spots = [[x, y, 1.1], [x - 0.15, y + 0.15, 1.38], [x + 0.12, y - 0.05, 1.62], [x - 0.55, y + 0.6, 0.25], [x + 0.2, y + 0.75, 0.25], [x - 0.15, y + 0.75, 0.75], [x - 1.15, y + 0.5, 0.25]];
  return s + spots.slice(0, used).map((p) => roll(...p)).join('');
}

function changingTable({ clean, used }) {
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
  for (let i = 0; i < clean; i++) s += box(x + 2.25, y + 0.35, 2.1 + i * 0.2, 0.62, 0.95, 0.16, ['#ffffff', '#e6f0f8', '#bcd2e4']);
  return s + (used ? nappyPail(used) : '');
}

function tub({ bath }) {
  const x = 1.75, y = 7.1;
  const cx = px(x, y), top = py(x, y, 1.35), bot = py(x, y, 0.1);
  const rx = 58, ry = 34;
  let s = disc(x + 0.25, y + 0.25, 0, 1.75, '#7a4a2c', 'opacity=".28"');
  s += `<path d="M${f1(cx - rx)},${f1(top)} C${f1(cx - rx)},${f1(bot + 12)} ${f1(cx - 34)},${f1(bot + 24)} ${f1(cx)},${f1(bot + 24)} S${f1(cx + rx)},${f1(bot + 12)} ${f1(cx + rx)},${f1(top)}Z" fill="#ffffff"/>`;
  s += `<path d="M${f1(cx + rx)},${f1(top)} C${f1(cx + rx)},${f1(bot + 12)} ${f1(cx + 34)},${f1(bot + 24)} ${f1(cx)},${f1(bot + 24)} C${f1(cx + 22)},${f1(bot + 10)} ${f1(cx + 34)},${f1(top + 36)} ${f1(cx + 34)},${f1(top + 24)}Z" fill="#c9dcec"/>`;
  s += `<ellipse cx="${f1(cx)}" cy="${f1(top)}" rx="${rx + 4}" ry="${ry + 3}" fill="#f4f9fd"/><ellipse cx="${f1(cx)}" cy="${f1(top + 2)}" rx="${rx - 5}" ry="${ry - 6}" fill="#4fb8ea"/>`;
  s += `<ellipse cx="${f1(cx + 6)}" cy="${f1(top + 6)}" rx="${rx - 17}" ry="${ry - 15}" fill="#74cdf3"/>`;
  if (bath !== 'calm') for (const [dx, dy, r] of [[-34, -4, 11], [-22, -13, 13], [-6, -17, 10], [-26, 4, 9], [-12, -6, 8]]) s += `<circle cx="${f1(cx + dx)}" cy="${f1(top + dy)}" r="${r}" fill="#ffffff"/><circle cx="${f1(cx + dx - r * 0.3)}" cy="${f1(top + dy - r * 0.3)}" r="${f1(r * 0.28)}" fill="#cdeaf8"/>`;
  // Quietscheente
  s += `<g transform="translate(${f1(cx + 20)} ${f1(top + 2)})"><path d="M-14,0 C-16,-10 -8,-9 -3,-7 C6,-8 15,-8 14,-1 C13,8 -12,9 -14,0Z" fill="#ffcf2e"/><circle cx="8" cy="-13" r="8.5" fill="#ffcf2e"/><path d="M15,-14 l8,2.5 -8,3z" fill="#ff7b2e"/><circle cx="10.5" cy="-15" r="1.6" fill="#27324a"/><path d="M-6,-2 q6,5 11,-1" stroke="#e6a90c" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`;
  if (bath === 'fresh') {
    // Nasses Handtuch über dem Rand, Pfütze, Seifenblasen
    s += `<path d="M${f1(cx - 44)},${f1(top + 15)} q16,14 34,17 l-2,33 q-7,4 -14,-1 q-8,2 -14,-6z" fill="#ff9cc2"/><path d="M${f1(cx - 43)},${f1(top + 31)} q15,14 32,17 l-.4,7 q-17,-3 -31,-16z" fill="#ffffff"/>`;
    s += `<g class="fine"><ellipse cx="${f1(cx - 25)}" cy="${f1(bot + 31)}" rx="19" ry="7" fill="#9fdcf5" opacity=".8"/></g>`;
    s += `<g class="soap">${[[-46, -34, 7], [-20, -50, 10], [8, -36, 6], [32, -56, 8], [48, -30, 5.5]].map(([dx, dy, r]) => `<circle cx="${f1(cx + dx)}" cy="${f1(top + dy)}" r="${r}" fill="#dff5ff" fill-opacity=".55" stroke="#ffffff" stroke-width="2"/>`).join('')}</g>`;
  }
  return s;
}

const bottle = (x, y, z) => pin(x, y, z, '<rect x="-8" y="-27" width="16" height="27" rx="5" fill="#ffffff"/><rect x="-8" y="-17" width="16" height="17" rx="5" fill="#ffe9c4"/><rect x="-9" y="-32" width="18" height="6.5" rx="2.5" fill="#4f9fe8"/><path d="M-5,-32 q5,-12 10,0z" fill="#ffc48f"/>');
const bowl = (x, y, z) => disc(x, y, z, 0.36, '#ff7a59') + disc(x, y, z + 0.05, 0.26, '#ffd98a');
const cloth = (x, y, z) => poly([[x - 0.45, y - 0.35, z], [x + 0.45, y - 0.45, z], [x + 0.5, y + 0.35, z], [x - 0.4, y + 0.45, z]], '#ffffff') + line([[x - 0.4, y + 0.2, z], [x + 0.48, y + 0.1, z]], '#ff9cc2', 3);

const seat = (world) => (world.chair === 'bouncer' ? bouncer(world) : highChair(world));

/** Wippe für die ersten Monate, daneben ein Tischchen. */
function bouncer({ meal }) {
  const x = 7, y = 4.1, w = 1.6;
  // Sitzfläche: vorne tief, hinten hoch
  const at = (u, v, lift = 0) => [x + u * w, y + (1 - v) * 1.95, 0.4 + v * v * 1.35 + lift];
  const face = (u0, u1, v0, v1, fill, lift) => {
    const vs = [0, 0.25, 0.5, 0.75, 1].map((f) => v0 + (v1 - v0) * f);
    return poly([...vs.map((v) => at(u0, v, lift)), ...vs.reverse().map((v) => at(u1, v, lift))], fill, `stroke="${fill}" stroke-width="7" stroke-linejoin="round"`);
  };
  let s = shadow(x + 0.1, y + 0.1, w + 0.1, 2.1);
  for (const a of [x + 0.05, x + w - 0.05]) s += line([[a, y + 0.1, 1.5], [a, y + 0.55, 0.12], [a, y + 2.05, 0.05], [a, y + 2.25, 0.3]], '#d9b98c', 5);
  s += face(0, 1, 0, 1, '#ff8a6b', 0) + face(0.16, 0.84, 0.08, 0.95, '#ffd9c9', 0.08) + face(0.3, 0.7, 0.72, 0.9, '#ffffff', 0.14);
  s += line([at(0.02, 0.36, 0.12), at(0.5, 0.36, 0.3), at(0.98, 0.36, 0.12)], '#4f9fe8', 6);
  // Tischchen
  const tx = 9.05, ty = 4.3;
  s += disc(tx + 0.1, ty + 0.1, 0, 0.55, '#7a4a2c', 'opacity=".28"') + line([[tx, ty, 0], [tx, ty, 1.1]], '#d9b98c', 7) + disc(tx, ty, 1.1, 0.62, '#d9b98c') + disc(tx, ty, 1.18, 0.62, '#fff6e6');
  if (meal === 'cloth') s += cloth(tx, ty, 1.24);
  else if (meal) s += (meal === 'bowl' ? bowl : bottle)(tx, ty, 1.22);
  return s;
}

function highChair({ meal }) {
  const x = 7.1, y = 3.9;
  const leg = (a, b, c, d) => line([[a, b, 0], [c, d, 1.7]], '#f3dcb8', 6);
  let s = shadow(x, y + 0.1, 2, 1.9);
  s += leg(x, y, x + 0.3, y + 0.3) + leg(x + 1.8, y, x + 1.5, y + 0.3) + leg(x, y + 1.8, x + 0.3, y + 1.5) + leg(x + 1.8, y + 1.8, x + 1.5, y + 1.5);
  s += box(x + 0.2, y + 0.2, 1.6, 1.4, 1.4, 0.25, WOOD);
  s += box(x + 0.2, y + 0.2, 1.85, 0.25, 1.4, 1.5, ['#ff9f80', '#ff8a6b', '#e96f50']);
  s += box(x + 0.75, y - 0.05, 2.3, 1.25, 1.95, 0.16, WHITE);
  if (meal === 'both' || meal === 'bottle') s += bottle(x + 1.35, y + 1.35, 2.46);
  if (meal === 'both' || meal === 'bowl') s += bowl(x + 1.35, y + 0.5, 2.5);
  if (meal === 'cloth') s += cloth(x + 1.35, y + 0.6, 2.13);
  return s;
}

const CUBES = [['#ff9d85', '#f77357', '#d9573c'], ['#8fd86a', '#69bd45', '#4c9c2d'], ['#ffe27a', '#fccb35', '#dda917']];
const cube = (a, b, z, c) => box(a, b, z, 0.72, 0.72, 0.72, CUBES[c]);
function toyBall(x, y) {
  return disc(x + 0.1, y + 0.1, 0.06, 0.5, '#7a4a2c', 'opacity=".25"')
    + pin(x, y, 0.55, '<circle r="17" fill="#ffffff"/><path d="M0,-17 A17,17 0 0 0 -17,0 Q-8,-4 0,-17Z M0,-17 Q14,-4 6,16 A17,17 0 0 0 0,-17Z" fill="#ff7a59"/><path d="M-17,0 Q-6,-2 6,16 A17,17 0 0 1 -17,0Z" fill="#4f9fe8"/>');
}
const rattle = (x, y) => pin(x, y, 0.1, '<path d="M0,0 l17,9" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/><circle r="9" cx="-4" cy="-3" fill="#ff7a59"/><circle r="3.5" cx="-6" cy="-6" fill="#ffc9b8"/><circle r="4.5" cx="18" cy="9.5" fill="#4f9fe8"/>');
const bunny = (x, y) => pin(x, y, 0.1, '<ellipse cx="-6" cy="-39" rx="4.5" ry="13" fill="#fff" transform="rotate(-9 -6 -39)"/><ellipse cx="6" cy="-39" rx="4.5" ry="13" fill="#e8f1f8" transform="rotate(12 6 -39)"/><ellipse cy="-8" rx="13" ry="12" fill="#fff"/><path d="M4,3 a13,12 0 0 0 6,-19 q2,12 -6,19z" fill="#c3d5e6"/><circle cy="-23" r="10.5" fill="#fff"/><circle cx="-3.5" cy="-24" r="1.5" fill="#27324a"/><circle cx="4" cy="-24" r="1.5" fill="#27324a"/><path d="M-2,-20 h4 l-2,2.5z" fill="#ff8a6b"/>');

function playMat(world) {
  const { play, toys, walker } = world;
  const messy = toys === 'scattered';
  const x = 5.1, y = 7.4;
  let s = disc(x, y, 0.02, 1.9, '#4f9fe8') + disc(x, y, 0.04, 1.55, '#ffe08a') + disc(x, y, 0.06, 1.1, '#ffffff');
  if (play === 'blocks') {
    if (messy) {
      if (world !== EVERYTHING) s += cube(3.5, 5.3, 0, 1) + (walker ? '' : cube(6.35, 5.85, 0, 2)) + cube(5.4, 8.75, 0, 0);
      s += cube(4, 6.7, 0, 0) + cube(4.9, 6.45, 0, 1) + cube(4.42, 6.55, 0.72, 2) + toyBall(5.9, 7.7);
    } else {
      // Aufgeräumt: Bauklötze in der Kiste
      s += box(4.1, 6.3, 0, 1.95, 1.25, 0.12, WOOD) + cube(4.25, 6.35, 0.1, 0) + cube(5.1, 6.35, 0.1, 2) + cube(4.7, 6.4, 0.55, 1);
      s += box(4.1, 7.45, 0, 1.95, 0.12, 0.85, WOOD) + box(5.95, 6.3, 0, 0.12, 1.27, 0.85, WOOD) + toyBall(6.75, 7.5);
    }
  } else if (play === 'gym') {
    const arc = (a, b, h, color) => line(Array.from({ length: 15 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 14, a[1] + ((b[1] - a[1]) * i) / 14, Math.sin((i / 14) * Math.PI) * h]), color, 8);
    const toy = (t, len, body) => pin(4 + 2.2 * t, 8.4 - 2.2 * t, Math.sin(t * Math.PI) * 2.7, `<path d="M0,0 v${len}" stroke="#ffffff" stroke-width="2.4"/><g transform="translate(0 ${len + 8})">${body}</g>`);
    s += arc([3.45, 7.85], [5.65, 5.65], 2.7, '#69bd45') + line([[4.55, 6.75, 2.7], [5.1, 7.3, 2.7]], '#ffd23f', 8) + arc([4, 8.4], [6.2, 6.2], 2.7, '#ff8a6b');
    s += toy(0.27, 15, '<circle r="9" fill="#4f9fe8"/><circle r="3" cx="-3" cy="-3" fill="#bfe0fb"/>') + toy(0.5, 22, '<path d="M0,-9 l9,16 h-18z" fill="#ffd23f" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round"/>') + toy(0.73, 15, '<rect x="-8" y="-8" width="16" height="16" rx="4" fill="#ff9cc2"/>');
    if (messy) s += rattle(6.9, 8.1) + bunny(3.9, 9.2);
  } else {
    s += bunny(4.7, 7) + (messy ? rattle(5.6, 8) + toyBall(6.6, 6.9) : '');
  }
  if (walker) s += pushCart(messy);
  return s;
}

/** Lauflernwagen */
function pushCart(loaded) {
  const x = 7.35, y = 6.3;
  const wheel = (a, b) => pin(a, b, 0.28, '<ellipse rx="7.5" ry="9.5" fill="#d9573c"/><ellipse rx="3" ry="4" fill="#ffd9c9"/>');
  return shadow(x, y + 0.1, 1.9, 1.3) + wheel(x + 0.3, y) + line([[x, y, 0.4], [x - 0.35, y, 1.9], [x - 0.35, y + 1.1, 1.9]], '#d9b98c', 5)
    + box(x, y, 0.3, 1.7, 1.1, 0.5, ['#fff6e6', '#ffd23f', '#e8ac14'])
    + (loaded ? '' : `<g class="fine">${box(x + 0.25, y + 0.2, 0.8, 0.55, 0.55, 0.5, CUBES[0])}${box(x + 0.95, y + 0.3, 0.8, 0.55, 0.55, 0.5, CUBES[1])}</g>`)
    + line([[x - 0.35, y + 1.1, 1.9], [x, y + 1.1, 0.4]], '#f3dcb8', 5) + wheel(x + 0.3, y + 1.15) + wheel(x + 1.45, y + 1.15);
}

/** Türgitter an der offenen Seite, sobald gekrabbelt wird. */
function gate() {
  const x = 9.85, y0 = 7.9, y1 = 9.8, h = 1.4;
  return many(6, (i) => line([[x, y0 + (i * (y1 - y0)) / 5, 0.15], [x, y0 + (i * (y1 - y0)) / 5, h]], '#ffffff', 3.6))
    + line([[x, y0, 0.15], [x, y1, 0.15]], '#e8f1f8', 5) + line([[x, y0, h], [x, y1, h]], '#ffffff', 6)
    + line([[x, y0, 0], [x, y0, h + 0.15]], '#d9b98c', 7) + line([[x, y1, 0], [x, y1, h + 0.15]], '#d9b98c', 7);
}

/** Jahreszeit in der Ecke zwischen Bett und Wickelkommode. */
function seasonal({ season }) {
  const x = 4.9, y = 1.7;
  const at = (body) => disc(x + 0.12, y + 0.12, 0, 0.75, '#7a4a2c', 'opacity=".28"') + pin(x, y, 0, body);
  const pot = '<path d="M-14,-20 h28 l-4,22 q-10,5 -20,0z" fill="#e2784f"/><path d="M4,-20 h10 l-4,22 q-3,2 -6,2z" fill="#c25d36"/><ellipse cy="-20" rx="14" ry="5" fill="#8a4a2c"/>';
  const stalk = (dx, h, flower) => `<path d="M0,-20 Q${dx / 3},${-h / 2 - 10} ${dx},${-h}" stroke="#4c9c2d" stroke-width="3.5" fill="none" stroke-linecap="round"/><g transform="translate(${dx} ${-h})">${flower}</g>`;
  if (season === 'christmas') {
    const tier = (yy, r, h) => `<path d="M0,${yy - h} L${r},${yy} Q0,${yy + r * 0.45} ${-r},${yy}Z" fill="#3f9a5c"/><path d="M0,${yy - h} L${r},${yy} Q${r * 0.55},${yy + r * 0.26} ${r * 0.25},${yy + r * 0.3}Z" fill="#2c7a47"/>`;
    const bulbs = [[-19, -17, '#ffd23f'], [2, -11, '#ff6b57'], [18, -18, '#63d0ff'], [-9, -34, '#ff6b57'], [10, -35, '#ffd23f'], [-1, -53, '#63d0ff']];
    return at(`<path d="M-5,-12 h10 v13 h-10z" fill="#8a4a2c"/>${tier(-9, 29, 34)}${tier(-28, 23, 30)}${tier(-46, 16, 26)}`
      + `<g class="lit">${bulbs.map(([a, b, c]) => `<circle cx="${a}" cy="${b}" r="4" fill="${c}"/>`).join('')}</g>`
      + '<path d="M0,-82 l3,6 7,1 -5,4.6 1.3,7 -6.3,-3.4 -6.3,3.4 1.3,-7 -5,-4.6 7,-1z" fill="#ffd23f"/>')
      + `<g class="fine">${box(x + 0.35, y + 0.75, 0, 0.6, 0.55, 0.45, ['#ff9d85', '#f77357', '#d9573c'])}${line([[x + 0.65, y + 1.3, 0], [x + 0.65, y + 1.3, 0.45], [x + 0.65, y + 0.75, 0.45]], '#fff', 3)}</g>`;
  }
  if (season === 'easter') {
    const egg = (a, b, c, rot) => `<g transform="translate(${a} ${b}) rotate(${rot})"><ellipse rx="8" ry="10.5" fill="${c}"/><path d="M-7.6,-1 q3.8,5 7.6,0 t7.6,0" stroke="#fff" stroke-width="2.4" fill="none"/></g>`;
    return at(`<ellipse cy="-5" rx="25" ry="12" fill="#8a5a2c"/>${egg(-11, -14, '#ff9cc2', -14)}${egg(10, -14, '#63c1f0', 14)}${egg(0, -17, '#ffd23f', 0)}<path d="M-25,-6 a25,13 0 0 0 50,0 q-25,12 -50,0z" fill="#c68d4e"/>`);
  }
  if (season === 'spring') {
    const tulip = (c) => `<path d="M-8,-12 l4,4 4,-6 4,6 4,-4 v9 a8,8 0 0 1 -16,0z" fill="${c}"/>`;
    return at(pot + stalk(-15, 46, tulip('#ff7a9c')) + stalk(14, 48, tulip('#ffd23f')) + stalk(0, 58, tulip('#ff7a59')));
  }
  if (season === 'summer') {
    return at(pot + stalk(3, 62, `${many(10, (i) => `<ellipse cy="-13" rx="4.6" ry="8" fill="#ffd23f" transform="rotate(${i * 36})"/>`)}<circle r="8.5" fill="#8a4a2c"/>`) + '<path d="M1,-36 q13,-10 18,0 q-9,7 -18,0z" fill="#69bd45"/>');
  }
  if (season === 'autumn') {
    return at('<ellipse cx="-13" cy="-13" rx="13" ry="15" fill="#e2701f"/><ellipse cx="13" cy="-13" rx="13" ry="15" fill="#d05f14"/><ellipse cy="-13" rx="13" ry="16.5" fill="#f58a33"/><path d="M0,-28 q-1,-8 6,-11" stroke="#4c7a2d" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22,3 q9,-9 15,1 q-7,7 -15,-1z" fill="#c8402b"/>');
  }
  return '';
}

/** Krank: Hocker am Bett mit Tee und Wärmflasche. */
function sickStool() {
  const x = 4.35, y = 2.75;
  return shadow(x, y + 0.1, 1.15, 1) + [[0.1, 0.1], [0.95, 0.1], [0.1, 0.85], [0.95, 0.85]].map(([a, b]) => line([[x + a, y + b, 0], [x + a, y + b, 0.8]], '#d9b98c', 5)).join('')
    + box(x, y, 0.8, 1.1, 1, 0.16, WOOD)
    + pin(x + 0.72, y + 0.2, 0.96, '<path d="M-7,-17 h14 v12 q0,5 -7,5 t-7,-5z" fill="#4f9fe8"/><path d="M7,-14 q8,0 6,6 q-1,3 -6,3" stroke="#4f9fe8" stroke-width="3" fill="none"/><ellipse cy="-17" rx="7" ry="3" fill="#c98d3a"/><path class="fine" d="M-3,-23 q-3,-4 0,-8 M4,-23 q-3,-4 0,-8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>')
    + pin(x + 0.35, y + 0.8, 0.96, '<path d="M-4,-31 h8 v6 h-8z" fill="#c8402b"/><path d="M-6,-25 h12 q6,3 6,9 v9 q0,7 -7,7 h-10 q-7,0 -7,-7 v-9 q0,-6 6,-9z" fill="#ff7a6b"/><path d="M-5,-17 v10 M0,-17 v10 M5,-17 v10" stroke="#ffb3a8" stroke-width="2.4" stroke-linecap="round"/>');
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
  // Die klickbaren Gruppen bleiben stehen, nur ihr Inhalt wird bei Bedarf neu gezeichnet.
  const hot = (key) => `<g class="hot" data-act="${key}" data-part="${key}" role="button" tabindex="0" aria-label="${labels[key]}"></g>`;
  const deco = (key) => `<g class="deco" data-part="${key}"></g>`;
  svg.setAttribute('viewBox', `${f1(-N * C * S - 14)} ${f1(-H * S - 26)} ${f1(2 * N * C * S + 28)} ${f1(N * S + H * S + 58)}`);
  svg.innerHTML = shell() + deco('wall') + clock() + lamp() + deco('shelf')
    + hot('sleep') + deco('season') + hot('diaper') + deco('sick') + hot('food') + hot('bath') + hot('play') + deco('gate')
    + `<g class="dim">${poly([[0, N, -0.7], [N, N, -0.7], [N, 0, -0.7], [N, -0.35, 0], [N, -0.35, H], [-0.35, -0.35, H], [-0.35, N, H], [-0.35, N, 0]], '#0a1748')}</g>`
    + `<g class="night-only glow"><radialGradient id="lamp"><stop stop-color="#ffe3a3" stop-opacity=".5"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>${disc(2.25, 2.1, 1, 3.2, 'url(#lamp)')}</g>`
    + `<g class="lamp-on"><radialGradient id="light"><stop stop-color="#ffe9ae" stop-opacity=".75"/><stop offset=".35" stop-color="#ffdf96" stop-opacity=".28"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient><circle cx="${f1(px(...LAMP))}" cy="${f1(py(...LAMP))}" r="105" fill="url(#light)"/></g>`
    + ZZZ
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

  const parts = {
    wall: windowAndWall, shelf, sleep: crib, season: seasonal, diaper: changingTable, sick: (w) => (w.sick ? sickStool() : ''),
    food: seat, bath: tub, play: playMat, gate: (w) => (w.gate ? gate() : ''),
  };
  const slots = Object.entries(parts).map(([key, draw]) => ({ el: svg.querySelector(`[data-part="${key}"]`), draw, html: null }));
  let drawn = '';
  /** Zeichnet nur neu, was sich seit dem letzten Mal geändert hat. */
  function furnish(world) {
    const key = JSON.stringify(world);
    if (key === drawn) return;
    drawn = key;
    for (const slot of slots) {
      const html = slot.draw(world);
      if (html !== slot.html) slot.el.innerHTML = slot.html = html;
    }
  }
  furnish(EVERYTHING);
  new ResizeObserver(([e]) => svg.classList.toggle('tiny', e.contentRect.height < 200)).observe(svg);

  const hands = svg.querySelector('#hands');
  const bubbles = [...svg.querySelectorAll('[data-bubble]')];
  return {
    update(state, now, color, due, world = EVERYTHING) {
      furnish(world);
      hands.innerHTML = clockHands(now);
      for (const b of bubbles) {
        const n = state.needs[b.dataset.bubble];
        b.classList.toggle('on', n.value <= due);
        b.style.color = color(n.value);
      }
    },
  };
}
