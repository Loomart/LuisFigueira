import React, { useEffect, useRef } from 'react';

/**
 * Nieve ligera en un único <canvas> fijo, sin eventos de ratón.
 * Pensada para no notarse en el rendimiento:
 * - pocos copos (según el tamaño de la pantalla, 16 a 70),
 * - unos 30 fotogramas por segundo y resolución limitada a 1.5x,
 * - tres capas y una sola ruta de dibujo por capa,
 * - se para con la pestaña oculta y no se monta con "reducir movimiento".
 */
const FRAME_MS = 1000 / 30;
const LAYERS = [
  { share: 0.5, r: [0.7, 1.3], speed: [12, 22], alpha: 0.45 }, // lejos
  { share: 0.35, r: [1.3, 2.1], speed: [22, 36], alpha: 0.65 }, // medio
  { share: 0.15, r: [2.1, 3.0], speed: [36, 52], alpha: 0.85 }, // cerca
];

const rand = (a, b) => a + Math.random() * (b - a);

export default function Snowfall() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let layers = [];
    let raf = 0;
    let last = 0;
    let acc = 0;
    let color = '255, 255, 255';

    const readColor = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      // En tema claro, un azul muy suave para que los copos se vean sobre fondo blanco.
      color = dark ? '255, 255, 255' : '150, 178, 214';
    };

    const makeFlake = (layer, anywhere) => ({
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -5,
      r: rand(layer.r[0], layer.r[1]),
      vy: rand(layer.speed[0], layer.speed[1]),
      sway: rand(8, 22),
      phase: Math.random() * Math.PI * 2,
      freq: rand(0.4, 0.9),
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const total = Math.max(16, Math.min(70, Math.round((width * height) / 24000)));
      layers = LAYERS.map((layer) => {
        const count = Math.round(total * layer.share);
        const prev = layers.find((l) => l.def === layer)?.flakes || [];
        const flakes = prev.slice(0, count);
        while (flakes.length < count) flakes.push(makeFlake(layer, true));
        flakes.forEach((f) => { if (f.x > width) f.x = Math.random() * width; });
        return { def: layer, flakes };
      });
    };

    const step = (dt, t) => {
      ctx.clearRect(0, 0, width, height);
      for (const { def, flakes } of layers) {
        ctx.fillStyle = `rgba(${color}, ${def.alpha})`;
        ctx.beginPath();
        for (const f of flakes) {
          f.y += f.vy * dt;
          if (f.y - f.r > height) Object.assign(f, makeFlake(def, false));
          const x = f.x + Math.sin(t * f.freq + f.phase) * f.sway;
          ctx.moveTo(x + f.r, f.y);
          ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (!last) last = now;
      acc += now - last;
      last = now;
      if (acc < FRAME_MS) return;
      const dt = Math.min(acc, 100) / 1000; // tras un salto largo, sin teletransportes
      acc = 0;
      step(dt, now / 1000);
    };

    const start = () => {
      if (raf) return;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const calm = () => document.documentElement.hasAttribute('data-calm');
    const sync = () => (document.hidden || calm() ? stop() : start());
    const onVisibility = sync;

    let resizeTimer = 0;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    };

    readColor();
    resize();
    start();
    const themeObserver = new MutationObserver(readColor);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const calmObserver = new MutationObserver(sync);
    calmObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-calm'] });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      calmObserver.disconnect();
      stop();
      clearTimeout(resizeTimer);
      themeObserver.disconnect();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="xmas-snow" aria-hidden="true" />;
}
