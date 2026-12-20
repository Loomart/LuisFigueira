// Mesa de blackjack en 3D con un croupier que reparte de verdad: saca cada carta del zapato, la lleva
// (o la lanza) a su sitio, le da la vuelta, destapa su carta oculta, recoge las fichas que pierdes y
// paga las que ganas. Todo está hecho con figuras de Three.js (sin modelos descargados, sin licencias):
// el croupier son cápsulas y esferas, y los brazos se mueven con cinemática inversa de dos huesos.
//
// Uso: const s = createBlackjackScene(contenedor, opciones); s.setTable(vista); … s.dispose();
// `vista` = { round, dealer: ['As', …], hidden: bool, hands: [{ cards, bet, result }] }; `round` cambia en cada reparto.
// La escena compara cada vista con lo que ya hay en la mesa y pone en cola las animaciones que faltan.
import * as THREE from 'three';
import { SUIT_SYMBOL, isRed, rankLabel } from '../cards.js';
import { CHIP_VALUES, CHIP_COLORS } from '../../../pages/Games/casino/chips.js';

// ---------- Medidas (metros, más o menos; las cartas son un 40 % más grandes que las de verdad)
const CARD_W = 0.1;
const CARD_H = 0.14;
const CHIP_R = 0.021;
const CHIP_H = 0.0055;
const SHOE = new THREE.Vector3(0.34, 0.055, -0.27);
const DISCARD = new THREE.Vector3(-0.34, 0.03, -0.28);
const RACK_Z = -0.37;
const DEALER_Z = -0.17;
const PLAYER_Z = 0.1;
const BET_Z = 0.23;
const UPPER = 0.34;
const FORE = 0.32;
const REACH = (UPPER + FORE) * 0.97;

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Texturas dibujadas en un canvas
const canvasTexture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const roundRect = (g, x, y, w, h, r) => {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
};

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const cardFace = (card) => canvasTexture(180, 252, (g, w, h) => {
  roundRect(g, 2, 2, w - 4, h - 4, 16);
  g.fillStyle = '#fdfdfb';
  g.fill();
  g.strokeStyle = '#c9c9c9';
  g.lineWidth = 3;
  g.stroke();
  const color = isRed(card) ? '#c81e1e' : '#111827';
  const rank = rankLabel(card);
  const suit = SUIT_SYMBOL[card[1]];
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const flip of [false, true]) {
    g.save();
    if (flip) { g.translate(w, h); g.rotate(Math.PI); }
    g.font = `800 46px ${FONT}`;
    g.fillText(rank, 30, 34);
    g.font = `40px ${FONT}`;
    g.fillText(suit, 30, 76);
    g.restore();
  }
  g.font = `${'JQK'.includes(card[0]) ? 70 : 104}px ${FONT}`;
  if ('JQK'.includes(card[0])) {
    // Figuras: marco dorado con la letra y el palo grandes (sin dibujos de cartas comerciales).
    roundRect(g, 46, 56, w - 92, h - 112, 10);
    g.fillStyle = '#fdf3c4';
    g.fill();
    g.strokeStyle = '#b8860b';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = color;
    g.font = `800 64px ${FONT}`;
    g.fillText(card[0], w / 2, h / 2 - 26);
    g.font = `56px ${FONT}`;
    g.fillText(suit, w / 2, h / 2 + 34);
  } else {
    g.fillText(suit, w / 2, h / 2 + 6);
  }
});

const cardBack = () => canvasTexture(180, 252, (g, w, h) => {
  roundRect(g, 2, 2, w - 4, h - 4, 16);
  g.fillStyle = '#fdfdfb';
  g.fill();
  roundRect(g, 12, 12, w - 24, h - 24, 10);
  g.fillStyle = '#8b1a1a';
  g.fill();
  g.strokeStyle = 'rgba(246, 211, 101, 0.55)';
  g.lineWidth = 2;
  for (let i = -h; i < w + h; i += 16) {
    g.beginPath(); g.moveTo(i, 12); g.lineTo(i + h, h - 12); g.stroke();
    g.beginPath(); g.moveTo(i + h, 12); g.lineTo(i, h - 12); g.stroke();
  }
  g.strokeStyle = '#f6d365';
  g.lineWidth = 4;
  roundRect(g, 20, 20, w - 40, h - 40, 8);
  g.stroke();
});

