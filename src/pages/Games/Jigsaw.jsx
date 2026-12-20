import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useCanPersist } from '../../hooks/useCanPersist';
import { useResumeState } from '../../lib/gameResume';
import { STORAGE_KEYS } from '../../config/constants';
import { SIZES, STYLES, gridFor, newSeed } from '../../games/jigsaw/cut';
import { STARTERS, STARTER_ASPECT, starterUrl } from '../../games/jigsaw/starters';
import {
  loadImage, rasterize, cropPhoto, cropFrame, clampCenter, toBlob, thumbnail,
} from '../../games/jigsaw/image';
import { listSaves, putSave, deleteSave, photoOf } from '../../games/jigsaw/storage';
import JigsawBoard from './JigsawBoard';
import './Jigsaw.css';

const BOARD_THEMES = ['wood', 'felt', 'night', 'candy', 'paper'];
const ASPECTS = { original: null, landscape: 4 / 3, portrait: 3 / 4, square: 1, wide: 16 / 9 };

// Preferencias (tamaño, estilo, giro, mesa): en localStorage solo con consentimiento de preferencias.
const DEFAULT_PREFS = { size: 25, style: 'classic', rotate: false, theme: 'wood' };
let memoryPrefs = DEFAULT_PREFS;
const loadPrefs = (canPersist) => {
  if (!canPersist) return memoryPrefs;
  try {
    const p = JSON.parse(localStorage.getItem(STORAGE_KEYS.JIGSAW)) || {};
    return {
      size: SIZES.includes(p.size) ? p.size : memoryPrefs.size,
      style: STYLES.includes(p.style) ? p.style : memoryPrefs.style,
      rotate: typeof p.rotate === 'boolean' ? p.rotate : memoryPrefs.rotate,
      theme: BOARD_THEMES.includes(p.theme) ? p.theme : memoryPrefs.theme,
    };
  } catch {
    return memoryPrefs;
  }
};
const savePrefs = (prefs, canPersist) => {
  memoryPrefs = prefs;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.JIGSAW, JSON.stringify(prefs)); } catch { /* no-op */ }
};

// Dibujo de una pieza de cada estilo para los botones.
const STYLE_ICONS = {
  classic: 'M4 8h7c-1-4 5-4 4 0h5v5c-4-1-4 5 0 4v5h-5c1-4-5-4-4 0H4v-5c4 1 4-5 0-4z',
  wavy: 'M4 8c4-2 8 2 16 0v14c-4 2-8-2-16 0z',
  dovetail: 'M4 8h6l-2-4h8l-2 4h6v5l4-2v8l-4-2v5H4z',
  square: 'M4 6h16v16H4z',
};
const StyleIcon = ({ style }) => (
  <svg className="jg-style-icon" viewBox="0 0 26 26" aria-hidden="true"><path d={STYLE_ICONS[style]} /></svg>
);

const sourceUrl = (source) => (source.kind === 'starter' ? starterUrl(source.id) : source.url);

