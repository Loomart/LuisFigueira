/** Cubos de cada material en una mezcla: 1 de cemento, 4 de arena… */
const Buckets = ({ parts, d }) => (
  <div className="dy-buckets" role="img" aria-label={`${d('buckets')}: ${Object.entries(parts).map(([id, n]) => `${n} ${d(`parts.${id}`)}`).join(', ')}`}>
    {Object.entries(parts).map(([id, n]) => (
      <div key={id} aria-hidden="true">
        <span>
          {Array.from({ length: Math.ceil(n) }, (_, i) => (
            <svg key={i} viewBox="0 0 44 46" className={`dy-bucket dy-mix-${id}`}>
              <path d="M8 14C8 0 36 0 36 14" className="dy-handle" />
              <path d="M4 14h36l-5 29H9z" className="dy-pail" />
              <ellipse cx="22" cy="14" rx="18" ry="5" className="dy-fill" />
            </svg>
          ))}
        </span>
        <strong>{n} × {d(`parts.${id}`)}</strong>
      </div>
    ))}
  </div>
);

export default Buckets;