const feltTexture = (rule) => canvasTexture(2048, 1024, (g, w, h) => {
  const grad = g.createRadialGradient(w / 2, h * 0.55, 60, w / 2, h * 0.55, w * 0.62);
  grad.addColorStop(0, '#1f8a55');
  grad.addColorStop(0.6, '#0f5132');
  grad.addColorStop(1, '#083a23');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // Texto dorado en arco, como el de las mesas de verdad.
  g.fillStyle = '#f6d365';
  g.font = `700 44px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const text = (rule || '').toUpperCase();
  const cx = w / 2;
  const cy = h * -0.35;
  const radius = h * 0.83;
  // Cada letra ocupa en el arco lo que mide (si no cabe, la letra se encoge).
  let size = 44;
  g.font = `700 ${size}px ${FONT}`;
  const spacing = 4;
  let total = g.measureText(text).width + spacing * text.length;
  const maxArc = Math.PI * 0.42 * radius;
  if (total > maxArc) {
    size = Math.floor(size * maxArc / total);
    g.font = `700 ${size}px ${FONT}`;
    total = g.measureText(text).width + spacing * text.length;
  }
  let a = -total / radius / 2;
  for (const ch of text) {
    const cw = g.measureText(ch).width + spacing;
    const mid = a + cw / radius / 2;
    g.save();
    g.translate(cx + Math.sin(mid) * radius, cy + Math.cos(mid) * radius);
    g.rotate(-mid);
    g.fillText(ch, 0, 0);
    g.restore();
    a += cw / radius;
  }
  // Arco fino y círculo de apuesta.
  g.strokeStyle = 'rgba(246, 211, 101, 0.7)';
  g.lineWidth = 5;
  g.beginPath();
  g.arc(cx, cy, radius + 50, Math.PI * 0.28, Math.PI * 0.72);
  g.stroke();
  g.beginPath();
  g.arc(cx, h * 0.87, 62, 0, Math.PI * 2);
  g.stroke();
});

const backdropTexture = () => canvasTexture(1024, 512, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#120608');
  grad.addColorStop(0.6, '#3a1410');
  grad.addColorStop(1, '#1a0a06');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  // Luces desenfocadas del salón.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w;
    const y = h * (0.15 + rnd() * 0.55);
    const r = 8 + rnd() * 30;
    const hue = [42, 30, 350, 200][i % 4];
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `hsla(${hue}, 90%, 70%, 0.55)`);
    glow.addColorStop(1, `hsla(${hue}, 90%, 60%, 0)`);
    g.fillStyle = glow;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
});

const chipTop = (color) => canvasTexture(128, 128, (g, w) => {
  g.fillStyle = color;
  g.beginPath(); g.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = color === CHIP_COLORS[1] ? '#2563eb' : '#ffffff';
  g.lineWidth = 12;
  g.setLineDash([16, 14]);
  g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 8, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.lineWidth = 4;
  g.beginPath(); g.arc(w / 2, w / 2, w / 4, 0, Math.PI * 2); g.stroke();
});

/** Fichas para pintar `amount` monedas: de las más grandes a las más pequeñas, como mucho 14. */
export const chipBreakdown = (amount) => {
  const out = [];
  let left = Math.max(0, Math.floor(amount));
  for (const v of [...CHIP_VALUES].reverse()) {
    while (left >= v && out.length < 14) { out.push(v); left -= v; }
  }
  return out;
};

// ---------- El croupier
const buildCroupier = (mat) => {
  const root = new THREE.Group(); // cintura: se inclina hacia la mesa
  root.position.set(0, -0.12, -0.62);
  const torso = new THREE.Group();
  root.add(torso);

  const add = (parent, geo, material, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (opts.rot) m.rotation.set(...opts.rot);
    if (opts.scale) m.scale.set(...opts.scale);
    m.castShadow = opts.shadow !== false;
    parent.add(m);
    return m;
  };

  // Camisa blanca y chaleco negro con solapas que dejan ver la pechera.
  add(torso, new THREE.CapsuleGeometry(0.17, 0.3, 6, 16), mat.vest, 0, 0.27, 0, { scale: [1.18, 1, 0.72] });
  add(torso, new THREE.BoxGeometry(0.11, 0.3, 0.02), mat.shirt, 0, 0.33, 0.118, { rot: [-0.12, 0, 0] });
  for (const s of [-1, 1]) {
    add(torso, new THREE.BoxGeometry(0.012, 0.012, 0.012), mat.gold, 0, 0.26 + s * 0.05, 0.13, { shadow: false });
    add(torso, new THREE.SphereGeometry(0.058, 12, 10), mat.shirt, s * 0.2, 0.43, 0, { scale: [1, 0.85, 1] });
  }
  add(torso, new THREE.BoxGeometry(0.035, 0.012, 0.012), mat.gold, -0.12, 0.38, 0.115, { shadow: false }); // placa con el nombre
  // Cuello, pajarita y cabeza.
  add(torso, new THREE.CylinderGeometry(0.05, 0.055, 0.08, 12), mat.skin, 0, 0.5, 0);
  add(torso, new THREE.CylinderGeometry(0.062, 0.062, 0.03, 14), mat.shirt, 0, 0.47, 0);
  const tie = new THREE.Group();
  tie.position.set(0, 0.46, 0.064);
  torso.add(tie);
  for (const s of [-1, 1]) add(tie, new THREE.ConeGeometry(0.022, 0.045, 4), mat.tie, s * 0.022, 0, 0, { rot: [0, 0, s * Math.PI / 2] });
  add(tie, new THREE.SphereGeometry(0.011, 8, 6), mat.tie, 0, 0, 0.004);

  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.005);
  torso.add(head);
  add(head, new THREE.SphereGeometry(0.105, 24, 18), mat.skin, 0, 0, 0, { scale: [0.95, 1.08, 1] });
  // Pelo: casquete y patillas.
  add(head, new THREE.SphereGeometry(0.11, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), mat.hair, 0, 0.012, -0.004, { scale: [0.98, 1.1, 1.04] });
  add(head, new THREE.SphereGeometry(0.105, 20, 12, Math.PI * 0.55, Math.PI * 0.9, 0, Math.PI * 0.75), mat.hair, 0, 0.006, -0.012, { scale: [1, 1.08, 1.02] });
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.022, 10, 8), mat.skin, s * 0.1, -0.005, -0.005, { scale: [0.5, 1, 0.8] }); // orejas
    add(head, new THREE.BoxGeometry(0.032, 0.007, 0.01), mat.hair, s * 0.036, 0.042, 0.094, { rot: [0, 0, s * -0.12] }); // cejas
  }
  const eyes = [];
  for (const s of [-1, 1]) {
    add(head, new THREE.SphereGeometry(0.016, 12, 10), mat.eyeWhite, s * 0.036, 0.016, 0.088, { shadow: false, scale: [1, 1, 0.6] });
    eyes.push(add(head, new THREE.SphereGeometry(0.0085, 10, 8), mat.eye, s * 0.036, 0.016, 0.098, { shadow: false }));
  }
  add(head, new THREE.SphereGeometry(0.016, 10, 8), mat.skin, 0, -0.008, 0.103, { scale: [0.8, 1, 0.9] }); // nariz
  add(head, new THREE.TorusGeometry(0.026, 0.0045, 6, 16, Math.PI * 0.8), mat.lips, 0, -0.035, 0.093, { rot: [0.1, 0, Math.PI * 1.1], shadow: false });

  // Brazos: se colocan cada fotograma con la cinemática inversa (no cuelgan del torso).
  const arm = (side) => {
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, UPPER - 0.06, 4, 12), mat.shirt);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, FORE - 0.05, 4, 12), mat.shirt);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.025, 12), mat.shirt);
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.035, 14, 10), mat.skin);
    palm.scale.set(1, 0.42, 1.25);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.025, 3, 8), mat.skin);
    thumb.position.set(-side * 0.032, 0.004, 0.006);
    thumb.rotation.set(Math.PI / 2, 0, -side * 0.7);
    hand.add(palm, thumb);
    for (const m of [upper, fore, cuff, palm, thumb]) m.castShadow = true;
    const shoulder = new THREE.Object3D();
    shoulder.position.set(side * 0.215, 0.43, 0);
    torso.add(shoulder);
    return {
      side, upper, fore, cuff, hand, shoulder,
      target: new THREE.Vector3(side * 0.2, 0.045, -0.38),
      pos: new THREE.Vector3(side * 0.2, 0.045, -0.38),
      speed: 11,
      carry: null,
    };
  };
  const arms = { R: arm(1), L: arm(-1) };
  return { root, torso, head, eyes, arms };
};

const Y = new THREE.Vector3(0, 1, 0);
const tmp = { s: new THREE.Vector3(), d: new THREE.Vector3(), e: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion() };

/** Cinemática inversa de dos huesos: hombro → codo → muñeca, con el codo hacia fuera y abajo. */
const solveArm = (a) => {
  const S = a.shoulder.getWorldPosition(tmp.s);
  const T = a.pos;
  const dir = tmp.d.subVectors(T, S);
  const dist = THREE.MathUtils.clamp(dir.length(), 0.08, UPPER + FORE - 0.002);
  dir.normalize();
  const cosA = (UPPER * UPPER + dist * dist - FORE * FORE) / (2 * UPPER * dist);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const pole = tmp.p.set(a.side * 0.55, -1, -0.45);
  pole.addScaledVector(dir, -pole.dot(dir)).normalize();
  const E = tmp.e.copy(S).addScaledVector(dir, UPPER * cosA).addScaledVector(pole, UPPER * sinA);
  const W = new THREE.Vector3().copy(S).addScaledVector(dir, dist);
  const place = (mesh, from, to) => {
    mesh.position.addVectors(from, to).multiplyScalar(0.5);
    const v = new THREE.Vector3().subVectors(to, from).normalize();
    mesh.quaternion.setFromUnitVectors(Y, v);
  };
  place(a.upper, S, E);
  place(a.fore, E, W);
  a.cuff.position.copy(W).lerp(E, 0.08);
  a.cuff.quaternion.copy(a.fore.quaternion);
  // Mano: plana sobre la mesa y mirando hacia donde apunta el antebrazo.
  a.hand.position.copy(W);
  const fwd = new THREE.Vector3().subVectors(W, E);
  fwd.y = 0;
  const yaw = Math.atan2(fwd.x, fwd.z);
  a.hand.rotation.set(0, yaw, 0);
};

// ---------- La escena
export const createBlackjackScene = (container, { rule = '', reducedMotion = false, onBusy, onSound } = {}) => {
  const sound = (kind) => { if (!reducedMotion || kind !== 'card') onSound?.(kind); };
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14070a');
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 10);

  // Luces: ambiente cálido y una lámpara encima de la mesa que hace sombras.
  scene.add(new THREE.HemisphereLight('#ffe9c7', '#2a0f0a', 1.1));
  const lamp = new THREE.DirectionalLight('#fff3dc', 2.2);
  lamp.position.set(0.4, 1.6, 0.6);
  lamp.target.position.set(0, 0, -0.15);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  Object.assign(lamp.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 0.5, far: 3 });
  lamp.shadow.bias = -0.0004;
  lamp.shadow.radius = 3;
  scene.add(lamp, lamp.target);
  const fill = new THREE.PointLight('#f6d365', 0.6, 3);
  fill.position.set(-0.6, 0.7, 0.4);
  scene.add(fill);

  const disposables = [];
  const keep = (x) => { disposables.push(x); return x; };
  const std = (color, rough = 0.7, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra }));
  const mat = {
    skin: std('#d9a27c', 0.6),
    shirt: std('#f4f4f2', 0.75),
    vest: std('#1c1c22', 0.55),
    tie: std('#a3161a', 0.5),
    hair: std('#3a2417', 0.8),
    eye: std('#1d140e', 0.3),
    eyeWhite: std('#ffffff', 0.4),
    lips: std('#a85a4c', 0.6),
    gold: std('#d4af37', 0.3, { metalness: 0.8 }),
    wood: std('#5b3a1a', 0.45),
    leather: std('#2b1a12', 0.6),
    rack: std('#3b2412', 0.5),
    shoe: std('#2f2f35', 0.35, { transparent: true, opacity: 0.85 }),
  };

  // Fondo del salón, suelo y mesa.
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.1), keep(new THREE.MeshBasicMaterial({ map: keep(backdropTexture()) })));
  backdrop.position.set(0, 0.55, -1.6);
  scene.add(backdrop);
  const felt = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), std('#ffffff', 0.95, { map: keep(feltTexture(rule)) }));
  felt.rotation.x = -Math.PI / 2;
  felt.position.set(0, 0, -0.02);
  felt.receiveShadow = true;
  scene.add(felt);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.035, 0.08), mat.leather);
  edge.position.set(0, 0.012, -0.5);
  edge.receiveShadow = true;
  scene.add(edge);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.3, 0.04), mat.wood);
  apron.position.set(0, -0.15, -0.54);
  scene.add(apron);

  // Bandeja de fichas delante del croupier.
  const rack = new THREE.Group();
  rack.position.set(0, 0.006, RACK_Z);
  const rackBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.016, 0.1), mat.rack);
  rackBox.receiveShadow = true;
  rack.add(rackBox);
  const chipGeo = keep(new THREE.CylinderGeometry(CHIP_R, CHIP_R, CHIP_H, 24));
  const chipMats = {};
  for (const v of CHIP_VALUES) {
    const side = std(CHIP_COLORS[v], 0.45);
    const top = std('#ffffff', 0.45, { map: keep(chipTop(CHIP_COLORS[v])) });
    chipMats[v] = [side, top, top];
  }
  CHIP_VALUES.forEach((v, i) => {
    const row = new THREE.Mesh(new THREE.CylinderGeometry(CHIP_R * 0.98, CHIP_R * 0.98, 0.07, 20), chipMats[v][0]);
    row.rotation.x = Math.PI / 2;
    row.position.set(-0.16 + i * 0.08, 0.028, 0);
    row.castShadow = true;
    rack.add(row);
  });
  scene.add(rack);

  // Zapato (donde están las barajas) y bandeja de descartes.
  const shoe = new THREE.Group();
  const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.16), mat.shoe);
  shoeBody.position.y = 0.035;
  shoeBody.castShadow = true;
  const shoeLip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.05), mat.gold);
  shoeLip.position.set(0, 0.01, 0.1);
  shoe.add(shoeBody, shoeLip);
  shoe.position.set(SHOE.x, 0, SHOE.z - 0.07);
  shoe.rotation.y = -0.5;
  scene.add(shoe);
  const discard = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.14), mat.leather);
  discard.position.set(DISCARD.x, 0.025, DISCARD.z);
  discard.rotation.y = 0.5;
  discard.castShadow = true;
  scene.add(discard);

  const croupier = buildCroupier(mat);
  scene.add(croupier.root);
  for (const a of Object.values(croupier.arms)) scene.add(a.upper, a.fore, a.cuff, a.hand);

  // ---------- Cartas y fichas
  const cardGeo = keep(new THREE.PlaneGeometry(CARD_W, CARD_H));
  const backMat = keep(new THREE.MeshStandardMaterial({ map: keep(cardBack()), roughness: 0.6, alphaTest: 0.5 }));
  const faceMats = new Map();
  const faceMat = (card) => {
    if (!faceMats.has(card)) faceMats.set(card, keep(new THREE.MeshStandardMaterial({ map: keep(cardFace(card)), roughness: 0.55, alphaTest: 0.5 })));
    return faceMats.get(card);
  };

  const makeCard = (card) => {
    const g = new THREE.Group(); // posición y giro sobre la mesa
    const flip = new THREE.Group(); // la vuelta de la carta
    const face = new THREE.Mesh(cardGeo, faceMat(card));
    const back = new THREE.Mesh(cardGeo, backMat);
    back.rotation.y = Math.PI;
    face.castShadow = back.castShadow = true;
    flip.add(face, back);
    flip.rotation.x = -Math.PI / 2;
    g.add(flip);
    g.userData = { card, flip, up: true };
    scene.add(g);
    return g;
  };
  const setFaceUp = (c, up) => {
    c.userData.up = up;
    c.userData.flip.rotation.y = up ? 0 : Math.PI;
  };

  const makeStack = (amount) => {
    const g = new THREE.Group();
    chipBreakdown(amount).forEach((v, i) => {
      const m = new THREE.Mesh(chipGeo, chipMats[v]);
      m.position.set((i % 2) * 0.0015, CHIP_H / 2 + i * CHIP_H, 0);
      m.rotation.y = i * 0.7;
      m.castShadow = true;
      g.add(m);
    });
    scene.add(g);
    return g;
  };
  const dropMesh = (m) => { scene.remove(m); };

  // Lo que hay en la mesa ahora: cartas por sitio ('d0', 'h1c2'…) y fichas por mano.
  const placed = new Map();
  const stacks = []; // { bet, mesh, pay, payMesh, settled }

  const handX = (i, n) => (i - (n - 1) / 2) * Math.min(0.27, 0.9 / Math.max(n, 1));
  const slotPos = (slot, view) => {
    if (slot[0] === 'd') {
      const k = Number(slot.slice(1));
      const n = Math.max(view.dealer.length, 2);
      return new THREE.Vector3((k - (n - 1) / 2) * 0.08, 0.0015 + k * 0.0012, DEALER_Z);
    }
    const [h, k] = slot.slice(1).split('c').map(Number);
    const n = view.hands.length;
    const x = handX(h, n) - 0.02 + k * 0.03;
    return new THREE.Vector3(x, 0.0015 + k * 0.0012, PLAYER_Z - k * 0.032);
  };
  const betPos = (i, n) => new THREE.Vector3(handX(i, n), 0, BET_Z);
  const payPos = (i, n) => new THREE.Vector3(handX(i, n) + 0.055, 0, BET_Z + 0.01);

  // ---------- Animación: acciones en cola (generadores que esperan segundos) y tweens
  const queue = [];
  let runner = null;
  let wait = 0;
  const tweens = [];
  let busy = false;
  const setBusy = (b) => {
    if (b === busy) return;
    busy = b;
    onBusy?.(b);
  };
  const tween = (dur, fn, done) => {
    if (reducedMotion || dur <= 0) { fn(1); done?.(); return; }
    tweens.push({ t: 0, dur, fn, done });
  };
  const moveObj = (obj, to, dur, { arc = 0, spin = 0 } = {}) => {
    const from = obj.position.clone();
    const r0 = obj.rotation.y;
    tween(dur, (t) => {
      const e = ease(t);
      obj.position.lerpVectors(from, to, e);
      obj.position.y += Math.sin(Math.PI * e) * arc;
      obj.rotation.y = r0 + spin * e;
    });
  };
  const flipCard = (c, up, dur = 0.28) => {
    const r0 = c.userData.flip.rotation.y;
    const r1 = up ? 0 : Math.PI;
    const y0 = c.position.y;
    c.userData.up = up;
    tween(dur, (t) => {
      const e = ease(t);
      c.userData.flip.rotation.y = lerp(r0, r1, e);
      c.position.y = y0 + Math.sin(Math.PI * e) * 0.035;
    }, () => { c.position.y = y0; });
  };

  const arms = croupier.arms;
  const rest = (a) => a.target.set(a.side * 0.17, 0.04, -0.3);
  /** Punto más cercano a `p` que alcanza la mano (el croupier se inclina un poco). */
  const reach = (a, p, lift = 0.03) => {
    const S = a.shoulder.getWorldPosition(new THREE.Vector3());
    const out = p.clone();
    out.y += lift;
    const d = out.clone().sub(S);
    if (d.length() > REACH) out.copy(S).addScaledVector(d.normalize(), REACH);
    return out;
  };
  let lean = 0;
  let leanTarget = 0;
  let look = new THREE.Vector3(0, 0.3, 0.8);
  const lookTarget = new THREE.Vector3(0, 0.3, 0.8);

  function* dealCard(slot, card, view, faceUp) {
    const a = arms.R;
    const c = makeCard(card);
    setFaceUp(c, false);
    c.position.copy(SHOE);
    c.rotation.y = -0.5;
    c.visible = false;
    const to = slotPos(slot, view);
    lookTarget.copy(to).setY(0.1);
    leanTarget = to.z > 0 ? 0.16 : 0.05;
    a.target.copy(SHOE).add(new THREE.Vector3(-0.01, 0.02, 0.06));
    yield 0.16;
    c.visible = true;
    a.carry = c;
    a.target.copy(SHOE).add(new THREE.Vector3(-0.05, 0.03, 0.15));
    yield 0.1;
    const hold = reach(a, to, 0.035);
    a.target.copy(hold);
    yield 0.2;
    a.carry = null;
    // Si no llega, la lanza deslizando sobre el tapete.
    moveObj(c, to, 0.26, { arc: 0.01, spin: 0.5 + (Math.random() - 0.5) * 0.12 });
    sound('card');
    yield 0.14;
    rest(a);
    leanTarget = 0;
    if (faceUp) {
      yield 0.06;
      flipCard(c, true);
    }
    placed.set(slot, c);
    yield 0.06;
  }

  function* revealHole() {
    const c = placed.get('d1');
    if (!c || c.userData.up) return;
    const a = arms.L;
    lookTarget.copy(c.position).setY(0.1);
    a.target.copy(c.position).add(new THREE.Vector3(0.02, 0.03, 0));
    yield 0.25;
    flipCard(c, true, 0.35);
    sound('card');
    yield 0.4;
    rest(a);
    yield 0.1;
  }

  function* slideCard(slot, c, view) {
    const to = slotPos(slot, view);
    const a = arms.L;
    a.target.copy(reach(a, c.position, 0.02));
    yield 0.18;
    moveObj(c, to, 0.3);
    a.target.copy(reach(a, to, 0.02));
    yield 0.32;
    rest(a);
    placed.set(slot, c);
  }

  function* sweepCards(list) {
    if (!list.length) return;
    const a = arms.L;
    lookTarget.set(0, 0.1, 0);
    for (const c of list) {
      a.target.copy(reach(a, c.position, 0.02));
      leanTarget = c.position.z > 0 ? 0.14 : 0.04;
      yield 0.09;
      moveObj(c, DISCARD.clone().setY(0.06), 0.32, { arc: 0.03 });
      tween(0.32, () => {}, () => dropMesh(c));
    }
    a.target.copy(DISCARD).add(new THREE.Vector3(0.05, 0.05, 0.05));
    leanTarget = 0;
    yield 0.3;
    rest(a);
  }

  function* takeStack(s, i, n) {
    const a = i >= n / 2 ? arms.R : arms.L;
    const from = betPos(i, n);
    lookTarget.copy(from).setY(0.1);
    leanTarget = 0.16;
    const hold = reach(a, from, 0.03);
    a.target.copy(hold);
    yield 0.28;
    moveObj(s.mesh, hold.clone().setY(0.01), 0.22);
    sound('chip');
    yield 0.22;
    a.carry = s.mesh;
    a.target.set(-0.1 + Math.random() * 0.2, 0.04, RACK_Z);
    leanTarget = 0;
    yield 0.34;
    a.carry = null;
    dropMesh(s.mesh);
    s.mesh = null;
    rest(a);
  }

  function* payStack(s, i, n) {
    const a = i >= n / 2 ? arms.R : arms.L;
    const pay = makeStack(s.pay);
    pay.position.set(-0.1 + Math.random() * 0.2, 0.02, RACK_Z);
    pay.visible = false;
    a.target.set(pay.position.x, 0.05, RACK_Z + 0.02);
    yield 0.25;
    pay.visible = true;
    a.carry = pay;
    const to = payPos(i, n);
    lookTarget.copy(to).setY(0.1);
    leanTarget = 0.16;
    const hold = reach(a, to, 0.03);
    a.target.copy(hold);
    yield 0.34;
    a.carry = null;
    moveObj(pay, to, 0.25);
    sound('chip');
    s.payMesh = pay;
    yield 0.25;
    leanTarget = 0;
    rest(a);
  }

  function* returnChips() {
    // Las fichas que quedan delante del jugador vuelven a su sitio (las recoge él).
    for (const s of stacks.splice(0)) {
      for (const m of [s.mesh, s.payMesh]) {
        if (!m) continue;
        moveObj(m, m.position.clone().add(new THREE.Vector3(0, 0, 0.5)), 0.4);
        tween(0.4, () => {}, () => dropMesh(m));
      }
    }
    yield 0.15;
  }

  /** Coloca las fichas de cada mano (al apostar, doblar o separar). */
  function* placeBets(view) {
    const n = view.hands.length;
    let changed = false;
    view.hands.forEach((h, i) => {
      const s = stacks[i];
      if (s && s.bet === h.bet) {
        if (s.mesh && !s.mesh.position.equals(betPos(i, n))) moveObj(s.mesh, betPos(i, n), 0.25);
        return;
      }
      if (s?.mesh) dropMesh(s.mesh);
      const mesh = makeStack(h.bet);
      const to = betPos(i, n);
      mesh.position.copy(to).add(new THREE.Vector3(0, 0, 0.25));
      moveObj(mesh, to, 0.3, { arc: 0.04 });
      stacks[i] = { bet: h.bet, mesh, pay: 0, payMesh: null, settled: false };
      changed = true;
    });
    if (changed) yield 0.25;
  }

  /** Lo que hay que animar para pasar de la mesa actual a `view`. */
  function* syncTo(view) {
    const want = new Map();
    view.dealer.forEach((c, k) => want.set(`d${k}`, c));
    view.hands.forEach((h, i) => h.cards.forEach((c, k) => want.set(`h${i}c${k}`, c)));

    // ¿Mano nueva? Recoger lo de la anterior primero.
    const fresh = view.round !== round;
    round = view.round;
    if (fresh && placed.size) {
      const old = [...placed.values()];
      placed.clear();
      yield* returnChips();
      yield* sweepCards(old);
    }

    yield* placeBets(view);

    // Cartas que cambian de sitio (al separar) y cartas que sobran.
    const unmatched = [];
    for (const [slot, c] of placed) {
      if (want.get(slot) !== c.userData.card) { unmatched.push(c); placed.delete(slot); }
      else if (c.position.distanceTo(slotPos(slot, view)) > 0.004) moveObj(c, slotPos(slot, view), 0.3);
    }
    for (const [slot, card] of want) {
      if (placed.has(slot)) continue;
      const i = unmatched.findIndex((c) => c.userData.card === card);
      if (i >= 0) {
        const [c] = unmatched.splice(i, 1);
        yield* slideCard(slot, c, view);
      }
    }
    if (unmatched.length) yield* sweepCards(unmatched);

    // Cartas nuevas: en el primer reparto, jugador y banca alternando; luego jugador y después banca.
    const order = [];
    if (fresh) {
      const firstRound = ['h0c0', 'd0', 'h0c1', 'd1'];
      for (const s of firstRound) if (want.has(s)) order.push(s);
    }
    view.hands.forEach((h, i) => h.cards.forEach((_, k) => order.push(`h${i}c${k}`)));
    view.dealer.forEach((_, k) => { if (k !== 1) order.push(`d${k}`); });
    const seen = new Set();
    let revealed = false;
    for (const slot of order) {
      if (seen.has(slot) || placed.has(slot) || !want.has(slot)) { seen.add(slot); continue; }
      seen.add(slot);
      // Antes de sacar más cartas para la banca, destapa la oculta.
      if (slot[0] === 'd' && slot !== 'd0' && slot !== 'd1' && !revealed) { yield* revealHole(); revealed = true; }
      yield* dealCard(slot, want.get(slot), view, slot !== 'd1');
    }
    if (!view.hidden) yield* revealHole();

    // Resultado: la banca cobra lo que pierdes y paga lo que ganas.
    const n = view.hands.length;
    for (let i = 0; i < n; i++) {
      const h = view.hands[i];
      const s = stacks[i];
      if (!h.result || !s || s.settled) continue;
      s.settled = true;
      if (h.result === 'lose' || h.result === 'bust') yield* takeStack(s, i, n);
      else if (h.result === 'win' || h.result === 'blackjack') {
        s.pay = h.result === 'blackjack' ? Math.floor(h.bet * 1.5) : h.bet;
        yield* payStack(s, i, n);
      }
    }
    lookTarget.set(0, 0.35, 0.8);
  }

  /** Coloca la mesa tal cual, sin animar (al abrir el juego con una mano a medias). */
  const placeInstant = (view) => {
    for (const c of placed.values()) dropMesh(c);
    placed.clear();
    for (const s of stacks.splice(0)) { if (s.mesh) dropMesh(s.mesh); if (s.payMesh) dropMesh(s.payMesh); }
    const put = (slot, card, up) => {
      const c = makeCard(card);
      setFaceUp(c, up);
      c.position.copy(slotPos(slot, view));
      c.rotation.y = (Math.random() - 0.5) * 0.08;
      placed.set(slot, c);
    };
    view.dealer.forEach((c, k) => put(`d${k}`, c, !(view.hidden && k === 1)));
    const n = view.hands.length;
    view.hands.forEach((h, i) => {
      h.cards.forEach((c, k) => put(`h${i}c${k}`, c, true));
      const s = { bet: h.bet, mesh: null, pay: 0, payMesh: null, settled: !!h.result };
      if (h.result !== 'lose' && h.result !== 'bust') {
        s.mesh = makeStack(h.bet);
        s.mesh.position.copy(betPos(i, n));
      }
      if (h.result === 'win' || h.result === 'blackjack') {
        s.pay = h.result === 'blackjack' ? Math.floor(h.bet * 1.5) : h.bet;
        s.payMesh = makeStack(s.pay);
        s.payMesh.position.copy(payPos(i, n));
      }
      stacks[i] = s;
    });
  };

  let first = true;
  let lastKey = '';
  let round = null;
  const setTable = (view) => {
    const key = JSON.stringify(view);
    if (key === lastKey) return;
    lastKey = key;
    if (first) {
      first = false;
      round = view.round;
      placeInstant(view);
      requestRender();
      return;
    }
    queue.push(view);
    setBusy(true);
    requestRender();
  };

  // Avanza las acciones en cola. Con movimiento reducido todo pasa de golpe.
  const stepActions = (dt) => {
    if (reducedMotion) {
      while (queue.length || runner) {
        if (!runner) runner = syncTo(queue.shift());
        let r = runner.next();
        while (!r.done) r = runner.next();
        runner = null;
      }
      for (const a of Object.values(arms)) { a.pos.copy(a.target); if (a.carry) a.carry.position.copy(a.pos); }
      setBusy(false);
      return;
    }
    wait -= dt;
    while (wait <= 0) {
      if (!runner) {
        if (!queue.length) { wait = 0; if (!tweens.length) setBusy(false); return; }
        // Si llegan varias vistas seguidas, cada una se anima en orden.
        runner = syncTo(queue.shift());
      }
      const r = runner.next();
      if (r.done) { runner = null; wait = 0; continue; }
      wait += r.value;
    }
  };

  // ---------- Bucle de dibujo
  let raf = 0;
  let last = 0;
  let time = 0;
  let blinkAt = 2;
  let disposed = false;
  let renderPending = false;
  const requestRender = () => {
    if (disposed) return;
    if (!raf) raf = requestAnimationFrame(frame);
    renderPending = true;
  };

  const animateBody = (dt) => {
    const k = 1 - Math.exp(-dt * 6);
    lean = lerp(lean, leanTarget, k);
    croupier.root.rotation.x = lean;
    croupier.torso.scale.y = 1 + Math.sin(time * 1.6) * 0.006;
    croupier.torso.rotation.y = Math.sin(time * 0.35) * 0.03;
    look.lerp(lookTarget, 1 - Math.exp(-dt * 4));
    const headPos = croupier.head.getWorldPosition(new THREE.Vector3());
    const dir = look.clone().sub(headPos);
    const yaw = Math.atan2(dir.x, dir.z);
    const pitch = -Math.atan2(dir.y, Math.hypot(dir.x, dir.z));
    croupier.head.rotation.set(THREE.MathUtils.clamp(pitch - lean, -0.35, 0.5), THREE.MathUtils.clamp(yaw, -0.7, 0.7), Math.sin(time * 0.5) * 0.025);
    // Parpadeo.
    blinkAt -= dt;
    const closed = blinkAt < 0 && blinkAt > -0.12;
    for (const e of croupier.eyes) e.scale.y = closed ? 0.15 : 1;
    if (blinkAt <= -0.12) blinkAt = 2.5 + Math.random() * 3;
    // Brazos: la mano sigue a su objetivo con suavidad; quieto, tamborilea un poco.
    for (const a of Object.values(arms)) {
      const idle = !busy ? Math.max(0, Math.sin(time * 2.3 + a.side)) * 0.006 : 0;
      const tgt = a.target.clone();
      tgt.y += idle;
      a.pos.lerp(tgt, 1 - Math.exp(-dt * a.speed));
      if (a.carry) {
        a.carry.position.copy(a.pos).add(new THREE.Vector3(0, -0.012, 0.01));
        a.carry.rotation.y = a.hand.rotation.y;
      }
      solveArm(a);
    }
  };

  const frame = (now) => {
    raf = 0;
    if (disposed) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
    last = now;
    time += dt;
    stepActions(dt);
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.dur);
      tw.fn(p);
      if (p >= 1) { tweens.splice(i, 1); tw.done?.(); }
    }
    if (!reducedMotion || renderPending) animateBody(reducedMotion ? 1 : dt);
    croupier.root.updateMatrixWorld(true);
    renderer.render(scene, camera);
    renderPending = false;
    // Con movimiento reducido solo se dibuja cuando algo cambia.
    if (!reducedMotion) raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // En pantallas estrechas la cámara se aleja para que quepa la mesa entera.
    const narrow = THREE.MathUtils.clamp(1.6 - camera.aspect, 0, 0.8);
    camera.fov = 44 + narrow * 8;
    camera.position.set(0, 0.56 + narrow * 0.06, 0.9 + narrow * 0.24);
    camera.lookAt(0, 0.15 - narrow * 0.12, -0.17);
    camera.updateProjectionMatrix();
    requestRender();
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(container);
  resize();
  rest(arms.R);
  rest(arms.L);
  for (const a of Object.values(arms)) { a.pos.copy(a.target); solveArm(a); }
  requestRender();

  return {
    setTable,
    /** Termina ya todas las animaciones pendientes (p. ej. al pasar a la vista 2D). */
    dispose() {
      disposed = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      scene.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      for (const d of disposables) d.dispose?.();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
};
