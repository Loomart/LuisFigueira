import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PAD_KEYS } from './keys';
import { groupOf, nameOf } from './soundInfo';

/** Tablero 5×5. Suena al apoyar el dedo (no al soltarlo); con teclado, con Intro. */
const PadBoard = ({ pads, selected, loops, onPress, onUnlock, onDropFiles, padRefs }) => {
  const { t } = useTranslation();
  const [over, setOver] = useState(null);
  const active = new Set(loops);
  const board = useRef(null);

  const onKeyDown = (e, i) => {
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -5, ArrowDown: 5 }[e.key];
    if (!move || i + move < 0 || i + move >= pads.length) return;
    e.preventDefault();
    board.current?.children[i + move]?.focus();
  };

  return (
    <div className="bm-board" role="group" aria-label={t('musicPage.pads.title')} ref={board}>
      {pads.map((pad, i) => {
        const on = active.has(i);
        return (
          <button
            key={i}
            type="button"
            draggable={false}
            ref={(el) => { padRefs.current[i] = el; }}
            className={`bm-pad bm-${groupOf(pad.sound)} ${on ? 'is-on' : ''} ${selected === i ? 'is-selected' : ''} ${over === i ? 'is-over' : ''}`}
            aria-pressed={pad.mode === 'loop' ? on : undefined}
            onPointerDown={(e) => { if (e.button === 0) onPress(i); }}
            onPointerUp={onUnlock}
            onClick={(e) => { onUnlock(); if (e.detail === 0) onPress(i); }}
            onKeyDown={(e) => onKeyDown(e, i)}
            onDragOver={(e) => { e.preventDefault(); setOver(i); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); onDropFiles(i, e.dataTransfer.files); }}
          >
            <span className="bm-pad-name">{nameOf(pad.sound, t)}</span>
            <kbd aria-hidden="true">{PAD_KEYS[i].label}</kbd>
            {pad.mode === 'loop' && (
              <span className="bm-pad-loop" role="img" aria-label={t('musicPage.pads.loop')}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" /></svg>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default PadBoard;
