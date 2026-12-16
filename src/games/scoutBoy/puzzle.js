// Paneles del puzle: leer el pergamino y marcar el código en la cerradura de la puerta.
import { VIEW_W, VIEW_H, RES } from './levels';
import { FONT } from './scenes/Menu';
import { play as sfx } from './sfx';

const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
const INK = '#4a2210';

/** Base común: panel fijo a la cámara + gestión de teclado. Devuelve { add, close }. */
const panel = (scene, w, h, fill, keyHandler, onClose) => {
  const objs = [];
  const add = (o) => { o.setScrollFactor(0).setDepth(400); objs.push(o); return o; };
  add(scene.add.rectangle(CX, CY, VIEW_W, VIEW_H, 0x000000, 0.55));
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
  return { add, close, objs };
};

/** Pergamino: texto en un papel; se cierra con Enter/Esc/Espacio o tocando. */
export const openScroll = (scene, text, closeLabel, onClose) => {
  const h = {};
  const p = panel(scene, 500, 270, 0xf0d890, h, onClose);
  p.add(scene.add.image(CX, CY - 116, 'scroll').setScale(1.1 / RES));
  p.add(scene.add.text(CX, CY + 2, text, { ...FONT, fontStyle: 'normal', fontSize: '17px', color: INK, align: 'center', wordWrap: { width: 450 }, lineSpacing: 6 }).setOrigin(0.5));
  p.add(scene.add.text(CX, CY + 108, closeLabel, { ...FONT, fontSize: '13px', color: '#7a4a22' }).setOrigin(0.5));
  const hit = p.add(scene.add.rectangle(CX, CY, VIEW_W, VIEW_H, 0x000000, 0.001).setInteractive());
  hit.on('pointerup', () => p.close());
  h.fn = (e) => { if (['Enter', 'Escape', 'Space'].includes(e.code)) p.close(); };
  return p;
};

/** Cerradura de `code.length` ruedas. Resuelve con onClose(true) si se acierta, onClose(false) si se cierra. */
export const openLock = (scene, code, tx, onClose) => {
  const n = code.length;
  const digits = Array(n).fill(0);
  let sel = 0;
  const h = {};
  const p = panel(scene, 100 + n * 90, 280, 0x6b3a1c, h, onClose);
  const cream = { ...FONT, color: '#ffe9a8', stroke: INK };
  p.add(scene.add.text(CX, CY - 108, tx.lockTitle, { ...cream, fontSize: '22px', strokeThickness: 5 }).setOrigin(0.5));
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
  p.add(scene.add.text(CX, CY + 96, tx.open, { ...FONT, fontSize: '20px', color: '#ffe9a8', backgroundColor: '#2a1408', padding: { x: 16, y: 6 } })
    .setOrigin(0.5).setInteractive({ useHandCursor: true })).on('pointerup', tryCode);
  p.add(scene.add.text(CX + (100 + n * 90) / 2 - 14, CY - 134 + 12, '✕', { ...cream, fontSize: '22px' }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true })).on('pointerup', () => p.close(false));
  h.fn = (e) => {
    if (e.code === 'Escape') p.close(false);
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') tryCode();
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') { sel = (sel + n - 1) % n; paint(); }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { sel = (sel + 1) % n; paint(); }
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') change(1);
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') change(-1);
    else if (/^(Digit|Numpad)\d$/.test(e.code)) { digits[sel] = Number(e.code.slice(-1)); sel = Math.min(n - 1, sel + 1); msg.setText(''); paint(); }
  };
  paint();
  return p;
};
