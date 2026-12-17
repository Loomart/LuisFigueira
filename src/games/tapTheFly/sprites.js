// Dibujos de "Atrapa la mosca" en canvas (sin imágenes): moscas de dibujos animados,
// la mariquita, las manchas al aplastarlas y el fondo del jardín (día / noche).
// Todas las funciones dibujan centradas en (0, 0) con radio `r`; quien llama hace translate/scale.

export const FLY_TYPES = {
  // r: radio en unidades (1 unidad ≈ 1 px en un campo de 380 px). speed: unidades/s.
  fly: { r: 22, speed: 75, points: 10, body: '#3d4252', belly: '#5a6175', eyes: '#c2410c', splat: '#9ccc65' },
  fat: { r: 31, speed: 42, points: 20, hp: 2, body: '#6b4f3a', belly: '#8d6e55', eyes: '#b91c1c', splat: '#c5e1a5' },
  zippy: { r: 17, speed: 150, points: 30, body: '#0e7490', belly: '#22d3ee', eyes: '#7c2d12', splat: '#80deea' },
  golden: { r: 20, speed: 125, points: 50, body: '#d4a017', belly: '#fde047', eyes: '#92400e', splat: '#fde68a' },
  clock: { r: 16, speed: 105, points: 5, body: '#15803d', belly: '#4ade80', eyes: '#7c2d12', splat: '#bbf7d0' },
  ladybug: { r: 24, speed: 48, body: '#dc2626' },
};

const TAU = Math.PI * 2;

const ellipse = (ctx, x, y, rx, ry, rot = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
};

// Contorno claro u oscuro para que se vean sobre el fondo de día o de noche.
const outline = (ctx, dark, w) => {
  ctx.lineWidth = w;
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.9)' : 'rgba(20,24,36,0.85)';
  ctx.stroke();
};

const drawEyes = (ctx, r, color, { dizzy = false } = {}) => {
  // Ojos grandes y simpáticos, mirando hacia delante (derecha).
  [[0.42, -0.28], [0.72, -0.18]].forEach(([ex, ey]) => {
    ellipse(ctx, ex * r, ey * r, r * 0.27, r * 0.3);
    ctx.fillStyle = color;
    ctx.fill();
    if (dizzy) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = r * 0.06;
      ctx.beginPath();
      ctx.arc(ex * r, ey * r, r * 0.12, 0, Math.PI * 1.5);
      ctx.stroke();
    } else {
      ellipse(ctx, (ex + 0.07) * r, (ey - 0.1) * r, r * 0.09, r * 0.1);
      ctx.fillStyle = '#fff';
      ctx.fill();
    }
  });
};

const drawWings = (ctx, r, t, dark, tint = 'rgba(210,235,255,0.75)') => {
  // Aleteo: las alas se estiran y encogen muy rápido.
  const flap = 0.55 + 0.45 * Math.abs(Math.sin(t * 38));
  [[-0.25, -0.5, -0.5], [0.05, -0.55, -0.15]].forEach(([wx, wy, rot]) => {
    ctx.save();
    ctx.translate(wx * r, wy * r);
    ctx.rotate(rot);
    ctx.scale(1, flap);
    ellipse(ctx, 0, -r * 0.45, r * 0.32, r * 0.55);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.lineWidth = r * 0.05;
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.75)' : 'rgba(60,80,110,0.55)';
    ctx.stroke();
    ctx.restore();
  });
};

const drawLegs = (ctx, r, t, color) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = r * 0.07;
  ctx.lineCap = 'round';
  [-0.35, 0, 0.3].forEach((lx, i) => {
    const wiggle = Math.sin(t * 9 + i) * 0.08;
    ctx.beginPath();
    ctx.moveTo(lx * r, r * 0.35);
    ctx.lineTo((lx - 0.12 + wiggle) * r, r * 0.72);
    ctx.stroke();
  });
};

