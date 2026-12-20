import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { createBlackjackScene } from '../../../games/casino/croupier3d/scene';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Mesa de blackjack en 3D con croupier (Three.js). Se carga aparte (React.lazy) para que Three.js solo
 * se descargue al abrir el blackjack. `view` es lo que hay en la mesa; `onBusy(true|false)` avisa
 * mientras el croupier está repartiendo, para no enseñar totales ni resultados antes de tiempo.
 */
const Croupier3D = ({ view, onBusy, onSound, onFail }) => {
  const { t } = useTranslation();
  const box = useRef(null);
  const scene = useRef(null);
  const busyCb = useRef(onBusy);
  busyCb.current = onBusy;
  const soundCb = useRef(onSound);
  soundCb.current = onSound;
  const rule = t('games.casino.blackjack.tableRule');

  useEffect(() => {
    let s;
    try {
      s = createBlackjackScene(box.current, {
        rule,
        reducedMotion: reducedMotion(),
        onBusy: (b) => busyCb.current?.(b),
        onSound: (kind) => soundCb.current?.[kind]?.(),
      });
    } catch {
      onFail?.();
      return undefined;
    }
    scene.current = s;
    // La primera vista se pone sin animar: nada que esperar.
    s.setTable(view);
    busyCb.current?.(false);
    return () => {
      scene.current = null;
      s.dispose();
      busyCb.current?.(false);
    };
    // La escena se crea una vez (o al cambiar de idioma, por el texto del tapete).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rule]);

  useEffect(() => {
    scene.current?.setTable(view);
  });

  return <div ref={box} className="bj-3d" role="img" aria-label={t('games.casino.blackjack.croupierAlt')} />;
};

export default Croupier3D;