// ---------- Recortar y girar una foto ----------
const CropStep = ({ photo, onDone, onBack }) => {
  const { t } = useTranslation();
  const { img } = photo;
  const [rotation, setRotation] = useState(0);
  const [aspectKey, setAspectKey] = useState('original');
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState([0.5, 0.5]);
  const canvasRef = useRef(null);
  const drag = useRef(null);
  const iw = img.naturalWidth; const ih = img.naturalHeight;
  const rw = rotation % 2 ? ih : iw; const rh = rotation % 2 ? iw : ih;
  const aspect = ASPECTS[aspectKey] ?? Math.min(2, Math.max(0.5, rw / rh));
  const [cx, cy] = clampCenter(rw, rh, aspect, zoom, center[0], center[1]);
  const box = { w: 520, h: 380 };
  const ds = Math.min(box.w / rw, box.h / rh);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const dw = Math.round(rw * ds); const dh = Math.round(rh * ds);
    cv.width = dw; cv.height = dh;
    const ctx = cv.getContext('2d');
    ctx.save();
    ctx.translate(dw / 2, dh / 2);
    ctx.rotate((rotation * Math.PI) / 2);
    ctx.drawImage(img, (-iw * ds) / 2, (-ih * ds) / 2, iw * ds, ih * ds);
    ctx.restore();
    const f = cropFrame(rw, rh, aspect, zoom);
    const fx = (cx * rw - f.w / 2) * ds; const fy = (cy * rh - f.h / 2) * ds;
    const fw = f.w * ds; const fh = f.h * ds;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.rect(0, 0, dw, dh);
    ctx.rect(fx, fy, fw, fh);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(fx, fy, fw, fh);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    for (let i = 1; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(fx + (fw * i) / 3, fy); ctx.lineTo(fx + (fw * i) / 3, fy + fh);
      ctx.moveTo(fx, fy + (fh * i) / 3); ctx.lineTo(fx + fw, fy + (fh * i) / 3);
      ctx.stroke();
    }
  }, [img, iw, ih, rw, rh, ds, rotation, aspect, zoom, cx, cy]);

  const onDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, cx, cy };
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const scale = canvasRef.current.getBoundingClientRect().width / (rw * ds) || 1;
    // El marco sigue al dedo.
    setCenter([d.cx + (e.clientX - d.x) / scale / ds / rw, d.cy + (e.clientY - d.y) / scale / ds / rh]);
  };
  const onUp = () => { drag.current = null; };
  const turn = (dir) => { setRotation((r) => (r + dir + 4) % 4); setCenter([0.5, 0.5]); };

  const finish = () => onDone(cropPhoto(img, { rotation, aspect, zoom, cx, cy }));

  return (
    <div className="jg-crop">
      <p className="jg-intro">{t('games.jigsaw.crop.title')}</p>
      <canvas
        ref={canvasRef}
        className="jg-crop-canvas"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        role="img"
        aria-label={t('games.jigsaw.crop.hint')}
      />
      <p className="jg-note">{t('games.jigsaw.crop.hint')}</p>
      <div className="jg-row">
        <button type="button" className="jg-btn" onClick={() => turn(-1)}>↺ {t('games.jigsaw.crop.rotateLeft')}</button>
        <button type="button" className="jg-btn" onClick={() => turn(1)}>↻ {t('games.jigsaw.crop.rotateRight')}</button>
      </div>
      <div className="jg-chips" role="radiogroup" aria-label={t('games.jigsaw.crop.frame')}>
        {Object.keys(ASPECTS).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={aspectKey === k} className={`jg-chip${aspectKey === k ? ' is-on' : ''}`} onClick={() => setAspectKey(k)}>
            {t(`games.jigsaw.crop.aspects.${k}`)}
          </button>
        ))}
      </div>
      <label className="jg-zoom">
        <span>{t('games.jigsaw.crop.zoom')}</span>
        <input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      <div className="jg-row">
        <button type="button" className="jg-btn" onClick={onBack}>{t('games.jigsaw.back')}</button>
        <button type="button" className="jg-btn jg-btn-main" onClick={finish}>{t('games.jigsaw.crop.ok')}</button>
      </div>
    </div>
  );
};

