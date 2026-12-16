// Props generados en canvas (sin assets): pergamino y puerta de madera con herrajes. Se dibujan a RES× como el fondo.
import { RES } from './levels';

export const SCROLL_W = 34;
export const SCROLL_H = 26;
export const DOOR_W = 40;
export const DOOR_H = 160;
export const SPIKES_W = 40; // franja de púas finas y oscuras
export const SPIKES_H = 18; // a ras de suelo: franja baja que se salta de un paso
export const CP_W = 40; // punto de control: poste con bandera
export const CP_H = 64;

const OUT = '#3b1d0e';

const canvasTex = (scene, key, w, h, draw) => {
  const tex = scene.textures.createCanvas(key, w * RES, h * RES);
  const ctx = tex.getContext();
  ctx.scale(RES, RES);
  ctx.lineJoin = 'round';
  draw(ctx);
  tex.refresh();
};

const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

export const makeProps = (scene) => {
  // Pergamino enrollado con cinta roja.
  canvasTex(scene, 'scroll', SCROLL_W, SCROLL_H, (ctx) => {
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUT;
    ctx.fillStyle = '#f0d890';
    rr(ctx, 6, 3, SCROLL_W - 12, SCROLL_H - 6, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#d9b86a';
    [[3, 8], [3, SCROLL_H - 8]].forEach(([, y]) => ctx.fillRect(9, y, SCROLL_W - 18, 1.5));
    [3, SCROLL_W - 9].forEach((x) => { // rollos de los extremos
      ctx.fillStyle = '#e4c878';
      rr(ctx, x, 1, 6, SCROLL_H - 2, 3); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle = '#b32a1e'; // cinta
    ctx.fillRect(SCROLL_W / 2 - 3, 3, 6, SCROLL_H - 6);
    ctx.strokeRect(SCROLL_W / 2 - 3, 3, 6, SCROLL_H - 6);
  });

  // Pinchos: púas finas y oscuras que salen del suelo (como las de referencia), a ras de tierra.
  canvasTex(scene, 'spikesHot', SPIKES_W, SPIKES_H, (ctx) => {
    const base = SPIKES_H - 2;
    ctx.fillStyle = '#4a2a14'; // franja de tierra donde nacen
    ctx.fillRect(0, base, SPIKES_W, 2);
    // Varias púas de distinta altura y ligera inclinación.
    [[3, 13, -1.5], [10, 18, 1], [17, 10, -2], [23, 17, 1.5], [30, 12, -1], [36, 15, 1.5]].forEach(([x, h, lean]) => {
      const top = base - h;
      ctx.beginPath();
      ctx.moveTo(x - 3, base);
      ctx.quadraticCurveTo(x + lean * 0.4, base - h * 0.5, x + lean, top);
      ctx.quadraticCurveTo(x + lean * 0.4 + 2.2, base - h * 0.5, x + 3, base);
      ctx.closePath();
      ctx.fillStyle = '#3a2116';
      ctx.fill();
      ctx.strokeStyle = '#1a0d07';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = '#8a5a34'; // filo de luz
      ctx.beginPath(); ctx.moveTo(x - 1, base - 1); ctx.lineTo(x + lean, top + 2); ctx.stroke();
    });
  });

  // Puerta: tablones, dos bandas de hierro y cerradura.
  canvasTex(scene, 'door', DOOR_W, DOOR_H, (ctx) => {
    ctx.lineWidth = 2;
    ctx.strokeStyle = OUT;
    ctx.fillStyle = '#8a5428';
    rr(ctx, 1, 1, DOOR_W - 2, DOOR_H - 2, 4); ctx.fill();
    ctx.fillStyle = '#a56a35';
    [0, 1, 2].forEach((i) => ctx.fillRect(3 + i * 12, 3, 10, DOOR_H - 6));
    ctx.lineWidth = 1;
    [1, 2].forEach((i) => { ctx.beginPath(); ctx.moveTo(1 + i * 12.5, 3); ctx.lineTo(1 + i * 12.5, DOOR_H - 3); ctx.stroke(); });
    ctx.lineWidth = 2;
    ctx.fillStyle = '#4b4b55';
    [22, DOOR_H - 34].forEach((y) => { ctx.fillRect(1, y, DOOR_W - 2, 10); ctx.strokeRect(1, y, DOOR_W - 2, 10); });
    ctx.fillStyle = '#c9a43a'; // placa y ojo de la cerradura
    rr(ctx, DOOR_W / 2 - 8, DOOR_H / 2 - 12, 16, 24, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = OUT;
    ctx.beginPath(); ctx.arc(DOOR_W / 2, DOOR_H / 2 - 3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(DOOR_W / 2 - 1.5, DOOR_H / 2 - 3, 3, 9);
    ctx.strokeStyle = OUT;
    rr(ctx, 1, 1, DOOR_W - 2, DOOR_H - 2, 4); ctx.stroke();
  });
  // Punto de control: poste de madera con bandera gris (sin activar) o dorada (activado).
  for (const [key, flag, cloth] of [['cpOff', '#8a8a8a', '#5c5c5c'], ['cpOn', '#ffd84a', '#d6294f']]) {
    canvasTex(scene, key, CP_W, CP_H, (ctx) => {
      ctx.lineWidth = 2;
      ctx.strokeStyle = OUT;
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(CP_W / 2 - 3, 8, 6, CP_H - 8); ctx.strokeRect(CP_W / 2 - 3, 8, 6, CP_H - 8);
      ctx.fillStyle = flag;
      ctx.beginPath(); ctx.moveTo(CP_W / 2 + 3, 10); ctx.lineTo(CP_W - 4, 18); ctx.lineTo(CP_W / 2 + 3, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = cloth;
      ctx.fillRect(CP_W / 2 - 9, CP_H - 6, 18, 6); ctx.strokeRect(CP_W / 2 - 9, CP_H - 6, 18, 6);
    });
  }
};
