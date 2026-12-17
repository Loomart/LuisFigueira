// Dibujo de la tarjeta de un juego: un degradado con un dibujo grande en el
// centro y hasta tres pequeños alrededor. Cada dibujo es un emoji o una imagen
// importada (los sprites de los juegos Phaser). Ver `cover` en data/games.js.

// Las imágenes importadas con Vite llegan como URL (o data: si son pequeñas).
const isImage = (art) => /^(data:|blob:|https?:|\.{0,2}\/)/.test(art);

const Art = ({ art, className }) =>
  isImage(art) ? (
    <img className={`${className} game-cover-img`} src={art} alt="" loading="lazy" decoding="async" draggable="false" />
  ) : (
    <span className={className}>{art}</span>
  );

const GameCover = ({ cover }) => {
  const [from, to] = cover.colors;
  const extras = (cover.extras ?? []).slice(0, 3);

  return (
    <span className="game-cover" aria-hidden="true" style={{ '--cover-from': from, '--cover-to': to }}>
      <span className="game-cover-dots" />
      {extras.map((art, i) => (
        <Art key={i} art={art} className={`game-cover-extra game-cover-extra-${i + 1}`} />
      ))}
      <Art art={cover.main} className="game-cover-main" />
    </span>
  );
};

export default GameCover;