// ---------- Tamaño, estilo, dificultad y mesa ----------
const OptionsStep = ({ source, prefs, setPrefs, onStart, onBack }) => {
  const { t } = useTranslation();
  const aspect = source.aspect;
  return (
    <div className="jg-options">
      <img className="jg-options-img" src={source.thumb || sourceUrl(source)} alt="" style={{ aspectRatio: aspect }} />
      <h3 className="jg-subtitle">{t('games.jigsaw.options.size')}</h3>
      <div className="jg-sizes" role="radiogroup" aria-label={t('games.jigsaw.options.size')}>
        {SIZES.map((n) => {
          const g = gridFor(n, aspect);
          return (
            <button key={n} type="button" role="radio" aria-checked={prefs.size === n} aria-label={`${t('games.jigsaw.pieces', { count: g.cols * g.rows })} (${g.cols}×${g.rows})`} className={`jg-size${prefs.size === n ? ' is-on' : ''}`} onClick={() => setPrefs({ ...prefs, size: n })}>
              <span className="jg-size-n">{g.cols * g.rows}</span>
              <span className="jg-size-grid">{g.cols}×{g.rows}</span>
            </button>
          );
        })}
      </div>
      <h3 className="jg-subtitle">{t('games.jigsaw.options.style')}</h3>
      <div className="jg-styles" role="radiogroup" aria-label={t('games.jigsaw.options.style')}>
        {STYLES.map((s) => (
          <button key={s} type="button" role="radio" aria-checked={prefs.style === s} className={`jg-style${prefs.style === s ? ' is-on' : ''}`} onClick={() => setPrefs({ ...prefs, style: s })}>
            <StyleIcon style={s} />
            <span>{t(`games.jigsaw.styles.${s}`)}</span>
          </button>
        ))}
      </div>
      <h3 className="jg-subtitle">{t('games.jigsaw.options.difficulty')}</h3>
      <div className="jg-row" role="radiogroup" aria-label={t('games.jigsaw.options.difficulty')}>
        {[false, true].map((r) => (
          <button key={String(r)} type="button" role="radio" aria-checked={prefs.rotate === r} className={`jg-chip${prefs.rotate === r ? ' is-on' : ''}`} onClick={() => setPrefs({ ...prefs, rotate: r })}>
            {t(r ? 'games.jigsaw.options.rotateOn' : 'games.jigsaw.options.rotateOff')}
          </button>
        ))}
      </div>
      <h3 className="jg-subtitle">{t('games.jigsaw.options.theme')}</h3>
      <div className="jg-themes" role="radiogroup" aria-label={t('games.jigsaw.options.theme')}>
        {BOARD_THEMES.map((th) => (
          <button key={th} type="button" role="radio" aria-checked={prefs.theme === th} className={`jg-theme jg-theme-${th}${prefs.theme === th ? ' is-on' : ''}`} onClick={() => setPrefs({ ...prefs, theme: th })}>
            <span>{t(`games.jigsaw.themes.${th}`)}</span>
          </button>
        ))}
      </div>
      <div className="jg-row">
        <button type="button" className="jg-btn" onClick={onBack}>{t('games.jigsaw.back')}</button>
        <button type="button" className="jg-btn jg-btn-main" onClick={onStart}>{t('games.jigsaw.options.start')}</button>
      </div>
    </div>
  );
};

