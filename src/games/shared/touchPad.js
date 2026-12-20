import Phaser from 'phaser';

/**
 * Mando táctil común de los juegos de plataformas (Scout Boy y Polar Gangsters: Aventura), estilo mando de consola:
 * un **stick virtual** fijo abajo a la izquierda (el pomo sigue al pulgar en cualquier dirección, con zona muerta)
 * y **botones redondos** abajo a la derecha, con un fotograma del personaje como icono (no depende de la fuente
 * de emojis del dispositivo, que fallaba en algunos sistemas).
 *
 * Solo se crea con puntero «grueso» (móvil/tablet); en escritorio devuelve null.
 * Todo va en coordenadas lógicas de la vista: si el lienzo se dibuja a otra resolución, pasa `res` y los punteros
 * se dividen por ella.
 *
 * Uso: `const pad = createTouchPad(scene, { viewH, res, font, buttons: [...] })` y, en cada `update`,
 * `this.touch = pad.read(time)`. Cada botón es `{ x, y, r, flag, icon, onPress? }`; `onPress(time)` se llama una vez
 * por pulsación: en el mismo `pointerdown` (un toque rápido dura menos que un frame y, mirando solo el estado,
 * se perdía) y también si un dedo ya apoyado se desliza encima.
 */
const STICK = { x: 108, base: 64, fromBottom: 96 };

export function createTouchPad(scene, { viewH, res = 1, font = {}, buttons }) {
  if (!window.matchMedia?.('(pointer: coarse)').matches) return null;
  const fixed = (o, d) => o.setScrollFactor(0).setDepth(d);
  const sx = STICK.x;
  const sy = viewH - STICK.fromBottom;
  const base = STICK.base;
  fixed(scene.add.circle(sx, sy, base, 0x000000, 0.28).setStrokeStyle(4, 0xffffff, 0.6), 200);
  fixed(scene.add.circle(sx, sy, base * 0.62).setStrokeStyle(2, 0xffffff, 0.28), 200);
  // Marcas de la cruceta (solo orientativas).
  [['▲', 0, -1], ['▼', 0, 1], ['◀', -1, 0], ['▶', 1, 0]].forEach(([g, dx, dy]) => {
    fixed(scene.add.text(sx + dx * base * 0.8, sy + dy * base * 0.8, g, { ...font, fontSize: '14px', color: '#fff' }).setOrigin(0.5).setAlpha(0.55), 201);
  });
  const knob = fixed(scene.add.circle(sx, sy, 30, 0xffffff, 0.55).setStrokeStyle(3, 0xffffff, 0.95), 202);
  const stick = { x: sx, y: sy, travel: base * 0.8, zone: base * 1.7, pid: null };

  const btns = buttons.map((bt) => {
    const src = scene.textures.get(bt.icon).getSourceImage();
    return {
      ...bt,
      circle: fixed(scene.add.circle(bt.x, bt.y, bt.r, 0xffffff, 0.25).setStrokeStyle(3, 0xffffff, 0.6), 200),
      image: fixed(scene.add.image(bt.x, bt.y + bt.r * 0.08, bt.icon).setScale((bt.r * 1.35) / src.height).setAlpha(0.95), 201),
    };
  });
  const empty = () => Object.fromEntries(['left', 'right', 'up', 'down', ...btns.map((b) => b.flag)].map((f) => [f, false]));
  let state = empty();
  const pressedAt = {}; // flag → instante del último onPress (evita contar dos veces el mismo toque)
  const lx = (p) => p.x / res;
  const ly = (p) => p.y / res;
  const onButton = (p, b) => Phaser.Math.Distance.Between(lx(p), ly(p), b.x, b.y) <= b.r + 10;
  const press = (b, time) => { pressedAt[b.flag] = time; b.onPress?.(time); };

  const onDown = (p) => {
    if (Phaser.Math.Distance.Between(lx(p), ly(p), stick.x, stick.y) <= stick.zone) return;
    btns.forEach((b) => { if (onButton(p, b)) press(b, scene.time.now); });
  };
  scene.input.on('pointerdown', onDown);
  scene.events.once('shutdown', () => scene.input.off('pointerdown', onDown));

  return {
    /** Lee los dedos: uno «agarra» el stick al tocar dentro de su zona y lo conserva hasta soltar; los demás pulsan botones. */
    read(time) {
      const t = empty();
      const ptrs = scene.input.manager.pointers;
      let ptr = stick.pid === null ? null : ptrs.find((q) => q.id === stick.pid && q.isDown);
      if (!ptr) {
        stick.pid = null;
        ptr = ptrs.find((q) => q.isDown && Phaser.Math.Distance.Between(lx(q), ly(q), stick.x, stick.y) <= stick.zone) || null;
        if (ptr) stick.pid = ptr.id;
      }
      let nx = 0;
      let ny = 0;
      if (ptr) {
        const dx = lx(ptr) - stick.x;
        const dy = ly(ptr) - stick.y;
        const len = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, len / stick.travel) / len; // vector acotado al radio de recorrido
        nx = dx * k;
        ny = dy * k;
        t.left = nx < -0.35;
        t.right = nx > 0.35;
        t.up = ny < -0.5;
        t.down = ny > 0.5;
      }
      knob.setPosition(stick.x + nx * stick.travel, stick.y + ny * stick.travel).setFillStyle(0xffffff, ptr ? 0.8 : 0.55);

      ptrs.forEach((q) => {
        if (!q.isDown || q.id === stick.pid) return;
        btns.forEach((b) => { if (onButton(q, b)) t[b.flag] = true; });
      });
      // Flanco por deslizamiento: el dedo entra en el botón sin un pointerdown nuevo.
      btns.forEach((b) => {
        if (t[b.flag] && !state[b.flag] && time - (pressedAt[b.flag] ?? -1e9) > 100) press(b, time);
        b.circle.setFillStyle(0xffffff, t[b.flag] ? 0.55 : 0.25);
      });
      state = t;
      return t;
    },
    /** Suelta todo (al reanudar desde el menú no deben quedar botones «pegados»). */
    reset() { state = empty(); stick.pid = null; return state; },
  };
}
