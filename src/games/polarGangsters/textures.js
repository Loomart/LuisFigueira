// Texturas generadas por código (en el sheet no hay tiles limpios).
// Se dibujan en canvas 2D, que funciona igual en cualquier versión de Phaser.
const canvasTexture = (scene, key, w, h, draw) => {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  draw(tex.getContext(), w, h);
  tex.refresh();
};

export const makeTextures = (scene, tile, viewW, viewH) => {
  canvasTexture(scene, 'tile', tile, tile, (ctx, w, h) => {
    ctx.fillStyle = '#1f7a8c'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#17667a'; ctx.fillRect(0, h * 0.55, w, h * 0.45);
    ctx.fillStyle = '#2a9d8f'; ctx.fillRect(4, h * 0.3, 6, 6); ctx.fillRect(w - 14, h * 0.7, 8, 5);
    ctx.fillStyle = '#e8fff4'; ctx.fillRect(0, 0, w, 10);
    ctx.beginPath(); // gotas de nieve
    ctx.arc(8, 10, 5, 0, Math.PI); ctx.arc(22, 10, 7, 0, Math.PI); ctx.arc(34, 10, 4, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#0d3b56'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, w - 2, h - 2);
  });

  canvasTexture(scene, 'bg', viewW, viewH, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0d3b56'); g.addColorStop(0.55, '#2a9d8f'); g.addColorStop(1, '#bdeedd');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });

  canvasTexture(scene, 'hills', 400, 180, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(232,255,244,0.28)';
    [[0, 120], [90, 70], [200, 110], [290, 60], [400, 120]].forEach(([x, peak], i, a) => {
      if (i === 0) return;
      const [px] = a[i - 1];
      ctx.beginPath(); ctx.moveTo(px, h); ctx.lineTo((px + x) / 2, h - peak); ctx.lineTo(x, h); ctx.fill();
    });
  });

  // Cronómetro del HUD (la hoja no trae reloj): mismo estilo que la llave y las monedas (dorado con sombra).
  canvasTexture(scene, 'hudClock', 64, 64, (ctx) => {
    ctx.fillStyle = '#e0a21a'; ctx.beginPath(); ctx.arc(32, 36, 25, 0, Math.PI * 2); ctx.fill(); // sombra
    ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(32, 34, 25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d2'; ctx.beginPath(); ctx.arc(32, 34, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(27, 4, 10, 7); ctx.fillRect(24, 2, 16, 4); // botón superior
    ctx.strokeStyle = '#0b2f4b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(32, 34); ctx.lineTo(32, 22); ctx.moveTo(32, 34); ctx.lineTo(41, 39); ctx.stroke();
  });

  canvasTexture(scene, 'flake', 8, 8, (ctx) => {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4, 4, 3, 0, Math.PI * 2); ctx.fill();
  });
};