// ---------- Inicio: partidas a medias, dibujos y subir foto ----------
const HomeStep = ({ saves, canPersist, error, onResume, onDelete, onStarter, onFile }) => {
  const { t } = useTranslation();
  return (
    <div className="jg-home">
      <p className="jg-intro">{t('games.jigsaw.intro')}</p>
      {saves.length > 0 && (
        <>
          <h3 className="jg-subtitle">{t('games.jigsaw.saved')}</h3>
          <ul className="jg-saves">
            {saves.map((s) => (
              <li key={s.id} className="jg-save">
                <button type="button" className="jg-save-open" onClick={() => onResume(s)}>
                  <img src={s.thumb} alt="" />
                  <span className="jg-save-info">
                    <strong>{t('games.jigsaw.pieces', { count: s.cols * s.rows })}</strong>
                    <span>{t('games.jigsaw.progress', { pct: Math.round((s.progress || 0) * 100) })}</span>
                    <span className="jg-save-go">{t('games.jigsaw.continue')} ▶</span>
                  </span>
                </button>
                <button type="button" className="jg-save-del" onClick={() => onDelete(s)} aria-label={t('games.jigsaw.delete')} title={t('games.jigsaw.delete')}>🗑</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3 className="jg-subtitle">{t('games.jigsaw.pick')}</h3>
      <ul className="jg-starters">
        <li>
          <label className="jg-upload">
            <input type="file" accept="image/*" onChange={onFile} />
            <span className="jg-upload-icon" aria-hidden="true">📷</span>
            <span>{t('games.jigsaw.upload')}</span>
          </label>
        </li>
        {STARTERS.map((s) => (
          <li key={s.id}>
            <button type="button" className="jg-starter" onClick={() => onStarter(s.id)}>
              <img src={starterUrl(s.id)} alt="" loading="lazy" />
              <span>{t(`games.jigsaw.starters.${s.id}`)}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && <p className="jg-error" role="alert">{t('games.jigsaw.badImage')}</p>}
      <p className="jg-note">{t('games.jigsaw.uploadHint')}</p>
      {!canPersist && <p className="jg-note">{t('games.jigsaw.noSave')}</p>}
    </div>
  );
};

const Jigsaw = () => {
  const { t } = useTranslation();
  // Con cookies de preferencias o con un jugador con sesión iniciada, las partidas quedan en el navegador.
  const canPersist = useCanPersist();
  const [step, setStep] = useState('home');
  const [saves, setSaves] = useState([]);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null); // { img, url } de la foto subida, para recortarla
  // Imagen elegida: { kind: 'starter', id, aspect } o { kind: 'photo', blob, url, thumb, aspect }.
  const [source, setSource] = useState(null);
  const [prefs, setPrefsState] = useState(() => loadPrefs(canPersist));
  const [game, setGame] = useState(null); // { id, puzzle, saved, meta }
  const urls = useRef(new Set());
  // Partida que estaba en la mesa al cerrar el juego: al volver se abre sola.
  const [openId, setOpenId] = useResumeState('jigsaw', 'open', null);
  const autoTried = useRef(false);
  const [restoring, setRestoring] = useState(() => !!openId);

  const setPrefs = useCallback((p) => { setPrefsState(p); savePrefs(p, canPersist); }, [canPersist]);
  const refresh = useCallback(() => listSaves(canPersist)
    .then((list) => { setSaves(list); return list; })
    .catch(() => { setSaves([]); return []; }), [canPersist]);
  useEffect(() => { refresh(); setPrefsState(loadPrefs(canPersist)); }, [canPersist, refresh]);
  const track = (url) => { urls.current.add(url); return url; };
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(false);
    try {
      if (!file.type.startsWith('image/')) throw new Error('type');
      const url = track(URL.createObjectURL(file));
      const img = await loadImage(url);
      if (!img.naturalWidth || !img.naturalHeight) throw new Error('size');
      setPhoto({ img, url });
      setStep('crop');
    } catch {
      setError(true);
    }
  };

  const onCropped = async (canvas) => {
    setBusy(true);
    const blob = await toBlob(canvas);
    const url = blob ? track(URL.createObjectURL(blob)) : canvas.toDataURL('image/jpeg', 0.88);
    setSource({ kind: 'photo', blob, url, thumb: thumbnail(canvas, 240), aspect: canvas.width / canvas.height });
    setBusy(false);
    setStep('options');
  };

  // Prepara la imagen al tamaño del puzzle y abre la mesa (partida nueva o guardada).
  const openGame = async (meta, saved) => {
    setBusy(true);
    setError(false);
    try {
      const url = meta.source.kind === 'starter' ? starterUrl(meta.source.id) : meta.source.url;
      const img = await loadImage(url);
      const { canvas, cw, ch } = rasterize(img, meta.cols, meta.rows, meta.aspect);
      setGame({
        id: meta.id,
        meta,
        saved,
        puzzle: { image: canvas, cols: meta.cols, rows: meta.rows, cw, ch, style: meta.style, rotate: meta.rotate, seed: meta.seed },
      });
      setStep('play');
      setOpenId(meta.id);
    } catch {
      setError(true);
      setStep('home');
    } finally {
      setBusy(false);
    }
  };

  const start = (src = source, again = false) => {
    const { cols, rows } = gridFor(prefs.size, src.aspect);
    const meta = {
      id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      source: src.kind === 'starter' ? { kind: 'starter', id: src.id } : { kind: 'photo', url: src.url },
      blob: src.blob || null,
      thumb: src.kind === 'starter' ? starterUrl(src.id) : src.thumb,
      dataUrl: src.kind === 'photo' && !src.blob ? src.url : null, // sin Blob, la foto va como data:
      aspect: src.aspect, cols, rows,
      style: prefs.style, rotate: prefs.rotate, theme: prefs.theme,
      seed: newSeed(), // un corte nuevo en cada partida
    };
    if (again && game) Object.assign(meta, { cols: game.meta.cols, rows: game.meta.rows, style: game.meta.style, rotate: game.meta.rotate, theme: game.meta.theme });
    openGame(meta, null);
  };

  const resume = (s) => {
    const blob = s.source.kind === 'starter' ? null : photoOf(s);
    const src = s.source.kind === 'starter'
      ? s.source
      : { kind: 'photo', url: blob ? track(URL.createObjectURL(blob)) : s.dataUrl || s.source.url };
    const { photo: _photo, ...rest } = s;
    const meta = { ...rest, blob, source: src };
    setSource({ ...src, blob, thumb: s.thumb, aspect: s.aspect });
    openGame(meta, { board: s.board, elapsed: s.elapsed, moves: s.moves });
  };

  const removeSave = async (s) => {
    await deleteSave(s.id, canPersist);
    refresh();
  };

  const metaRef = useRef(null);
  metaRef.current = game?.meta;
  const onSave = useCallback((snap) => {
    const m = metaRef.current;
    if (!m) return;
    // Lo que se guarda: la imagen (foto como JPEG o id del dibujo), la semilla y la mesa.
    const record = {
      id: m.id,
      source: m.source.kind === 'starter' ? m.source : { kind: 'photo' },
      blob: m.blob || null,
      dataUrl: m.blob ? null : m.dataUrl || null,
      thumb: m.thumb,
      aspect: m.aspect, cols: m.cols, rows: m.rows, style: m.style, rotate: m.rotate, theme: m.theme, seed: m.seed,
      board: snap.board, elapsed: snap.elapsed, moves: snap.moves, progress: snap.progress,
      updatedAt: Date.now(),
    };
    putSave(record, canPersist).catch(() => {});
  }, [canPersist]);

  const onFinished = useCallback(() => {
    const m = metaRef.current;
    if (m) deleteSave(m.id, canPersist).catch(() => {});
    setOpenId(null);
  }, [canPersist, setOpenId]);

  // Al volver al juego: si se cerró con un puzzle en la mesa, se sigue con él.
  useEffect(() => {
    if (autoTried.current || !openId) return;
    autoTried.current = true;
    refresh().then((list) => {
      const s = list.find((x) => x.id === openId);
      if (s) resume(s);
      else setOpenId(null);
      setRestoring(false);
    });
    // Solo al abrir el juego.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toMenu = () => {
    setGame(null);
    setStep('home');
    setOpenId(null);
    // Deja que la mesa guarde al desmontarse antes de leer la lista.
    setTimeout(refresh, 150);
  };

  if (busy || restoring) return <p className="jg-loading-page">{t('games.jigsaw.loading')}</p>;

  if (step === 'play' && game) {
    return (
      <JigsawBoard
        key={game.id}
        puzzle={game.puzzle}
        saved={game.saved}
        theme={game.meta.theme}
        onSave={onSave}
        onFinished={onFinished}
        onMenu={toMenu}
        onAgain={() => start(source, true)}
      />
    );
  }
  if (step === 'crop' && photo) {
    return <CropStep photo={photo} onDone={onCropped} onBack={() => setStep('home')} />;
  }
  if (step === 'options' && source) {
    return <OptionsStep source={source} prefs={prefs} setPrefs={setPrefs} onStart={() => start()} onBack={() => setStep(source.kind === 'photo' && photo ? 'crop' : 'home')} />;
  }
  return (
    <HomeStep
      saves={saves}
      canPersist={canPersist}
      error={error}
      onResume={resume}
      onDelete={removeSave}
      onStarter={(id) => { setSource({ kind: 'starter', id, aspect: STARTER_ASPECT }); setStep('options'); }}
      onFile={onFile}
    />
  );
};

export default Jigsaw;
