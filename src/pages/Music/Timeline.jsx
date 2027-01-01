import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { clipLen, floorBeat, resizeClip, snapBeat, songBeats, stepBeats, toBeats, TRACK_COUNT } from '../../music/beatMaker/model';
import { groupOf, nameOf, secsOf, waveImage } from './soundInfo';

const DRAG_START = 4; // px antes de considerar que se arrastra

const clock = (secs) => `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`;

const Clip = ({ clip, bpm, px, end, snap, selected, laneHeight, onSelect, onChange, onDelete }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(null); // clip mientras se arrastra
  const drag = useRef(null);
  const shown = draft || clip;
  const secs = secsOf(shown.sound);
  const len = Math.min(clipLen(shown, secs, bpm), end - shown.start);
  const natural = toBeats(secs, bpm);
  const step = shown.loop ? stepBeats(shown.every, secs, bpm) : natural;

  const down = (e) => {
    // Con el dedo, un clip sin elegir deja pasar el gesto para desplazar la línea; tocarlo lo elige.
    if (e.button !== 0 || (e.pointerType === 'touch' && !selected)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, resize: !!e.target.closest('.bm-clip-edge'), moved: false, next: clip };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < DRAG_START) return;
    d.moved = true;
    if (d.resize) {
      const base = clip.start + clipLen(clip, secs, bpm) + dx / px;
      d.next = resizeClip(clip, Math.min(end, snapBeat(base, snap)) - clip.start, secs, bpm);
    } else {
      const start = Math.min(end - 0.125, Math.max(0, snapBeat(clip.start + dx / px, snap)));
      const track = Math.min(TRACK_COUNT - 1, Math.max(0, clip.track + Math.round(dy / laneHeight())));
      d.next = { ...clip, start, track };
    }
    setDraft(d.next);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    setDraft(null);
    if (d?.moved) onChange(d.next);
  };
  const cancel = () => { drag.current = null; setDraft(null); };

  const key = (e) => {
    const by = snap || 0.25;
    const go = {
      ArrowLeft: { start: Math.max(0, clip.start - by) },
      ArrowRight: { start: Math.min(end - 0.125, clip.start + by) },
      ArrowUp: { track: Math.max(0, clip.track - 1) },
      ArrowDown: { track: Math.min(TRACK_COUNT - 1, clip.track + 1) },
    }[e.key];
    if (go) {
      e.preventDefault();
      onSelect();
      onChange(e.shiftKey && go.start !== undefined
        ? resizeClip(clip, clipLen(clip, secs, bpm) + (e.key === 'ArrowRight' ? by : -by), secs, bpm)
        : { ...clip, ...go });
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      onDelete();
    }
  };

  return (
    <button
      type="button"
      className={`bm-clip bm-${groupOf(shown.sound)} ${selected ? 'is-selected' : ''} ${shown.loop ? 'is-loop' : ''}`}
      style={{
        left: shown.start * px,
        width: Math.max(6, len * px),
        top: `calc(var(--lane) * ${shown.track} + 3px)`,
        backgroundImage: waveImage(shown.sound, shown.loop ? Math.min(1, natural / step) : 1),
        backgroundSize: `${(shown.loop ? Math.max(step, 0.01) : natural) * px}px 100%`,
        backgroundRepeat: shown.loop ? 'repeat-x' : 'no-repeat',
      }}
      aria-pressed={selected}
      aria-label={t('musicPage.clip.label', { name: nameOf(shown.sound, t), track: shown.track + 1, time: ((shown.start * 60) / bpm).toFixed(1) })}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
      onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onKeyDown={key}
    >
      <span className="bm-clip-name">{nameOf(shown.sound, t)}</span>
      <span className="bm-clip-edge" aria-hidden="true" />
    </button>
  );
};

/** Línea de tiempo: regla, 8 pistas con volumen, y los sonidos colocados. */
const Timeline = ({
  project, pxPerSec, snap, selected, onSelect, onPlace, onSeek, onClipChange, onClipDelete, onTrack, scrollRef, headRef, getPosition,
}) => {
  const { t } = useTranslation();
  const lanes = useRef(null);
  const { bpm } = project;
  const end = songBeats(project);
  const px = (pxPerSec * 60) / bpm; // píxeles por pulso
  const total = (end * 60) / bpm;
  const every = [1, 2, 5, 10, 15].find((n) => n * pxPerSec >= 44) || 30;
  const beatAt = (e) => Math.max(0, (e.clientX - e.currentTarget.getBoundingClientRect().left) / px);
  const laneHeight = () => (lanes.current?.clientHeight || TRACK_COUNT * 44) / TRACK_COUNT;

  return (
    <div className="bm-timeline" ref={scrollRef} style={{ '--width': `${end * px}px`, '--beat': `${px}px`, '--bar': `${px * 4}px` }}>
      <div className="bm-corner" />
      <div
        className="bm-ruler"
        role="slider"
        tabIndex={0}
        aria-label={t('musicPage.timeline.position')}
        aria-valuemin={0}
        aria-valuemax={Math.round(total)}
        aria-valuenow={Math.round((getPosition() * 60) / bpm)}
        onClick={(e) => onSeek(beatAt(e))}
        onKeyDown={(e) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (by) { e.preventDefault(); onSeek(getPosition() + by); }
          if (e.key === 'Home') { e.preventDefault(); onSeek(0); }
        }}
      >
        {Array.from({ length: Math.ceil(total / every) }, (_, i) => (
          <span key={i} style={{ left: i * every * pxPerSec }}>{clock(i * every)}</span>
        ))}
      </div>

      <div className="bm-heads">
        {project.tracks.map((track, i) => (
          <div key={i} className="bm-head" role="group" aria-label={t('musicPage.timeline.track', { n: i + 1 })}>
            <span aria-hidden="true">{i + 1}</span>
            <button type="button" aria-pressed={track.mute} title={t('musicPage.timeline.mute')} aria-label={t('musicPage.timeline.mute')} onClick={() => onTrack(i, { mute: !track.mute })}>M</button>
            <button type="button" aria-pressed={track.solo} title={t('musicPage.timeline.solo')} aria-label={t('musicPage.timeline.solo')} onClick={() => onTrack(i, { solo: !track.solo })}>S</button>
            <input type="range" min="0" max="1" step="0.05" value={track.vol} aria-label={t('musicPage.volume')} onChange={(e) => onTrack(i, { vol: Number(e.target.value) }, 'vol')} />
          </div>
        ))}
      </div>

      {/* Colocar con teclado: botón «Añadir a la línea de tiempo» del panel. */}
      <div
        className="bm-lanes"
        ref={lanes}
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const track = Math.min(TRACK_COUNT - 1, Math.max(0, Math.floor((e.clientY - box.top) / laneHeight())));
          const beat = floorBeat(beatAt(e), snap);
          if (beat < end) onPlace(track, beat);
        }}
      >
        {project.clips.filter((c) => c.start < end).map((clip) => (
          <Clip
            key={clip.id}
            clip={clip}
            bpm={bpm}
            px={px}
            end={end}
            snap={snap}
            selected={selected === clip.id}
            laneHeight={laneHeight}
            onSelect={() => onSelect(clip.id)}
            onChange={onClipChange}
            onDelete={() => onClipDelete(clip.id)}
          />
        ))}
        <div className="bm-playhead" ref={headRef} aria-hidden="true" />
      </div>
    </div>
  );
};

export default Timeline;
