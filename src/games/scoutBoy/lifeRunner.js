// Corredor de vida: un corazón que huye del scout. Se mueve por el suelo y NUNCA cae al abismo: no entra en huecos,
// no pisa espinas ni choca con muros, y si está acorralado se queda quieto (el scout tiene que ir a por él).
import { TILE } from './levels';

const FLEE_R = 260; // a esta distancia horizontal empieza a huir (en el mismo nivel)
const FLEE_MS = 1600; // una vez asustado, sigue huyendo este rato aunque el scout se aleje (para poder perseguirlo)
const SPEED = 150; // px lógicos por segundo
const HALF = 14; // medio ancho del corazón para mirar el terreno delante
const LIFT = 22; // altura del centro sobre los pies
const SCALE = 0.22; // la imagen mide 200 px → ~44 px lógicos

export default class LifeRunners {
  /**
   * `solid(c, r)` y `hazard(c, r)`: consultas al mapa (Level). `onCollect()`: lo llama el scout al tocarlo.
   */
  constructor(scene, { solid, hazard, onCollect }) {
    this.scene = scene;
    this.solid = solid;
    this.hazard = hazard;
    this.onCollect = onCollect;
    this.list = [];
  }

  /** Corredor sobre los pies (x, feet). */
  add(x, feet) {
    const spr = this.scene.add.image(x, feet - LIFT, 'heartCreature').setScale(SCALE).setDepth(6);
    this.list.push({ spr, x, feet, dir: -1, fleeUntil: 0 });
  }

  update(time, body, dt) {
    this.list.slice().forEach((e) => {
      const dx = e.spr.x - body.center.x;
      const near = Math.abs(dx) < FLEE_R && Math.abs(body.bottom - e.feet) < TILE;
      if (near) {
        e.dir = dx >= 0 ? 1 : -1; // huye en sentido contrario al scout
        e.fleeUntil = time + FLEE_MS;
      }
      let vx = 0;
      if (time < e.fleeUntil) {
        const ahead = e.spr.x + e.dir * (HALF + 6);
        const c = Math.floor(ahead / TILE);
        const feetRow = Math.floor((e.feet + 2) / TILE); // fila que pisan los pies
        const ground = this.solid(c, feetRow); // hay suelo delante
        const wall = this.solid(c, feetRow - 1) || this.hazard(c, feetRow - 1); // muro o espinas a la altura del cuerpo
        if (ground && !wall) vx = e.dir * SPEED;
      }
      e.spr.x += vx * dt;
      e.spr.y = e.feet - LIFT + (vx ? Math.sin(time / 80) * 2.5 : 0); // pequeño rebote al correr
      e.spr.setFlipX(e.dir > 0);
      // Recogida: solape con el cuerpo del scout.
      if (Math.abs(e.spr.x - body.center.x) < HALF + body.width / 2 && body.bottom > e.spr.y - 26 && body.top < e.spr.y + 26) {
        e.spr.destroy();
        this.list.splice(this.list.indexOf(e), 1);
        this.onCollect();
      }
    });
  }
}
