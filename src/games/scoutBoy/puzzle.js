// Paneles del puzle: leer el pergamino y marcar el código en la cerradura de la puerta.
import { VIEW_W, VIEW_H, RES } from './levels';
import { FONT } from './scenes/Menu';
import { play as sfx } from './sfx';

const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
const INK = '#4a2210';
const INK_HEX = 0x4a2210;

/** Base común: panel fijo a la cámara + gestión de teclado. Devuelve { add, close }. */
const panel = (scene, w, h, fill, keyHandler, onClose) => {
  const objs = [];
  const add = (o) => { o.setScrollFactor(0).setDepth(400); objs.push(o); return o; };
  // Fondo interactivo (sin acción): tapa los botones de debajo (ajustes, casa) mientras el panel está abierto.
  add(scene.add.rectangle(CX, CY, VIEW_W, VIEW_H, 0x000000, 0.55).setInteractive());
  add(scene.add.rectangle(CX, CY, w, h, fill, 1).setStrokeStyle(4, 0x4a2210, 1));
  let closed = false;
  const onKey = (e) => keyHandler.fn(e); // el manejador se asigna después de crear el panel
  const close = (result) => {
    if (closed) return;
    closed = true;
    scene.input.keyboard.off('keydown', onKey);
    objs.forEach((o) => o.destroy());
    onClose(result);
  };
  scene.input.keyboard.on('keydown', onKey);
  return { add, close, objs, scene };
};

/**
 * Botón que solo reacciona a una pulsación que *empieza* sobre él (pointerdown + pointerup).
 * Así, levantar el pulgar del stick al llegar al pergamino no cierra el panel (en móvil se cerraba solo).
 */
const pressable = (obj, onPress) => {
  let armedBy = null; // id del dedo/puntero que empezó la pulsación (con multitoque, otro dedo no la completa)
  obj.setInteractive({ useHandCursor: true })
    .on('pointerdown', (ptr) => { armedBy = ptr.id; })
    .on('pointerout', (ptr) => { if (ptr.id === armedBy) armedBy = null; })
    .on('pointerup', (ptr) => { if (ptr.id === armedBy) { armedBy = null; onPress(); } });
  return obj;
};

/** Botón redondo de cerrar (aspa dibujada, sin depender de la fuente) con zona táctil grande. */
const closeX = (p, x, y, onPress) => {
  const r = 20;
  const g = p.add(p.scene.add.graphics());
  g.fillStyle(0x2a1408, 1).fillCircle(x, y, r).lineStyle(3, 0xffe9a8, 1).strokeCircle(x, y, r);
  g.lineStyle(4, 0xffe9a8, 1).beginPath()
    .moveTo(x - 8, y - 8).lineTo(x + 8, y + 8).moveTo(x + 8, y - 8).lineTo(x - 8, y + 8).strokePath();
  pressable(p.add(p.scene.add.zone(x, y, 56, 56)), onPress); // 56 u ≈ 50 px en un móvil horizontal
};

/**
 * Texto de una adivinanza generada (`level.riddle`, ver RIDDLES en levels.js) con las plantillas de `tx.riddle`:
 * %n nº de cifras, %o «la primera…», %a/%b objetos.
 */
export const riddleText = (clues, t) => {
  const lines = clues.map(([op, a, b], i) => t[op].replace('%o', t.ords[i]).replace('%a', t.things[a]).replace('%b', t.things[b] ?? ''));
  return [t.intro.replace('%n', clues.length), '', ...lines, '', t.outro].join('\n');
};

/** Pergamino: queda abierto hasta pulsar «Cerrar» o el aspa, o Enter/Esc/Espacio. */
export const openScroll = (scene, text, closeLabel, onClose) => {
  const h = {};
  const W = 500;
  const H = 320;
  const p = panel(scene, W, H, 0xf0d890, h, onClose);
  p.add(scene.add.image(CX, CY - 140, 'scroll').setScale(1.1 / RES));
  const body = p.add(scene.add.text(CX, CY - 12, text, { ...FONT, fontStyle: 'normal', fontSize: '17px', color: INK, align: 'center', wordWrap: { width: 440 }, lineSpacing: 6 }).setOrigin(0.5));
  if (body.height > 190) body.setFontSize('15px').setLineSpacing(3); // adivinanzas largas (4 cifras): que quepan sobre el botón
  // Botón grande «Cerrar» abajo (fácil de tocar) y aspa en la esquina.
  const by = CY + H / 2 - 40;
  const btn = p.add(scene.add.rectangle(CX, by, 190, 52, 0x6b3a1c, 1).setStrokeStyle(3, INK_HEX, 1));
  p.add(scene.add.text(CX, by, closeLabel, { ...FONT, fontSize: '22px', color: '#ffe9a8' }).setOrigin(0.5));
  pressable(btn, () => p.close());
  btn.on('pointerover', () => btn.setFillStyle(0x8a4c24)).on('pointerout', () => btn.setFillStyle(0x6b3a1c));
  closeX(p, CX + W / 2 - 26, CY - H / 2 + 26, () => p.close());
  h.fn = (e) => { if (!e.repeat && ['Enter', 'NumpadEnter', 'Escape', 'Space'].includes(e.code)) p.close(); };
  return p;
};

