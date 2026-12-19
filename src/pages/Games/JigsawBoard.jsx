import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cutPuzzle } from '../../games/jigsaw/cut';
import {
  newBoard, restore, serialize, toLocal, bringToFront, moveGroup, rotateGroup, dropGroup, progressOf, isDone,
} from '../../games/jigsaw/board';
import { thumbnail } from '../../games/jigsaw/image';
import { playSnap, playDone } from '../../games/jigsaw/sound';

const TAP_PX = 7; // menos que esto entre bajar y subir el dedo es un toque (gira la pieza)
const TAP_MS = 400;
const SAVE_MS = 700;

const formatTime = (ms) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

// Dibuja cada pieza una vez en su propio lienzo (imagen recortada + relieve); luego solo se copian.
const buildBitmaps = (image, cut, cw, ch) => {
  const { pieces, pad, k } = cut;
  const bw = Math.ceil(cw + 2 * pad);
  const bh = Math.ceil(ch + 2 * pad);
  const lw = Math.min(3, Math.max(1.2, k * 0.012));
  return pieces.map((p) => {
    const bx = p.col * cw - pad;
    const by = p.row * ch - pad;
    const c = document.createElement('canvas');
    c.width = bw; c.height = bh;
    const g = c.getContext('2d');
    g.translate(-bx, -by);
    g.save();
    g.clip(p.path);
    // Solo el trozo de imagen que hace falta (recortado a los bordes de la imagen).
    const sx = Math.max(0, bx); const sy = Math.max(0, by);
    const sw = Math.min(image.width, bx + bw) - sx; const sh = Math.min(image.height, by + bh) - sy;
    if (sw > 0 && sh > 0) g.drawImage(image, sx, sy, sw, sh, sx, sy, sw, sh);
    g.lineWidth = lw * 2;
    g.translate(-lw * 0.5, -lw * 0.5);
    g.strokeStyle = 'rgba(255,255,255,0.45)';
    g.stroke(p.path);
    g.translate(lw, lw);
    g.strokeStyle = 'rgba(0,0,0,0.38)';
    g.stroke(p.path);
    g.restore();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.stroke(p.path);
    return { canvas: c, x: bx, y: by };
  });
};

/**
 * Mesa del puzzle: lienzo con zoom y desplazamiento, piezas que se arrastran, encajan y (si `rotate`)
 * giran al tocarlas. Avisa a `onSave` con el estado para guardarlo y a `onFinished` al terminar.
 */