/** Una mosca vista de lado, mirando a la derecha. `hurt`: la gorda tras el primer toque. */
export function drawFly(ctx, kind, r, t, { dark = false, hurt = false } = {}) {
  const spec = FLY_TYPES[kind];
  drawLegs(ctx, r, t, dark ? '#e2e8f0' : '#1f2937');
  drawWings(ctx, r, t, dark, kind === 'golden' ? 'rgba(255,245,200,0.8)' : undefined);

  // Cuerpo (abdomen) y cabeza.
  ellipse(ctx, -r * 0.2, r * 0.05, r * 0.68, r * 0.5);
  if (kind === 'golden') {
    const g = ctx.createLinearGradient(-r, -r * 0.5, r * 0.4, r * 0.6);
    g.addColorStop(0, '#fff7c2');
    g.addColorStop(0.5, spec.body);
    g.addColorStop(1, '#a16207');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = spec.body;
  }
  ctx.fill();
  outline(ctx, dark, r * 0.07);

  // Rayas de la barriga.
  ctx.strokeStyle = spec.belly;
  ctx.lineWidth = r * 0.09;
  [-0.55, -0.3].forEach((sx) => {
    ctx.beginPath();
    ctx.arc(sx * r, r * 0.05, r * 0.42, -0.9, 0.9);
    ctx.stroke();
  });

  ellipse(ctx, r * 0.5, -r * 0.05, r * 0.42, r * 0.4);
  ctx.fillStyle = spec.body;
  ctx.fill();
  outline(ctx, dark, r * 0.07);
  drawEyes(ctx, r, spec.eyes, { dizzy: hurt });

  // Sonrisa.
  ctx.strokeStyle = dark ? '#f8fafc' : '#111827';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(r * 0.62, r * 0.1, r * 0.13, 0.2, Math.PI - 0.4);
  ctx.stroke();

  if (kind === 'clock') {
    // Un relojito en la espalda: esta da segundos extra.
    ctx.save();
    ctx.translate(-r * 0.25, -r * 0.1);
    ellipse(ctx, 0, 0, r * 0.36, r * 0.36);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = r * 0.08;
    ctx.strokeStyle = '#166534';
    ctx.stroke();
    ctx.lineWidth = r * 0.07;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r * 0.24);
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.16, 0);
    ctx.stroke();
    ctx.restore();
  }

  if (kind === 'golden') {
    // Destellos que giran alrededor.
    ctx.fillStyle = '#fff7c2';
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * TAU) / 3;
      drawSparkle(ctx, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * 0.22);
    }
  }
}

export function drawSparkle(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

/** Mariquita vista desde arriba, mirando a la derecha. `dizzy`: tras tocarla (solo se marea). */
export function drawLadybug(ctx, r, t, { dark = false, dizzy = false } = {}) {
  // Patitas.
  ctx.strokeStyle = dark ? '#e2e8f0' : '#111827';
  ctx.lineWidth = r * 0.08;
  ctx.lineCap = 'round';
  [-0.4, 0, 0.4].forEach((lx, i) => {
    const w = Math.sin(t * 10 + i) * 0.1;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(lx * r, side * r * 0.6);
      ctx.lineTo((lx + w) * r, side * r * 1.0);
      ctx.stroke();
    });
  });

  // Cabeza.
  ellipse(ctx, r * 0.78, 0, r * 0.38, r * 0.42);
  ctx.fillStyle = '#111827';
  ctx.fill();
  outline(ctx, dark, r * 0.06);
  // Ojitos y antenas.
  ctx.fillStyle = '#fff';
  [-0.17, 0.17].forEach((ey) => {
    ellipse(ctx, r * 0.95, ey * r, r * 0.09, r * 0.09);
    ctx.fill();
  });
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = r * 0.06;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(r * 1.0, side * r * 0.2);
    ctx.quadraticCurveTo(r * 1.3, side * r * 0.25, r * 1.35, side * r * 0.45);
    ctx.stroke();
  });

  // Caparazón rojo con puntos.
  ellipse(ctx, -r * 0.05, 0, r * 0.82, r * 0.78);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 0.9);
  g.addColorStop(0, '#f87171');
  g.addColorStop(1, '#dc2626');
  ctx.fillStyle = g;
  ctx.fill();
  outline(ctx, dark, r * 0.07);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.moveTo(r * 0.75, 0);
  ctx.lineTo(-r * 0.85, 0);
  ctx.stroke();
  ctx.fillStyle = '#111827';
  [[0.3, -0.4], [0.3, 0.4], [-0.25, -0.5], [-0.25, 0.5], [-0.55, -0.2], [-0.55, 0.2]].forEach(([sx, sy]) => {
    ellipse(ctx, sx * r, sy * r, r * 0.14, r * 0.14);
    ctx.fill();
  });
  // Brillo.
  ellipse(ctx, -r * 0.3, -r * 0.42, r * 0.22, r * 0.1, -0.4);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();

  if (dizzy) {
    // Estrellitas girando sobre la cabeza: solo se ha mareado.
    ctx.fillStyle = '#facc15';
    for (let i = 0; i < 3; i++) {
      const a = t * 6 + (i * TAU) / 3;
      drawSparkle(ctx, r * 0.6 + Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.5 - r * 0.2, r * 0.25);
    }
  }
}

