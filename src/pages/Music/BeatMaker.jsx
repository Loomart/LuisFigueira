import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCanPersist } from '../../hooks/useCanPersist';
import { holdGameAudio, releaseGameAudio } from '../../lib/gameAudio';
import { createEngine, renderSong } from '../../music/beatMaker/engine';
import {
  clipLen, emptyProject, exampleProject, freeTrack, MAX_BPM, MAX_CLIPS, MAX_SECONDS, MIN_BPM, MIN_LEN, MIN_SECONDS,
  newId, PAD_COUNT, resolveEvery, snapBeat, SNAPS, songBeats, songSeconds, stepBeats,
} from '../../music/beatMaker/model';
import { decode, loadSaved, MAX_FILE_BYTES, memory, projectFile, readProjectFile, saveNow } from '../../music/beatMaker/storage';
import { encodeWav } from '../../music/beatMaker/wav';
import { PAD_KEYS } from './keys';
import PadBoard from './PadBoard';
import { ClipPanel, PadPanel, Sheet, Slider } from './Panels';
import { getBuffer, groupOf, nameOf, secsOf } from './soundInfo';
import Icon from './Icon';
import Timeline from './Timeline';

const ZOOMS = [10, 20, 30, 40, 60, 90, 130, 180]; // píxeles por segundo
// En tablets y móviles se abre ya ocupando toda la pantalla: tablero y línea de tiempo caben juntos.
const TOUCH = '(pointer: coarse), (max-width: 900px)';
const HISTORY = 50;
const SAVE_MS = 600;
// Pista que prefiere cada familia al añadir o grabar (si está ocupada se usa la primera libre).
const HOME_TRACK = { kick: 0, snare: 1, clap: 2, hatClosed: 3, hatOpen: 3, perc: 3, bass: 4, keys: 5, fx: 6, own: 7 };
const homeTrack = (sound) => HOME_TRACK[sound] ?? HOME_TRACK[groupOf(sound)] ?? 0;

const stamp = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};
const download = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
const time = (secs) => `${Math.floor(secs / 60)}:${(Math.floor((secs % 60) * 10) / 10).toFixed(1).padStart(4, '0')}`;

