// Escena del juego "¿Dónde está?": un sitio (mesa, cama, caja, cesta) y una cosa colocada
// encima, debajo, al lado, delante, detrás o dentro. Dibujo propio en SVG; la cosa es un emoji.
// Coordenadas en un lienzo de 120×100 (se ve de y=22 hacia abajo): la pared arriba, el suelo desde y=64 y los muebles
// apoyados en y=84. "Delante" baja la cosa hacia el espectador (más grande, tapa el mueble);
// "detrás" la sube hacia la pared (se dibuja antes, el mueble la tapa en parte).

const BASE = 84;

// Dónde va la cosa en cada sitio y posición: centro x, apoyo (y de abajo), tamaño y capa.
// `dx` mueve el sitio a un lado para dejar hueco ("al lado").
const NEXT = { dx: -16, x: 100, bottom: BASE, size: 22, layer: 'front' };
const LAYOUT = {
  table: {
    on: { x: 60, bottom: 50, size: 22, layer: 'front' },
    under: { x: 60, bottom: BASE, size: 22, layer: 'front' },
    next: NEXT,
  },
  bed: {
    on: { x: 70, bottom: 50, size: 22, layer: 'front' },
    under: { x: 62, bottom: BASE, size: 17, layer: 'front' },
    next: { ...NEXT, dx: -12, x: 104, size: 20 },
  },
  box: {
    on: { x: 60, bottom: 58, size: 22, layer: 'front' },
    next: NEXT,
    front: { x: 66, bottom: 98, size: 24, layer: 'front' },
    behind: { x: 84, bottom: 69, size: 27, layer: 'back' },
  },
  basket: {
    in: { x: 60, bottom: 78, size: 28, layer: 'middle' },
    next: NEXT,
    front: { x: 72, bottom: 98, size: 22, layer: 'front' },
  },
};

const Table = () => (
  <g className="pos-table">
    <rect x="28" y="54" width="5" height="30" rx="1" fill="#a0612b" />
    <rect x="87" y="54" width="5" height="30" rx="1" fill="#a0612b" />
    <rect x="24" y="49" width="72" height="6" rx="2" fill="#c67c3b" />
    <rect x="24" y="53" width="72" height="2" fill="#8a5022" />
  </g>
);

const Bed = () => (
  <g className="pos-bed">
    <rect x="18" y="34" width="7" height="50" rx="2" fill="#7c4a24" />
    <rect x="95" y="48" width="7" height="36" rx="2" fill="#7c4a24" />
    <rect x="20" y="59" width="80" height="5" fill="#93582b" />
    <rect x="22" y="50" width="76" height="10" rx="3" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="0.6" />
    <rect x="46" y="49" width="52" height="11" rx="3" fill="#60a5fa" />
    <rect x="46" y="52" width="52" height="1.4" fill="#93c5fd" />
    <rect x="27" y="44" width="16" height="7" rx="3.5" fill="#fff" stroke="#cbd5e1" strokeWidth="0.6" />
  </g>
);

const Box = () => (
  <g className="pos-box">
    <rect x="34" y="58" width="52" height="26" rx="1.5" fill="#d9a05b" stroke="#a86f32" strokeWidth="0.8" />
    <rect x="34" y="58" width="52" height="4" fill="#c88c48" />
    <rect x="56" y="58" width="8" height="26" fill="#ecc58c" opacity="0.8" />
  </g>
);

// La cesta en dos partes: el fondo y el asa (detrás de lo que hay dentro) y el frente.
const BasketBack = () => (
  <g className="pos-basket-back">
    <path d="M37 66 Q60 30 83 66" fill="none" stroke="#a16207" strokeWidth="3" strokeLinecap="round" />
    <ellipse cx="60" cy="66" rx="26" ry="5" fill="#713f12" />
  </g>
);
const BasketFront = () => (
  <g className="pos-basket-front">
    <path d="M34 66 Q60 74 86 66 L80 84 L40 84 Z" fill="#ca8a04" stroke="#a16207" strokeWidth="0.8" />
    <path d="M36 72 Q60 80 84 72 M38 78 Q60 85 82 78" fill="none" stroke="#a16207" strokeWidth="0.8" />
    <path d="M34 66 Q60 74 86 66" fill="none" stroke="#854d0e" strokeWidth="2.2" strokeLinecap="round" />
  </g>
);

const PLACE_DRAW = {
  table: { front: Table },
  bed: { front: Bed },
  box: { front: Box },
  basket: { back: BasketBack, front: BasketFront },
};

const PositionScene = ({ place, position, emoji }) => {
  const spot = LAYOUT[place][position];
  const { back: Back, front: Front } = PLACE_DRAW[place];
  // Sombra en el suelo para que se vea apoyado (no encima de los muebles: ahí ya se ve).
  const onFloor = spot.bottom >= 70;
  const item = (
    <g>
      {onFloor && <ellipse cx={spot.x} cy={spot.bottom} rx={spot.size * 0.42} ry={spot.size * 0.09} className="pos-shadow" />}
      <text
        x={spot.x}
        y={spot.bottom - spot.size * 0.5}
        fontSize={spot.size}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {emoji}
      </text>
    </g>
  );
  return (
    <svg className="pos-scene" viewBox="0 22 120 78" aria-hidden="true" focusable="false">
      <rect className="pos-wall" x="0" y="0" width="120" height="64" />
      <rect className="pos-floor" x="0" y="64" width="120" height="36" />
      {spot.layer === 'back' && item}
      <g transform={`translate(${spot.dx || 0} 0)`}>
        <ellipse cx="60" cy={BASE} rx="34" ry="2.5" className="pos-shadow" />
        {Back && <Back />}
        {spot.layer === 'middle' && item}
        <Front />
      </g>
      {spot.layer === 'front' && item}
    </svg>
  );
};

export default PositionScene;
