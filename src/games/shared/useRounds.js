import { useCallback, useEffect, useRef, useState } from 'react';
import { useResumeState } from '../../lib/gameResume';

/**
 * Rondas de un nivel, con «seguir donde lo dejé»: la pregunta (`q`) y la ronda se recuerdan.
 * `make(anterior, ronda)` crea una pregunta. Al acabar la última, el nivel queda superado y ya se deja
 * preparada una partida nueva: si el niño cierra en el trofeo, al volver empieza de cero.
 */
export const useRounds = ({ gameId, scope, rounds, make, onSolved }) => {
  const [q, setQ] = useResumeState(gameId, 'q', () => make(null, 1), scope);
  const [round, setRound] = useResumeState(gameId, 'round', 1, scope);
  const [finished, setFinished] = useState(false);
  const next = () => {
    const last = round >= rounds;
    const r = last ? 1 : round + 1;
    setRound(r);
    setQ(make(q, r));
    if (last) {
      setFinished(true);
      onSolved();
    }
  };
  const restart = () => setFinished(false);
  return { q, setQ, round, finished, next, restart };
};

/**
 * Dice una frase y, al terminarla, llama a `then` (con un tope, por si el navegador nunca avisa del final,
 * y con una espera corta si no hay voz). Al cerrar el juego se olvida. Un fin tardío no avanza dos veces.
 */
export const useSayThen = (speak) => {
  const pending = useRef(0);
  const timer = useRef(null);
  useEffect(() => () => { pending.current += 1; clearTimeout(timer.current); }, []);
  return useCallback((line, then, { pause = 700, min = 0 } = {}) => {
    const id = ++pending.current;
    const started = Date.now();
    const go = () => {
      if (pending.current !== id) return;
      pending.current += 1;
      clearTimeout(timer.current);
      then();
    };
    clearTimeout(timer.current);
    const spoke = speak(line, {
      onEnd: () => {
        if (pending.current !== id) return;
        clearTimeout(timer.current);
        timer.current = setTimeout(go, Math.max(pause, min - (Date.now() - started)));
      },
    });
    timer.current = setTimeout(go, Math.max(min, spoke ? 9000 : 2600));
  }, [speak]);
};