/** Creador de ritmos: tablero de 25 sonidos, línea de tiempo de hasta un minuto y exportación. */
const BeatMaker = () => {
  const { t } = useTranslation();
  const canPersist = useCanPersist();
  const [hist, setHist] = useState(() => ({ now: memory.project || emptyProject(), past: [], tag: null }));
  const project = hist.now;
  const [samples, setSamples] = useState(memory.samples);
  const [selectedPad, setSelectedPad] = useState(0);
  const [selectedClip, setSelectedClip] = useState(null);
  const [audio, setAudio] = useState({ playing: false, recording: false, loops: [] });
  const [full, setFull] = useState(() => window.matchMedia(TOUCH).matches);
  const [sheet, setSheet] = useState(null); // ventana abierta: song, save, item o el número de una pista
  const [snap, setSnap] = useState(0.25);
  const [zoom, setZoom] = useState(40);
  const [repeat, setRepeat] = useState(false);
  const [metronome, setMetronome] = useState(false);
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saved, setSaved] = useState(null); // null: aún sin guardar; true / false: se pudo o no
  const [older, setOlder] = useState(null); // proyecto guardado que apareció con otro ya empezado

  const engine = useRef(null);
  const touched = useRef(!!memory.project);
  const loaded = useRef(!!memory.project);
  const live = useRef({}); // lo último, para lo que se llama desde fuera de React
  live.current = { project, snap, samples, selectedPad, selectedClip, audio };
  const padRefs = useRef([]);
  const scrollRef = useRef(null);
  const headRef = useRef(null);
  const timeRef = useRef(null);
  const soundInput = useRef(null);
  const projectInput = useRef(null);

  /** Cambia el proyecto y lo apunta en el historial. Con `tag`, los cambios seguidos cuentan como uno. */
  const update = useCallback((fn, tag = null) => {
    touched.current = true;
    setHist((h) => {
      const now = fn(h.now);
      if (now === h.now) return h;
      return { now, tag, past: tag && tag === h.tag ? h.past : [...h.past.slice(1 - HISTORY), h.now] };
    });
  }, []);
  const undo = useCallback(() => {
    setHist((h) => (h.past.length ? { now: h.past[h.past.length - 1], past: h.past.slice(0, -1), tag: null } : h));
  }, []);

  const addSamples = useCallback((more) => {
    memory.samples = new Map([...memory.samples, ...more]);
    setSamples(memory.samples);
  }, []);

  const addClip = useCallback((clip, track = null) => {
    if (live.current.project.clips.length >= MAX_CLIPS) { setNotice({ key: 'full' }); return null; }
    const id = newId('c');
    update((p) => {
      const len = clipLen(clip, secsOf(clip.sound), p.bpm);
      return { ...p, clips: [...p.clips, { ...clip, id, track: track ?? freeTrack(p, clip.start, len, homeTrack(clip.sound), secsOf) }] };
    });
    return id;
  }, [update]);

  /* ---------------------------------------------------------------- audio */

  useEffect(() => {
    holdGameAudio('beatMaker'); // la música de fondo de la web calla mientras se está aquí
    const e = createEngine({
      project: live.current.project,
      getBuffer,
      onChange: setAudio,
      onCapture: (clip) => {
        const { project: p, snap: s } = live.current;
        const start = Math.min(Math.max(0, snapBeat(clip.start, s)), songBeats(p) - (s || MIN_LEN));
        const len = clip.len === null ? null : Math.max(s || MIN_LEN, snapBeat(clip.len, s));
        return addClip({ ...clip, start: Math.max(0, start), len });
      },
    });
    engine.current = e;
    return () => { e.destroy(); engine.current = null; releaseGameAudio('beatMaker'); };
  }, [addClip]);

  useEffect(() => { engine.current?.setProject(project); }, [project]);
  useEffect(() => { engine.current?.setOptions({ repeat, metronome }); }, [repeat, metronome]);

  // Cursor y reloj se mueven sin pasar por React.
  const paint = useCallback(() => {
    const { project: p } = live.current;
    const secs = ((engine.current?.position() || 0) * 60) / p.bpm;
    if (timeRef.current) timeRef.current.textContent = time(secs);
    if (headRef.current) headRef.current.style.transform = `translateX(${secs * zoom}px)`;
    return secs * zoom;
  }, [zoom]);
  useLayoutEffect(() => { paint(); });
  useEffect(() => {
    if (!audio.playing) return undefined;
    let frame = 0;
    const loop = () => {
      const x = paint();
      const box = scrollRef.current;
      if (box) { // si el cursor se sale de lo visible, la línea pasa página
        const view = box.clientWidth - box.firstElementChild.offsetWidth;
        if (x < box.scrollLeft || x > box.scrollLeft + view - 8) box.scrollLeft = Math.max(0, x - 24);
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [audio.playing, paint]);

  const press = useCallback((i) => {
    setSelectedPad(i);
    setSelectedClip(null); // los ajustes que se ven son los de lo último tocado
    engine.current?.press(i);
    padRefs.current[i]?.animate?.([{ filter: 'brightness(1.5)', transform: 'scale(0.95)' }, { filter: 'none', transform: 'none' }], { duration: 180, easing: 'ease-out' });
  }, []);
  const unlock = useCallback(() => engine.current?.unlock(), []);
  const seek = (beat) => { engine.current?.seek(snapBeat(beat, snap)); paint(); };
  const togglePlay = useCallback(() => {
    if (live.current.audio.playing) engine.current?.pause();
    else engine.current?.play();
  }, []);

  /* ---------------------------------------------------------------- guardar */

  const adopt = useCallback((next) => {
    engine.current?.stop();
    engine.current?.stopLoops();
    addSamples(next.samples);
    setSelectedClip(null);
  }, [addSamples]);

  useEffect(() => {
    if (!canPersist || loaded.current) return undefined;
    let off = false;
    loadSaved().then((found) => {
      if (off) return;
      loaded.current = true;
      if (!found) { if (touched.current) setHist((h) => ({ ...h })); return; }
      if (touched.current && found.project.clips.length) { setOlder(found); return; }
      if (touched.current) return;
      adopt(found);
      touched.current = true;
      setHist({ now: found.project, past: [], tag: null });
    });
    return () => { off = true; };
  }, [canPersist, adopt]);

  const pending = useRef(null);
  const flush = useCallback(() => {
    clearTimeout(pending.current?.timer);
    const job = pending.current;
    pending.current = null;
    if (job) saveNow(job.project, memory.samples).then(setSaved);
  }, []);
  useEffect(() => {
    if (!touched.current) return;
    memory.project = project;
    if (!canPersist || !loaded.current || older) { setSaved(null); return; }
    clearTimeout(pending.current?.timer);
    pending.current = { project, timer: setTimeout(flush, SAVE_MS) };
  }, [hist, project, canPersist, older, flush]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', hide);
    return () => { document.removeEventListener('visibilitychange', hide); flush(); };
  }, [flush]);
  // Sin guardado automático, avisar antes de cerrar la pestaña con algo hecho.
  const atRisk = project.clips.length > 0 && (!canPersist || !!older || saved === false);
  useEffect(() => {
    if (!atRisk) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [atRisk]);

  /* ---------------------------------------------------------------- acciones */

  const upload = async (first, files) => {
    const list = [...files].slice(0, PAD_COUNT);
    if (!list.length) return;
    setBusy('upload');
    setNotice(null);
    const more = new Map();
    const failed = [];
    for (const file of list) {
      try {
        if (file.size > MAX_FILE_BYTES) throw new Error('size');
        const bytes = await file.arrayBuffer();
        const buffer = await decode(bytes);
        const id = newId('u');
        more.set(id, { id, name: file.name.replace(/\.[^.]+$/, '').slice(0, 60) || file.name, bytes, buffer });
      } catch {
        failed.push(file.name);
      }
    }
    if (more.size) {
      addSamples(more);
      const ids = [...more.keys()];
      update((p) => ({
        ...p,
        pads: p.pads.map((pad, i) => {
          const id = ids[(i - first + PAD_COUNT) % PAD_COUNT];
          return id ? { ...pad, sound: id, every: null } : pad;
        }),
      }));
      setSelectedPad(first);
    }
    setBusy(null);
    if (failed.length) setNotice({ key: 'badSound', files: failed.join(', ') });
  };

  const place = (track, start) => {
    const pad = project.pads[selectedPad];
    const secs = secsOf(pad.sound);
    const every = resolveEvery(pad.every, secs, project.bpm);
    const loop = pad.mode === 'loop';
    const len = loop ? Math.min(songBeats(project) - start, Math.max(4, stepBeats(every, secs, project.bpm))) : null;
    const id = addClip({ sound: pad.sound, start, len, loop, every, vol: pad.vol }, track);
    if (id) setSelectedClip(id);
  };
  const placeAtCursor = () => {
    const at = snapBeat(engine.current?.position() || 0, snap);
    place(null, at >= songBeats(project) ? 0 : at);
  };

  const changePad = (patch, tag) => update((p) => ({ ...p, pads: p.pads.map((x, i) => (i === selectedPad ? { ...x, ...patch } : x)) }), tag && `pad${selectedPad}${tag}`);
  const changeClip = (clip, tag) => update((p) => ({ ...p, clips: p.clips.map((c) => (c.id === clip.id ? clip : c)) }), tag && `clip${clip.id}${tag}`);
  const deleteClip = useCallback((id) => {
    update((p) => ({ ...p, clips: p.clips.filter((c) => c.id !== id) }));
    setSelectedClip(null);
  }, [update]);
  const current = project.clips.find((c) => c.id === selectedClip);
  const patchClip = (patch, tag) => {
    const next = { ...current, ...patch };
    if (patch.loop) { // al activar la repetición, que se note: al menos cuatro pulsos
      const secs = secsOf(current.sound);
      next.every = resolveEvery(null, secs, project.bpm);
      next.len = Math.min(songBeats(project) - current.start, Math.max(4, 2 * stepBeats(next.every, secs, project.bpm)));
    } else if (patch.loop === false) next.len = null;
    changeClip(next, tag);
  };
  const duplicate = () => {
    const len = clipLen(current, secsOf(current.sound), project.bpm);
    const start = snap ? Math.ceil((current.start + len) / snap - 1e-6) * snap : current.start + len;
    if (start >= songBeats(project)) { setNotice({ key: 'noRoom' }); return; }
    const id = addClip({ ...current, start }, current.track);
    if (id) setSelectedClip(id);
  };

  const exportAudio = async () => {
    setBusy('export');
    setNotice(null);
    try {
      const { channels, rate } = await renderSong(project, getBuffer);
      download(new Blob([encodeWav(channels, rate)], { type: 'audio/wav' }), `${t('musicPage.file')}-${stamp()}.wav`);
      setNotice({ key: 'exported', ok: true });
    } catch {
      setNotice({ key: 'exportError' });
    }
    setBusy(null);
  };
  const saveProject = async () => {
    try {
      download(await projectFile(project, samples), `${t('musicPage.file')}-${stamp()}.beat.json`);
    } catch {
      setNotice({ key: 'exportError' });
    }
  };
  const openProject = async (file) => {
    if (!file) return;
    setBusy('open');
    setNotice(null);
    const found = await readProjectFile(file);
    setBusy(null);
    if (!found) { setNotice({ key: 'badProject' }); return; }
    adopt(found);
    update(() => found.project);
  };
  const openOlder = (use) => {
    if (use) { adopt(older); update(() => older.project); }
    setOlder(null);
  };
  const loadExample = () => { engine.current?.stop(); update((p) => exampleProject(p.pads)); };
  const clear = () => {
    engine.current?.stop();
    setSelectedClip(null);
    update((p) => ({ ...p, clips: [] }));
  };

  /* ---------------------------------------------------------------- teclado */

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.altKey || e.target.closest?.('input:not([type="range"]):not([type="checkbox"]), textarea, select, [contenteditable], [role="dialog"]')) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      if (e.ctrlKey || e.metaKey) {
        if (e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); undo(); }
        return;
      }
      if (e.code === 'Space') {
        const focused = e.target.closest?.('button, a, input');
        if (focused?.matches(':focus-visible')) return; // quien navega con teclado pulsa ese control
        e.preventDefault();
        focused?.blur();
        togglePlay();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && live.current.selectedClip) { e.preventDefault(); deleteClip(live.current.selectedClip); return; }
      const i = PAD_KEYS.findIndex((k) => k.code === e.code);
      if (i >= 0) { e.preventDefault(); press(i); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, togglePlay, deleteClip, press]);

  // A pantalla completa la página de detrás no se mueve.
  useEffect(() => {
    if (!full) return undefined;
    const root = document.documentElement;
    root.classList.add('bm-full');
    return () => root.classList.remove('bm-full');
  }, [full]);
  useEffect(() => {
    if (sheet === null) return undefined;
    const close = (e) => { if (e.key === 'Escape') setSheet(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [sheet]);
  const zoomBy = (d) => setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, ZOOMS.indexOf(z) + d))]);
  const changeTrack = (i, patch, tag) => update((p) => ({ ...p, tracks: p.tracks.map((x, k) => (k === i ? { ...x, ...patch } : x)) }), tag && `track${i}${tag}`);

  const end = songBeats(project);
  const hidden = project.clips.filter((c) => c.start >= end).length;
  const pad = project.pads[selectedPad];
  const empty = project.clips.length === 0;

  const padPanel = <PadPanel pad={pad} samples={samples} onChange={changePad} onUpload={() => soundInput.current?.click()} onAdd={placeAtCursor} />;
  const itemPanel = current
    ? <ClipPanel clip={current} onChange={patchClip} onDuplicate={duplicate} onDelete={() => { deleteClip(current.id); setSheet(null); }} />
    : padPanel;
  const item = current || pad;

  return (
    <div className="bm" role="region" aria-labelledby="bm-title">
      <div className="bm-intro">
        <h2 id="bm-title">{t('musicPage.beat.title')}</h2>
        <p>{t('musicPage.beat.text')}</p>
      </div>

      <div className={`bm-work ${full ? 'is-full' : ''}`} onContextMenu={(e) => { if (!e.target.closest('input, select')) e.preventDefault(); }}>
        <div className="bm-bar" role="toolbar" aria-label={t('musicPage.transport.label')}>
          <button type="button" className="bm-btn bm-play" onClick={togglePlay} title={t(audio.playing ? 'musicPage.transport.pause' : 'musicPage.transport.play')}>
            <Icon name={audio.playing ? 'pause' : 'play'} /><span>{t(audio.playing ? 'musicPage.transport.pause' : 'musicPage.transport.play')}</span>
          </button>
          <button type="button" className="bm-btn" title={t('musicPage.transport.stop')} onClick={() => { engine.current?.stop(); engine.current?.stopLoops(); paint(); }}>
            <Icon name="stop" /><span>{t('musicPage.transport.stop')}</span>
          </button>
          <button type="button" className={`bm-btn bm-rec ${audio.recording ? 'is-on' : ''}`} title={t('musicPage.transport.record')} aria-pressed={audio.recording} onClick={() => (audio.recording ? engine.current?.pause() : engine.current?.record())}>
            <Icon name="record" /><span>{t('musicPage.transport.record')}</span>
          </button>
          <span className="bm-time"><span ref={timeRef}>0:00.0</span><span className="bm-total"> / {time(songSeconds(project))}</span></span>
          <button type="button" className="bm-btn bm-undo" title={t('musicPage.transport.undo')} onClick={undo} disabled={!hist.past.length}>
            <Icon name="undo" /><span>{t('musicPage.transport.undo')}</span>
          </button>
          <button type="button" className="bm-btn" title={t('musicPage.timeline.settings')} aria-expanded={sheet === 'song'} onClick={() => setSheet('song')}>
            <Icon name="settings" /><span>{t('musicPage.timeline.settings')}</span>
          </button>
          <button type="button" className="bm-btn" title={t('musicPage.save.button')} aria-expanded={sheet === 'save'} onClick={() => setSheet('save')}>
            <Icon name="save" /><span>{t('musicPage.save.button')}</span>
          </button>
          <button type="button" className="bm-btn bm-icon-only" title={t(full ? 'musicPage.transport.exitFull' : 'musicPage.transport.full')} onClick={() => setFull(!full)}>
            <Icon name={full ? 'shrink' : 'expand'} /><span>{t(full ? 'musicPage.transport.exitFull' : 'musicPage.transport.full')}</span>
          </button>
        </div>

        <div className="bm-tl-box">
          <Timeline
            project={project}
            pxPerSec={zoom}
            snap={snap}
            selected={selectedClip}
            onSelect={setSelectedClip}
            onPlace={place}
            onSeek={seek}
            onZoom={zoomBy}
            onClipChange={changeClip}
            onClipDelete={deleteClip}
            onTrack={changeTrack}
            onTrackOpen={setSheet}
            scrollRef={scrollRef}
            headRef={headRef}
            getPosition={() => engine.current?.position() || 0}
          />
          {empty && (
            <p className="bm-empty">
              <span>{t('musicPage.timeline.empty')}</span>
              <button type="button" className="bm-btn" onClick={loadExample}>{t('musicPage.timeline.example')}</button>
            </p>
          )}
        </div>

        <PadBoard
          pads={project.pads}
          selected={current ? -1 : selectedPad}
          loops={audio.loops}
          onPress={press}
          onUnlock={unlock}
          onDropFiles={upload}
          padRefs={padRefs}
        />
        <div className="bm-side">{itemPanel}</div>

        {/* Pantallas pequeñas: lo imprescindible de lo último tocado; el resto, en «Ajustes». */}
        <div className="bm-strip">
          <strong className={`bm-tag bm-${groupOf(item.sound)}`}><span>{nameOf(item.sound, t)}</span></strong>
          {current ? (
            <>
              <button type="button" className="bm-btn" onClick={duplicate}>{t('musicPage.clip.duplicate')}</button>
              <button type="button" className="bm-btn" onClick={() => deleteClip(current.id)}>{t('musicPage.clip.delete')}</button>
            </>
          ) : (
            <button type="button" className="bm-btn" aria-pressed={pad.mode === 'loop'} onClick={() => changePad({ mode: pad.mode === 'loop' ? 'shot' : 'loop' })}>{t('musicPage.pads.loop')}</button>
          )}
          <button type="button" className="bm-btn" onClick={() => setSheet('item')}>{t('musicPage.pads.settings')}</button>
        </div>

        {(notice || older) && (
          <div className={`bm-notice ${notice?.ok ? 'is-ok' : ''}`} role="status">
            {older ? (
              <>
                <span>{t('musicPage.save.older')}</span>
                <button type="button" className="bm-btn" onClick={() => openOlder(true)}>{t('musicPage.save.olderOpen')}</button>
                <button type="button" className="bm-btn" onClick={() => openOlder(false)}>{t('musicPage.save.olderDrop')}</button>
              </>
            ) : (
              <>
                <span>{t(`musicPage.notice.${notice.key}`, { files: notice.files })}</span>
                <button type="button" className="bm-btn" onClick={() => setNotice(null)}>{t('musicPage.notice.close')}</button>
              </>
            )}
          </div>
        )}

        {sheet === 'song' && (
          <Sheet title={t('musicPage.timeline.settings')} onClose={() => setSheet(null)}>
            <Slider label={t('musicPage.timeline.duration')} min={MIN_SECONDS} max={MAX_SECONDS} step={5} value={project.seconds} text={`${project.seconds} s`} onChange={(seconds) => update((p) => ({ ...p, seconds }), 'seconds')} />
            {hidden > 0 && <p className="bm-note" role="status">{t('musicPage.timeline.hidden', { count: hidden })}</p>}
            <Slider label={t('musicPage.timeline.tempo')} min={MIN_BPM} max={MAX_BPM} step={1} value={project.bpm} text={`${project.bpm} bpm`} onChange={(bpm) => update((p) => ({ ...p, bpm }), 'bpm')} />
            <label className="bm-field">
              <span>{t('musicPage.snap.label')}</span>
              <select value={snap} onChange={(e) => setSnap(Number(e.target.value))}>
                {SNAPS.map((n) => <option key={n} value={n}>{t(`musicPage.snap.b${String(n).replace('.', '_')}`)}</option>)}
              </select>
            </label>
            <label className="bm-check"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> {t('musicPage.timeline.repeat')}</label>
            <label className="bm-check"><input type="checkbox" checked={metronome} onChange={(e) => setMetronome(e.target.checked)} /> {t('musicPage.timeline.metronome')}</label>
            <p className="bm-note">{t('musicPage.timeline.hint')}</p>
          </Sheet>
        )}
        {sheet === 'save' && (
          <Sheet title={t('musicPage.save.title')} onClose={() => setSheet(null)}>
            <button type="button" className="bm-btn bm-main" disabled={empty || !!busy} onClick={exportAudio}>{t(busy === 'export' ? 'musicPage.save.exporting' : 'musicPage.save.export')}</button>
            <button type="button" className="bm-btn" onClick={saveProject}>{t('musicPage.save.project')}</button>
            <button type="button" className="bm-btn" disabled={!!busy} onClick={() => projectInput.current?.click()}>{t('musicPage.save.open')}</button>
            <button type="button" className="bm-btn" disabled={empty} onClick={() => { clear(); setSheet(null); }}>{t('musicPage.save.clear')}</button>
            <p className="bm-note" role="status">{t(`musicPage.save.${!canPersist ? 'memory' : { true: 'auto', false: 'failed' }[saved] || 'ready'}`)}</p>
          </Sheet>
        )}
        {sheet === 'item' && (
          <Sheet title={t('musicPage.pads.settings')} onClose={() => setSheet(null)}>{itemPanel}</Sheet>
        )}
        {typeof sheet === 'number' && (
          <Sheet title={t('musicPage.timeline.track', { n: sheet + 1 })} onClose={() => setSheet(null)}>
            <Slider label={t('musicPage.volume')} value={project.tracks[sheet].vol} onChange={(vol) => changeTrack(sheet, { vol }, 'vol')} />
            <label className="bm-check"><input type="checkbox" checked={project.tracks[sheet].mute} onChange={(e) => changeTrack(sheet, { mute: e.target.checked })} /> {t('musicPage.timeline.mute')}</label>
            <label className="bm-check"><input type="checkbox" checked={project.tracks[sheet].solo} onChange={(e) => changeTrack(sheet, { solo: e.target.checked })} /> {t('musicPage.timeline.solo')}</label>
          </Sheet>
        )}

        <input ref={soundInput} type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac" multiple hidden onChange={(e) => { upload(selectedPad, e.target.files); e.target.value = ''; }} />
        <input ref={projectInput} type="file" accept=".json,application/json" hidden onChange={(e) => { openProject(e.target.files[0]); e.target.value = ''; setSheet(null); }} />
      </div>
    </div>
  );
};

export default BeatMaker;