/** Cerradura de `code.length` ruedas. Resuelve con onClose(true) si se acierta, onClose(false) si se cierra. */
export const openLock = (scene, code, tx, onClose, title = tx.lockTitle) => {
  const n = code.length;
  const digits = Array(n).fill(0);
  let sel = 0;
  const h = {};
  const p = panel(scene, 100 + n * 90, 280, 0x6b3a1c, h, onClose);
  const cream = { ...FONT, color: '#ffe9a8', stroke: INK };
  p.add(scene.add.text(CX, CY - 108, title, { ...cream, fontSize: '22px', strokeThickness: 5 }).setOrigin(0.5));
  const msg = p.add(scene.add.text(CX, CY + 54, '', { ...cream, fontSize: '16px', strokeThickness: 3 }).setOrigin(0.5));
  const xs = digits.map((_, i) => CX + (i - (n - 1) / 2) * 80);
  const cursor = p.add(scene.add.rectangle(xs[0], CY - 20, 62, 78, 0xffe9a8, 0.18).setStrokeStyle(2, 0xffe9a8, 0.8));
  const nums = xs.map((x, i) => {
    p.add(scene.add.rectangle(x, CY - 20, 54, 64, 0x2a1408, 1).setStrokeStyle(2, 0xc9a43a, 1));
    const arrow = (dy, glyph, d) => p.add(scene.add.text(x, CY - 20 + dy, glyph, { ...cream, fontSize: '26px' }).setOrigin(0.5).setInteractive({ useHandCursor: true }))
      .on('pointerup', () => { sel = i; change(d); });
    arrow(-52, '▲', 1);
    arrow(52, '▼', -1);
    return p.add(scene.add.text(x, CY - 20, '0', { ...cream, fontSize: '42px', strokeThickness: 4 }).setOrigin(0.5)
      .setInteractive({ useHandCursor: true })).on('pointerup', () => { sel = i; paint(); });
  });
  const paint = () => {
    nums.forEach((t, i) => t.setText(String(digits[i])));
    cursor.setX(xs[sel]);
  };
  const change = (d) => { digits[sel] = (digits[sel] + d + 10) % 10; msg.setText(''); paint(); sfx('lockClick'); };
  const tryCode = () => {
    if (digits.join('') === code) { sfx('lockOk'); msg.setText(tx.unlocked).setColor('#9be07a'); scene.time.delayedCall(450, () => p.close(true)); return; }
    sfx('lockBad');
    msg.setText(tx.locked).setColor('#ff9a7a');
    scene.tweens.add({ targets: [...nums, cursor], x: '+=6', duration: 45, yoyo: true, repeat: 3, onComplete: paint });
  };
  pressable(p.add(scene.add.text(CX, CY + 96, tx.open, { ...FONT, fontSize: '20px', color: '#ffe9a8', backgroundColor: '#2a1408', padding: { x: 16, y: 6 } })
    .setOrigin(0.5)), tryCode);
  closeX(p, CX + (100 + n * 90) / 2 - 26, CY - 140 + 26, () => p.close(false));
  h.fn = (e) => {
    const ok = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space'; // Espacio = botón A del mando
    if (e.repeat && ok) return;
    if (e.code === 'Escape') p.close(false);
    else if (ok) tryCode();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { sel = (sel + n - 1) % n; paint(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { sel = (sel + 1) % n; paint(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') change(1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') change(-1);
    else if (/^(Digit|Numpad)\d$/.test(e.code)) { digits[sel] = Number(e.code.slice(-1)); sel = Math.min(n - 1, sel + 1); msg.setText(''); paint(); }
  };
  paint();
  return p;
};
