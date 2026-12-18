// Escena del juego "¿Dónde está?": un sitio (mesa, cama, silla, caja, dos cajas, cesta, árbol)
// y una cosa colocada en una posición (encima, debajo, entre, dentro, lejos...). Dibujo propio en SVG; la cosa es un emoji.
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
  chair: {
    on: { x: 57, bottom: 60, size: 20, layer: 'front' },
    under: { x: 60, bottom: BASE, size: 16, layer: 'front' },
    left: { x: 24, bottom: BASE, size: 22, layer: 'front' },
    right: { x: 96, bottom: BASE, size: 22, layer: 'front' },
  },
  // Dos cajas con hueco en medio (x 14-44 y 76-106).
  boxes: {
    between: { x: 60, bottom: BASE, size: 22, layer: 'front' },
    on: { x: 29, bottom: 60, size: 20, layer: 'front' },
    front: { x: 33, bottom: 98, size: 22, layer: 'front' },
    behind: { x: 95, bottom: 70, size: 24, layer: 'back' },
  },
  basket: {
    in: { x: 60, bottom: 78, size: 28, layer: 'middle' },
    out: NEXT,
    front: { x: 72, bottom: 98, size: 22, layer: 'front' },
  },
  // "Cerca" y "lejos" mueven el árbol a la izquierda para que haya camino hasta "lejos";
  // lo lejano también está más al fondo y se ve más pequeño.
  tree: {
    up: { x: 70, bottom: 44, size: 18, layer: 'front' },
    under: { x: 41, bottom: BASE, size: 18, layer: 'front' },
    behind: { x: 74, bottom: 73, size: 21, layer: 'back' },
    near: { dx: -30, x: 47, bottom: BASE, size: 20, layer: 'front' },
    far: { dx: -30, x: 106, bottom: 72, size: 15, layer: 'front' },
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

const Box = ({ x = 34, w = 52, top = 58 }) => (
  <g className="pos-box">
    <rect x={x} y={top} width={w} height={BASE - top} rx="1.5" fill="#d9a05b" stroke="#a86f32" strokeWidth="0.8" />
    <rect x={x} y={top} width={w} height="4" fill="#c88c48" />
    <rect x={x + w / 2 - w * 0.077} y={top} width={w * 0.154} height={BASE - top} fill="#ecc58c" opacity="0.8" />
  </g>
);

const Boxes = () => (
  <g>
    <Box x={14} w={30} top={60} />
    <Box x={76} w={30} top={60} />
  </g>
);

// Silla de lado: el respaldo a la derecha.
const Chair = () => (
  <g className="pos-chair">
    <rect x="47" y="62" width="3.5" height="22" rx="1" fill="#b45309" />
    <rect x="70" y="62" width="3.5" height="22" rx="1" fill="#b45309" />
    <rect x="70" y="36" width="4" height="27" rx="1.5" fill="#c2410c" />
    <rect x="70" y="40" width="4" height="3" fill="#ea580c" />
    <rect x="45" y="59" width="30" height="4" rx="1.5" fill="#ea580c" />
  </g>
);

const Tree = () => (
  <g className="pos-tree">
    <path d="M52 84 L54 52 L66 52 L68 84 Z" fill="#92400e" />
    <path d="M60 60 L70 50" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
    <circle cx="46" cy="45" r="11" fill="#16a34a" />
    <circle cx="74" cy="45" r="11" fill="#16a34a" />
    <circle cx="60" cy="40" r="17" fill="#22c55e" />
    <circle cx="53" cy="36" r="4" fill="#4ade80" opacity="0.7" />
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
  chair: { front: Chair },
  box: { front: Box },
  boxes: { front: Boxes },
  tree: { front: Tree },
  basket: { back: BasketBack, front: BasketFront },
};

const PositionScene = ({ place, position, emoji }) => {
  const spot = LAYOUT[place][position];
  const { back: Back, front: Front } = PLACE_DRAW[place];
  // La sombra del suelo, del ancho del sitio (las dos cajas ocupan casi todo).
  const shadowRx = place === 'boxes' ? 50 : 34;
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
        <ellipse cx="60" cy={BASE} rx={shadowRx} ry="2.5" className="pos-shadow" />
        {Back && <Back />}
        {spot.layer === 'middle' && item}
        <Front />
      </g>
      {spot.layer === 'front' && item}
    </svg>
  );
};

export default PositionScene;
