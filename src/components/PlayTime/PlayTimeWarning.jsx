import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import PlayTimeClock from './PlayTimeClock';
import './PlayTime.css';

const SHOW_MS = 8000;

/**
 * Aviso amable un minuto antes del final: una burbuja arriba (no tapa el juego)
 * y una frase en voz alta. Se monta una vez por partida, cuando falta ≤ 1 minuto.
 */
const PlayTimeWarning = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const [visible, setVisible] = useState(true);
  const text = t('games.playTime.warning');

  useEffect(() => {
    speak(text);
    const id = setTimeout(() => setVisible(false), SHOW_MS);
    return () => clearTimeout(id);
    // Solo al aparecer: no repetirlo si cambia el idioma.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;
  return createPortal(
    <div className="pt-warning" role="status">
      <PlayTimeClock fraction={0.92} className="pt-warning-clock" />
      <span>{text}</span>
    </div>,
    document.body
  );
};

export default PlayTimeWarning;
