/**
 * Reloj infantil: la parte de color crece como una "tarta" hasta llenar la esfera.
 * Esfera llena = se acabó el tiempo. `fraction` (0–1) es la parte llena;
 * con `animate` se llena desde cero y después el despertador se sacude.
 */
const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

const PlayTimeClock = ({ fraction = 1, animate = false, className = '', title }) => {
  const filled = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <svg
      className={`pt-clock${animate ? ' is-animated' : ''} ${className}`}
      viewBox="0 0 200 210"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
      style={{ '--pt-filled': filled }}
    >
      <g className="pt-clock-body">
        {/* campanas y patas del despertador */}
        <circle className="pt-clock-bell" cx="48" cy="48" r="24" />
        <circle className="pt-clock-bell" cx="152" cy="48" r="24" />
        <rect className="pt-clock-knob" x="92" y="18" width="16" height="14" rx="4" />
        <path className="pt-clock-leg" d="M56 178 L42 200 M144 178 L158 200" />
        <circle className="pt-clock-rim" cx="100" cy="115" r="80" />
        <circle className="pt-clock-face" cx="100" cy="115" r="66" />
        {/* la "tarta" que se llena */}
        <circle
          className="pt-clock-fill"
          cx="100"
          cy="115"
          r="31"
          pathLength="100"
          transform="rotate(-90 100 115)"
        />
        {TICKS.map((deg) => (
          <line
            key={deg}
            className="pt-clock-tick"
            x1="100"
            y1="55"
            x2="100"
            y2={deg % 90 === 0 ? 67 : 63}
            transform={`rotate(${deg} 100 115)`}
          />
        ))}
        <line className="pt-clock-hand pt-clock-hour" x1="100" y1="115" x2="100" y2="82" />
        <line
          className="pt-clock-hand pt-clock-minute"
          x1="100"
          y1="115"
          x2="100"
          y2="64"
          style={{ '--pt-turn': `${filled * 3.6}deg` }}
        />
        <circle className="pt-clock-pin" cx="100" cy="115" r="6" />
      </g>
    </svg>
  );
};

export default PlayTimeClock;