/** Mancha simpática al aplastar una mosca: gotas redondeadas que se agrandan y desaparecen. */
export function drawSplat(ctx, r, p, color, seed) {
  const alpha = p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4;
  const grow = Math.min(1, p * 4);
  ctx.globalAlpha = Math.max(0, alpha) * 0.9;
  ctx.fillStyle = color;
  ellipse(ctx, 0, 0, r * 0.9 * grow, r * 0.75 * grow);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = seed + (i * TAU) / 7;
    const d = r * (0.9 + ((seed * 7 + i * 13) % 5) * 0.12) * grow;
    ellipse(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.22 * grow, r * 0.22 * grow);
    ctx.fill();
  }
  // Estrellitas que salen volando.
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) {
    const a = seed * 2 + (i * TAU) / 4;
    const d = r * (0.8 + p * 1.6);
    drawSparkle(ctx, Math.cos(a) * d, Math.sin(a) * d, r * 0.18 * (1 - p));
  }
  ctx.globalAlpha = 1;
}

/** Fondo del jardín, dibujado una vez por tamaño y tema en un canvas aparte. */
export function drawBackground(ctx, w, h, dark) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (dark) {
    sky.addColorStop(0, '#141b3d');
    sky.addColorStop(1, '#2f3d6b');
  } else {
    sky.addColorStop(0, '#9fdcff');
    sky.addColorStop(1, '#e6f7ff');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const u = Math.min(w, h) / 300;
  if (dark) {
    // Luna y estrellas.
    ctx.fillStyle = '#fef9c3';
    ellipse(ctx, w * 0.84, h * 0.14, 22 * u, 22 * u);
    ctx.fill();
    ctx.fillStyle = '#141b3d';
    ellipse(ctx, w * 0.84 + 9 * u, h * 0.14 - 5 * u, 19 * u, 19 * u);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    // Pseudoaleatorio con semilla fija: las estrellas no cambian de sitio al redimensionar.
    let seed = 7;
    const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 26; i++) {
      drawSparkle(ctx, next() * w, next() * h * 0.7, (1.5 + (i % 3)) * u);
    }
  } else {
    // Sol y nubes.
    ctx.fillStyle = '#fde047';
    ellipse(ctx, w * 0.85, h * 0.13, 24 * u, 24 * u);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    [[0.18, 0.12], [0.5, 0.22]].forEach(([cx, cy]) => {
      [[-14, 2, 12], [0, -4, 16], [15, 2, 12]].forEach(([dx, dy, rr]) => {
        ellipse(ctx, w * cx + dx * u, h * cy + dy * u, rr * u, rr * u * 0.8);
        ctx.fill();
      });
    });
  }

  // Hierba con flores abajo.
  const grassTop = h * 0.86;
  ctx.fillStyle = dark ? '#1f4d36' : '#7ccf6b';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, grassTop);
  for (let x = 0; x <= w; x += 12 * u) {
    ctx.quadraticCurveTo(x + 6 * u, grassTop - 10 * u, x + 12 * u, grassTop);
  }
  ctx.lineTo(w, h);
  ctx.fill();
  const petals = dark ? ['#c4b5fd', '#f9a8d4', '#fde68a'] : ['#f472b6', '#fb923c', '#facc15', '#a78bfa'];
  for (let i = 0; i < 7; i++) {
    const fx = ((i + 0.5) / 7) * w + ((i % 2) - 0.5) * 14 * u;
    const fy = grassTop + (6 + (i % 3) * 5) * u;
    ctx.fillStyle = petals[i % petals.length];
    for (let k = 0; k < 5; k++) {
      const a = (k * TAU) / 5;
      ellipse(ctx, fx + Math.cos(a) * 4 * u, fy + Math.sin(a) * 4 * u, 3.2 * u, 3.2 * u);
      ctx.fill();
    }
    ctx.fillStyle = '#fef08a';
    ellipse(ctx, fx, fy, 2.4 * u, 2.4 * u);
    ctx.fill();
  }
}
