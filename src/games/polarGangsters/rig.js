// Animación "de títere" de los pingüinos. La hoja de sprites trae cada personaje como una sola imagen,
// así que se trocea en tiempo de ejecución (canvas) en: cuerpo, ala izquierda/derecha y pie izquierdo/derecho,
// y se mueven por separado (andar con bamboleo, aleteo al saltar, respiración en reposo, estirar/aplastar).
// Las regiones son fracciones [x0, y0, x1, y1] de la imagen y se ajustaron a ojo para cada pingüino.

const WING_LEFT = [0, 0.5, 0.14, 0.74];
const WING_RIGHT = [0.86, 0.5, 1, 0.74];
const FEET_Y = 0.85;

const REGIONS = {
  default: { wl: WING_LEFT, wr: WING_RIGHT, feetY: FEET_Y },
  p3: { wl: [0, 0.5, 0.15, 0.74], wr: [0.85, 0.52, 1, 0.76], feetY: 0.86 },
  p5: { wl: null, wr: [0.87, 0.48, 1, 0.68], feetY: 0.82 }, // la trenza ocupa el lado izquierdo
  p6: { wl: null, wr: null, feetY: 0.82 }, // coletas y falda: solo animamos los pies
};

const part = (scene, key, src, w, h, rect) => {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  const [x0, y0, x1, y1] = rect;
  const sx = Math.round(x0 * w);
  const sy = Math.round(y0 * h);
  const sw = Math.round((x1 - x0) * w);
  const sh = Math.round((y1 - y0) * h);
  ctx.drawImage(src, sx, sy, sw, sh, sx, sy, sw, sh);
  t.refresh();
  return key;
};

const body = (scene, key, src, w, h, holes) => {
  if (scene.textures.exists(key)) return key;
  const t = scene.textures.createCanvas(key, w, h);
  const ctx = t.getContext();
  ctx.drawImage(src, 0, 0);
  holes.forEach(([x0, y0, x1, y1]) => ctx.clearRect(Math.round(x0 * w), Math.round(y0 * h), Math.round((x1 - x0) * w), Math.round((y1 - y0) * h)));
  t.refresh();
  return key;
};

const lerp = (a, b, k) => a + (b - a) * k;

export class PenguinRig {
  /** `hero`: clave del sprite (p1..p6) · `height`: alto en pantalla · `depth`: profundidad de dibujo. */
  constructor(scene, hero, height, depth = 5) {
    const src = scene.textures.get(hero).getSourceImage();
    const w = src.width;
    const h = src.height;
    const cfg = REGIONS[hero] || REGIONS.default;
    this.scale = height / h;
    this.phase = 0;
    this.wasAir = false;
    this.landT = 0;
    this.angle = 0;
    this.sx = 1;
    this.sy = 1;
    this.wa = [2, -2]; // ángulos suavizados de las alas
    this.reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const feetL = [0, cfg.feetY, 0.5, 1];
    const feetR = [0.5, cfg.feetY, 1, 1];
    // El cuerpo se queda ENTERO: las alas y los pies sueltos se dibujan encima. Si se les hacía un hueco,
    // al moverlos se veía el fondo a través del pingüino (efecto fantasma).
    const holes = [];
    this.c = scene.add.container(0, 0).setDepth(depth);

    const add = (key, pivot) => {
      // pivot en px de la textura (x, y); por defecto el centro (sin rotación especial).
      const [px, py] = pivot || [w / 2, h / 2];
      const img = scene.add.image(px - w / 2, py - h / 2, key).setOrigin(px / w, py / h);
      this.c.add(img);
      return img;
    };

    this.base = { w, h };
    this.parts = [];
    this.body = add(body(scene, `${hero}_body`, src, w, h, holes));
    this.parts.push(this.body);
    this.wl = cfg.wl ? add(part(scene, `${hero}_wl`, src, w, h, cfg.wl), [cfg.wl[2] * w, cfg.wl[1] * h]) : null; // pivote: hombro
    this.wr = cfg.wr ? add(part(scene, `${hero}_wr`, src, w, h, cfg.wr), [cfg.wr[0] * w, cfg.wr[1] * h]) : null;
    this.fl = add(part(scene, `${hero}_fl`, src, w, h, feetL));
    this.fr = add(part(scene, `${hero}_fr`, src, w, h, feetR));
    [this.wl, this.wr, this.fl, this.fr].forEach((p) => p && this.parts.push(p));
    this.c.setScale(this.scale);
  }

