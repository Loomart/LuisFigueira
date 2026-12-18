import { useRef } from 'react';
import { toTotal, fromTotal } from './time';

// Reloj de agujas en SVG. La aguja corta (horas) es azul y la larga (minutos) naranja,
// los mismos colores que las cifras del reloj digital, para que el niño las relacione.
// Con `onChange` se pueden arrastrar las agujas (como un reloj de verdad: la larga
// arrastra a la corta al dar la vuelta).

const R = 96; // radio de la esfera
const angleOf = (time) => ({
  hour: ((time.h % 12) * 60 + time.m) * 0.5,
  minute: time.m * 6,
});

const polar = (deg, r) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [Math.cos(rad) * r, Math.sin(rad) * r];
};

const Hand = ({ deg, length, width, className }) => {
  const [x, y] = polar(deg, length);
  const [bx, by] = polar(deg + 180, 12);
  return <line className={className} x1={bx} y1={by} x2={x} y2={y} strokeWidth={width} strokeLinecap="round" />;
};

const AnalogClock = ({ time, minuteLabels = false, ghost = null, onChange, snap = 5, label, className = '' }) => {
  const svg = useRef(null);
  const drag = useRef(null);
  const a = angleOf(time);

  // Ángulo (0 = las 12, en el sentido de las agujas) y distancia al centro del puntero.
  const pointer = (e) => {
    const box = svg.current.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * 250 - 125;
    const y = ((e.clientY - box.top) / box.height) * 250 - 125;
    return { deg: ((Math.atan2(y, x) * 180) / Math.PI + 90 + 360) % 360, dist: Math.hypot(x, y) };
  };
  const diff = (x, y) => Math.min(Math.abs(x - y), 360 - Math.abs(x - y));

  const move = (e, hand) => {
    const { deg } = pointer(e);
    if (hand === 'minute') {
      const m = (Math.round(deg / 6 / snap) * snap) % 60;
      let delta = m - time.m;
      if (delta > 30) delta -= 60;
      if (delta < -30) delta += 60;
      if (delta) onChange(fromTotal(toTotal(time) + delta));
    } else {
      const h = Math.round((deg * 2 - time.m) / 60);
      const next = fromTotal(h * 60 + time.m);
      if (next.h !== time.h) onChange(next);
    }
  };

  const down = (e) => {
    if (!onChange) return;
    e.preventDefault();
    const { deg, dist } = pointer(e);
    const dh = diff(deg, a.hour);
    const dm = diff(deg, a.minute);
    // La aguja más cercana al dedo; si están juntas, decide la distancia al centro.
    const hand = Math.abs(dh - dm) < 12 ? (dist < 62 ? 'hour' : 'minute') : dh < dm ? 'hour' : 'minute';
    drag.current = hand;
    svg.current.setPointerCapture?.(e.pointerId);
    move(e, hand);
  };
  const over = (e) => { if (drag.current) move(e, drag.current); };
  const up = () => { drag.current = null; };

  const g = ghost && angleOf(ghost);

  return (
    <svg
      ref={svg}
      className={`clk-analog${onChange ? ' clk-analog-live' : ''} ${className}`}
      viewBox="-125 -125 250 250"
      role="img"
      aria-label={label}
      onPointerDown={down}
      onPointerMove={over}
      onPointerUp={up}
      onPointerCancel={up}
    >
      <circle className="clk-rim" r={R + 6} />
      <circle className="clk-face" r={R} />
      {Array.from({ length: 60 }, (_, i) => {
        const big = i % 5 === 0;
        const [x1, y1] = polar(i * 6, R - (big ? 10 : 5));
        const [x2, y2] = polar(i * 6, R - 1);
        return <line key={i} className={big ? 'clk-tick clk-tick-big' : 'clk-tick'} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1;
        const [x, y] = polar(n * 30, R - 26);
        return <text key={n} className="clk-num" x={x} y={y} dy="0.36em">{n}</text>;
      })}
      {minuteLabels && Array.from({ length: 12 }, (_, i) => {
        const [x, y] = polar(i * 30, R + 17);
        return <text key={i} className="clk-min-label" x={x} y={y} dy="0.36em">{String(i * 5).padStart(2, '0')}</text>;
      })}
      {g && (
        <g className="clk-ghost">
          <Hand deg={g.hour} length={52} width={10} className="clk-hand-hour" />
          <Hand deg={g.minute} length={80} width={6} className="clk-hand-minute" />
        </g>
      )}
      <Hand deg={a.hour} length={52} width={10} className="clk-hand clk-hand-hour" />
      <Hand deg={a.minute} length={80} width={6} className="clk-hand clk-hand-minute" />
      <circle className="clk-pin" r={7} />
    </svg>
  );
};

export default AnalogClock;
