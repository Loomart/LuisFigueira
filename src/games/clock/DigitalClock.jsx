import { digital } from './time';

// Reloj digital de 12 horas: la hora en azul y los minutos en naranja, como las agujas.
const DigitalClock = ({ time, className = '', label }) => {
  const { hh, mm } = digital(time);
  return (
    <span className={`clk-digital ${className}`} role="img" aria-label={label || `${hh}:${mm}`}>
      <span className="clk-digital-h" aria-hidden="true">{hh}</span>
      <span className="clk-digital-colon" aria-hidden="true">:</span>
      <span className="clk-digital-m" aria-hidden="true">{mm}</span>
    </span>
  );
};

export default DigitalClock;