  setTint(color) { this.parts.forEach((p) => p.setTint(color)); }

  clearTint() { this.parts.forEach((p) => p.clearTint()); }

  setVisible(v) { this.c.setVisible(v); }

  /** Sigue al sprite físico y anima según su movimiento. */
  update(delta, sprite) {
    const body = sprite.body;
    const onGround = body.blocked.down;
    const vx = body.velocity.x;
    const vy = body.velocity.y;
    const moving = onGround && Math.abs(vx) > 30;
    const dt = delta / 1000;
    const k = this.scale;
    const motion = this.reduced ? 0.35 : 1;

    if (moving) this.phase += dt * 12;
    if (this.wasAir && onGround) this.landT = 1;
    this.wasAir = !onGround;
    this.landT = Math.max(0, this.landT - dt * 7);
    const s = Math.sin(this.phase);
    const breathe = Math.sin(performance.now() / 330);

    // Cuerpo: bamboleo y rebote al andar; respiración parado; estirado al saltar y aplastado al aterrizar.
    const tilt = moving ? s * 6 * motion : 0;
    this.angle = lerp(this.angle, tilt, Math.min(1, dt * 18));
    let sx = 1;
    let sy = 1;
    if (!onGround) { sy = vy < 0 ? 1.1 : 1.04; sx = vy < 0 ? 0.93 : 0.97; }
    else if (!moving) { sy = 1 + 0.015 * breathe; sx = 1 - 0.01 * breathe; }
    sy -= 0.13 * this.landT; sx += 0.1 * this.landT;
    // Suavizado (sin saltos bruscos al cambiar de subida a bajada, que se veían como temblor).
    const kk = Math.min(1, dt * 16);
    this.sx = lerp(this.sx, sx, kk);
    this.sy = lerp(this.sy, sy, kk);
    sx = this.sx;
    sy = this.sy;
    const bob = moving ? -Math.abs(s) * 2.5 * motion : 0;

    this.c.setPosition(sprite.x, sprite.y + bob + (sprite.displayHeight * (1 - sy)) / 2);
    this.c.setScale(k * sx * (sprite.flipX ? -1 : 1), k * sy);
    this.c.setAngle(this.angle * (sprite.flipX ? -1 : 1));
    this.c.setAlpha(sprite.alpha);

    // Pies: se levantan alternándose al andar (en px de pantalla / escala = px de textura).
    const lift = 2.2 / k;
    this.fl.y = this.footBase(this.fl) - (moving ? Math.max(0, s) * lift * motion : 0);
    this.fr.y = this.footBase(this.fr) - (moving ? Math.max(0, -s) * lift * motion : 0);
    this.fl.angle = moving ? Math.max(0, s) * -5 * motion : 0;
    this.fr.angle = moving ? Math.max(0, -s) * 5 * motion : 0;

    // Alas: se abren al andar, suben al saltar y se mueven despacio al respirar.
    let wl;
    let wr;
    if (!onGround) {
      const flutter = Math.sin(performance.now() / 130) * 3 * motion;
      const up = vy < 0 ? 14 : 8;
      wl = up + flutter;
      wr = -(up + flutter);
    } else if (moving) {
      wl = 3 + Math.max(0, s) * 6 * motion;
      wr = -(3 + Math.max(0, -s) * 6 * motion);
    } else {
      wl = 1 + breathe * 2;
      wr = -(1 - breathe * 2);
    }
    const wk = Math.min(1, dt * 14);
    this.wa[0] = lerp(this.wa[0], wl, wk);
    this.wa[1] = lerp(this.wa[1], wr, wk);
    if (this.wl) this.wl.angle = this.wa[0];
    if (this.wr) this.wr.angle = this.wa[1];
  }

  footBase(img) {
    // Los pies parten de su posición original (origen = centro de la textura).
    if (img.baseY === undefined) img.baseY = img.y;
    return img.baseY;
  }

  destroy() { this.c.destroy(); }
}