const JigsawBoard = ({ puzzle, saved, theme, onSave, onFinished, onMenu, onAgain }) => {
  const { t } = useTranslation();
  const { image, cols, rows, cw, ch, style, rotate, seed } = puzzle;
  const W = cols * cw;
  const H = rows * ch;
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const cut = useMemo(() => cutPuzzle({ cols, rows, cw, ch, style, seed }), [cols, rows, cw, ch, style, seed]);
  const board = useMemo(
    () => (saved?.board && restore({ cols, rows, cw, ch }, saved.board)) || newBoard({ cols, rows, cw, ch, rotate, seed }),
    // La mesa se monta una vez por partida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [puzzle]
  );
  const preview = useMemo(() => thumbnail(image, 360), [image]);
  const bitmaps = useRef(null);
  const [ready, setReady] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [ghost, setGhost] = useState(false);
  const [edgesOnly, setEdgesOnly] = useState(false);
  const [full, setFull] = useState(false);
  const [done, setDone] = useState(() => isDone(board));
  const [progress, setProgress] = useState(() => progressOf(board));
  const elapsed = useRef(saved?.elapsed || 0);
  const moves = useRef(saved?.moves || 0);
  const [clock, setClock] = useState(elapsed.current);

  const cam = useRef({ x: 0, y: 0, z: 1, fit: 1 });
  const view = useRef({ w: 1, h: 1, dpr: 1 });
  const frame = useRef(0);
  const active = useRef(null); // grupo que se arrastra
  const flags = useRef({ ghost, edgesOnly });
  flags.current = { ghost, edgesOnly };

  // ---- Dibujo ----
  const hidden = useCallback((g) => (
    flags.current.edgesOnly && !g.locked && !g.pieces.some((p) => cut.pieces[p].edge)
  ), [cut]);

  const draw = useCallback(() => {
    frame.current = 0;
    const cv = canvasRef.current;
    const bm = bitmaps.current;
    if (!cv || !bm) return;
    const ctx = cv.getContext('2d');
    const { w, h, dpr } = view.current;
    const c = cam.current;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w * dpr, h * dpr);
    ctx.setTransform(dpr * c.z, 0, 0, dpr * c.z, -c.x * c.z * dpr, -c.y * c.z * dpr);
    // Marco donde va el puzzle.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 0, W, H);
    if (flags.current.ghost) {
      ctx.globalAlpha = 0.25;
      ctx.drawImage(image, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    ctx.lineWidth = Math.max(2, 2 / c.z);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.strokeRect(0, 0, W, H);
    const drawGroup = (g) => {
      ctx.save();
      ctx.translate(g.x, g.y);
      if (g.q) ctx.rotate((g.q * Math.PI) / 2);
      g.pieces.forEach((p) => { const b = bm[p]; ctx.drawImage(b.canvas, b.x, b.y); });
      ctx.restore();
    };
    board.order.forEach((id) => {
      const g = board.byId.get(id);
      if (hidden(g)) return;
      if (active.current?.id === id) {
        // Sombra solo para el grupo que se lleva: una pasada con sombra y otra encima sin ella.
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 14 * dpr;
        ctx.shadowOffsetX = 4 * dpr;
        ctx.shadowOffsetY = 6 * dpr;
        drawGroup(g);
        ctx.restore();
      }
      drawGroup(g);
    });
  }, [board, image, W, H, hidden]);

  const redraw = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => { redraw(); }, [ghost, edgesOnly, redraw]);

  // ---- Cámara ----
  const zoomLimits = () => {
    const k = Math.min(cw, ch);
    return [cam.current.fit * 0.6, Math.max(cam.current.fit * 4, 320 / k)];
  };
  const fitView = useCallback(() => {
    const { w, h } = view.current;
    // Todo lo que hay en la mesa: el marco y todas las piezas.
    let x0 = Math.min(0, board.table.x); let y0 = Math.min(0, board.table.y);
    let x1 = Math.max(W, board.table.x + board.table.w); let y1 = Math.max(H, board.table.y + board.table.h);
    if (isDone(board)) { x0 = 0; y0 = 0; x1 = W; y1 = H; }
    const pad = Math.min(cw, ch) * 0.3;
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const z = Math.min(w / (x1 - x0), h / (y1 - y0));
    cam.current = { z, fit: z, x: x0 - (w / z - (x1 - x0)) / 2, y: y0 - (h / z - (y1 - y0)) / 2 };
    redraw();
  }, [board, W, H, cw, ch, redraw]);

  const zoomAt = (sx, sy, factor) => {
    const c = cam.current;
    const [lo, hi] = zoomLimits();
    const z = Math.min(hi, Math.max(lo, c.z * factor));
    const wx = sx / c.z + c.x; const wy = sy / c.z + c.y;
    c.x = wx - sx / z; c.y = wy - sy / z; c.z = z;
    redraw();
  };

  // Tamaño del lienzo al tamaño de su caja (y al cambiar a pantalla completa).
  useEffect(() => {
    const wrap = wrapRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cv) return undefined;
    let first = true;
    const resize = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      view.current = { w: Math.max(1, r.width), h: Math.max(1, r.height), dpr };
      cv.width = Math.round(view.current.w * dpr);
      cv.height = Math.round(view.current.h * dpr);
      if (first) { first = false; fitView(); } else redraw();
    };
    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(wrap);
    return () => ro?.disconnect();
  }, [fitView, redraw]);

  // Piezas: se cortan tras el primer pintado (con 1000 piezas tarda un momento).
  useEffect(() => {
    const id = setTimeout(() => {
      bitmaps.current = buildBitmaps(image, cut, cw, ch);
      setReady(true);
      redraw();
    }, 30);
    return () => clearTimeout(id);
  }, [image, cut, cw, ch, redraw]);

  useEffect(() => () => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, []);

  // ---- Guardar ----
  const saveTimer = useRef(0);
  const snapshot = useCallback(() => ({
    board: serialize(board), elapsed: elapsed.current, moves: moves.current, progress: progressOf(board),
  }), [board]);
  const saveNow = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = 0;
    if (!isDone(board)) onSave(snapshot());
  }, [board, onSave, snapshot]);
  const saveSoon = useCallback(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(saveNow, SAVE_MS);
  }, [saveNow]);
  const saveRef = useRef(saveNow);
  saveRef.current = saveNow;
  useEffect(() => {
    const onHide = () => { if (document.hidden) saveRef.current(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onHide);
      saveRef.current(); // al cerrar el juego o volver al menú
    };
  }, []);

  // ---- Reloj (solo cuenta con la pestaña visible y el puzzle sin acabar) ----
  useEffect(() => {
    if (done) return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      if (!document.hidden) elapsed.current += Math.min(2000, now - last);
      last = now;
      setClock(elapsed.current);
    }, 1000);
    const autosave = setInterval(() => saveRef.current(), 15000);
    return () => { clearInterval(id); clearInterval(autosave); };
  }, [done]);

  const finishMove = useCallback((id) => {
    const tol = Math.min(cw, ch) * 0.28;
    const res = dropGroup(board, id, tol);
    if (res.joined || res.locked) playSnap();
    setProgress(progressOf(board));
    if (isDone(board)) {
      setDone(true);
      playDone();
      clearTimeout(saveTimer.current);
      onFinished({ elapsed: elapsed.current, moves: moves.current });
      fitView();
    } else {
      saveSoon();
    }
  }, [board, cw, ch, onFinished, saveSoon, fitView]);

  // ---- Punteros: arrastrar piezas, mover la mesa, pellizcar para acercar ----
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const toWorld = (sx, sy) => [sx / cam.current.z + cam.current.x, sy / cam.current.z + cam.current.y];
  const localPoint = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const hitCtx = useMemo(() => document.createElement('canvas').getContext('2d'), []);
  const hitTest = (wx, wy) => {
    const { pad } = cut;
    for (let i = board.order.length - 1; i >= 0; i -= 1) {
      const g = board.byId.get(board.order[i]);
      if (g.locked || hidden(g)) continue;
      const [lx, ly] = toLocal(g, wx, wy);
      for (const p of g.pieces) {
        const pc = cut.pieces[p];
        const x0 = pc.col * cw - pad; const y0 = pc.row * ch - pad;
        if (lx < x0 || ly < y0 || lx > x0 + cw + 2 * pad || ly > y0 + ch + 2 * pad) continue;
        if (hitCtx.isPointInPath(pc.path, lx, ly)) return g.id;
      }
    }
    return null;
  };

  const endDrag = (tap) => {
    const a = active.current;
    if (!a) return;
    active.current = null;
    if (tap && rotate) {
      rotateGroup(board, a.id, a.wx, a.wy);
      moves.current += 1;
      finishMove(a.id);
    } else if (a.moved) {
      moves.current += 1;
      finishMove(a.id);
    }
    redraw();
  };

  const onPointerDown = (e) => {
    if (!ready || done) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [sx, sy] = localPoint(e);
    pointers.current.set(e.pointerId, [sx, sy]);
    if (pointers.current.size === 1) {
      const [wx, wy] = toWorld(sx, sy);
      const id = hitTest(wx, wy);
      if (id != null) {
        bringToFront(board, id);
        active.current = { id, wx, wy, sx, sy, t0: performance.now(), moved: false };
        gesture.current = { type: 'drag' };
        redraw();
      } else {
        gesture.current = { type: 'pan', sx, sy, cx: cam.current.x, cy: cam.current.y };
      }
    } else if (pointers.current.size === 2) {
      if (active.current) endDrag(false);
      const [[ax, ay], [bx, by]] = [...pointers.current.values()];
      const mx = (ax + bx) / 2; const my = (ay + by) / 2;
      gesture.current = {
        type: 'pinch', d0: Math.hypot(ax - bx, ay - by) || 1, z0: cam.current.z, world: toWorld(mx, my),
      };
    }
  };

  const onPointerMove = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    const [sx, sy] = localPoint(e);
    pointers.current.set(e.pointerId, [sx, sy]);
    const gs = gesture.current;
    if (!gs) return;
    if (gs.type === 'drag' && active.current) {
      const a = active.current;
      if (!a.moved && Math.hypot(sx - a.sx, sy - a.sy) < TAP_PX) return;
      a.moved = true;
      const [wx, wy] = toWorld(sx, sy);
      moveGroup(board, a.id, wx - a.wx, wy - a.wy);
      a.wx = wx; a.wy = wy;
      redraw();
    } else if (gs.type === 'pan') {
      cam.current.x = gs.cx - (sx - gs.sx) / cam.current.z;
      cam.current.y = gs.cy - (sy - gs.sy) / cam.current.z;
      redraw();
    } else if (gs.type === 'pinch' && pointers.current.size >= 2) {
      const [[ax, ay], [bx, by]] = [...pointers.current.values()];
      const mx = (ax + bx) / 2; const my = (ay + by) / 2;
      const [lo, hi] = zoomLimits();
      const z = Math.min(hi, Math.max(lo, gs.z0 * (Math.hypot(ax - bx, ay - by) / gs.d0)));
      cam.current.z = z;
      cam.current.x = gs.world[0] - mx / z;
      cam.current.y = gs.world[1] - my / z;
      redraw();
    }
  };

  const onPointerUp = (e) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const gs = gesture.current;
    if (gs?.type === 'drag') {
      const a = active.current;
      const tap = a && !a.moved && performance.now() - a.t0 < TAP_MS && e.type === 'pointerup';
      endDrag(tap);
      gesture.current = null;
    } else if (gs?.type === 'pinch') {
      // Queda un dedo: sigue moviendo la mesa con él.
      const rest = [...pointers.current.values()][0];
      gesture.current = rest ? { type: 'pan', sx: rest[0], sy: rest[1], cx: cam.current.x, cy: cam.current.y } : null;
    } else if (pointers.current.size === 0) {
      gesture.current = null;
    }
  };

  // Rueda del ratón o del panel táctil: acercar/alejar donde está el puntero.
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return undefined;
    const onWheel = (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
    };
    cv.addEventListener('wheel', onWheel, { passive: false });
    return () => cv.removeEventListener('wheel', onWheel);
  });

  // En pantalla completa, Escape sale de ella (sin cerrar el juego).
  useEffect(() => {
    if (!full) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); setFull(false); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [full]);

  const zoomButton = (factor) => zoomAt(view.current.w / 2, view.current.h / 2, factor);
  const pct = Math.round(progress * 100);
  const total = cols * rows;

  return (
    <div className={`jg-play${full ? ' is-full' : ''}`}>
      <div className="jg-toolbar" role="toolbar" aria-label={t('games.jigsaw.play.tools')}>
        <button type="button" className="jg-tool" onClick={onMenu} title={t('games.jigsaw.play.menu')} aria-label={t('games.jigsaw.play.menu')}>☰</button>
        <button type="button" className={`jg-tool${showPreview ? ' is-on' : ''}`} onClick={() => setShowPreview((v) => !v)} aria-pressed={showPreview} title={t('games.jigsaw.play.preview')} aria-label={t('games.jigsaw.play.preview')}>🖼️</button>
        <button type="button" className={`jg-tool${ghost ? ' is-on' : ''}`} onClick={() => setGhost((v) => !v)} aria-pressed={ghost} title={t('games.jigsaw.play.ghost')} aria-label={t('games.jigsaw.play.ghost')}>👻</button>
        <button type="button" className={`jg-tool${edgesOnly ? ' is-on' : ''}`} onClick={() => setEdgesOnly((v) => !v)} aria-pressed={edgesOnly} title={t('games.jigsaw.play.edges')} aria-label={t('games.jigsaw.play.edges')}>🔲</button>
        <span className="jg-tool-gap" />
        <button type="button" className="jg-tool" onClick={() => zoomButton(1 / 1.35)} title={t('games.jigsaw.play.zoomOut')} aria-label={t('games.jigsaw.play.zoomOut')}>−</button>
        <button type="button" className="jg-tool" onClick={() => zoomButton(1.35)} title={t('games.jigsaw.play.zoomIn')} aria-label={t('games.jigsaw.play.zoomIn')}>+</button>
        <button type="button" className="jg-tool" onClick={fitView} title={t('games.jigsaw.play.fit')} aria-label={t('games.jigsaw.play.fit')}>⤢</button>
        <button type="button" className={`jg-tool${full ? ' is-on' : ''}`} onClick={() => setFull((v) => !v)} aria-pressed={full} title={t(full ? 'games.jigsaw.play.exitFull' : 'games.jigsaw.play.full')} aria-label={t(full ? 'games.jigsaw.play.exitFull' : 'games.jigsaw.play.full')}>⛶</button>
      </div>
      <div className="jg-status" aria-live="polite">
        <span>⏱ {formatTime(clock)}</span>
        <span>{t('games.jigsaw.play.joined', { pct })}</span>
        <span>{t('games.jigsaw.pieces', { count: total })}</span>
      </div>
      <div ref={wrapRef} className={`jg-board jg-theme-${theme}`}>
        <canvas
          ref={canvasRef}
          className="jg-canvas"
          role="img"
          aria-label={t('games.jigsaw.play.boardLabel', { n: total })}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(e) => e.preventDefault()}
        />
        {!ready && <p className="jg-loading">{t('games.jigsaw.loading')}</p>}
        {showPreview && (
          <button type="button" className="jg-preview" onClick={() => setShowPreview(false)} aria-label={t('games.jigsaw.play.preview')}>
            <img src={preview} alt="" />
          </button>
        )}
        {done && (
          <div className="jg-done" role="status">
            <p className="jg-done-title">🎉 {t('games.jigsaw.done.title')}</p>
            <p>{t('games.jigsaw.done.stats', { n: total, time: formatTime(elapsed.current) })}</p>
            <div className="jg-done-actions">
              <button type="button" className="jg-btn jg-btn-main" onClick={onAgain}>{t('games.jigsaw.done.again')}</button>
              <button type="button" className="jg-btn" onClick={onMenu}>{t('games.jigsaw.done.other')}</button>
            </div>
          </div>
        )}
      </div>
      <p className="jg-help">{t('games.jigsaw.play.help')}{rotate ? ` ${t('games.jigsaw.play.rotateHelp')}` : ''}</p>
    </div>
  );
};

export default JigsawBoard;
