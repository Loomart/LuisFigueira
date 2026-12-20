import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/useAuth';
import { SHELLS, ageOf, mood as moodOf, stage as stageOf } from '../../games/tamagotchi/engine';
import { PetSprite, PoopSprite } from '../../games/tamagotchi/sprites';
import { useTamagotchi } from './useTamagotchi';
import './Tamagotchi.css';

const HIDDEN_ON = ['/games', '/panel-privado-8743'];
const SIZE = 64;
const GROUND = 8;
const PANEL_W = 268;

// Iconos del menú, como en el aparato de siempre: comer, jugar, limpiar, medicina, luz y estado.
// Como en el aparato de verdad, los iconos van repartidos: cuatro arriba y tres debajo de la pantalla.
const MENU = [
  { id: 'meal', icon: '🍙' },
  { id: 'snack', icon: '🍬' },
  { id: 'play', icon: '🎾' },
  { id: 'clean', icon: '🚽' },
  { id: 'medicine', icon: '💊' },
  { id: 'sleep', icon: '💡' },
  { id: 'status', icon: '❤️' },
];
const TOP = MENU.slice(0, 4);
const BOTTOM = MENU.slice(4);

const Hearts = ({ value, label }) => {
  const full = Math.round(value / 25);
  return (
    <div className="tama-hearts" role="img" aria-label={`${label}: ${full}/4`}>
      <span>{label}</span>
      <b aria-hidden="true">{[0, 1, 2, 3].map((i) => <i key={i} className={i < full ? 'on' : ''}>♥</i>)}</b>
    </div>
  );
};

const formatAge = (ms, t) => {
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return t('tamagotchi.age.minutes', { count: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 48) return t('tamagotchi.age.hours', { count: hours });
  return t('tamagotchi.age.days', { count: Math.floor(hours / 24) });
};

function Device({ pet, now, onCare, onRestart, onPaint, onClose, onHide, left, bottom }) {
  const { t } = useTranslation();
  const [sel, setSel] = useState(0);
  const [msg, setMsg] = useState('');
  const stage = stageOf(pet, now);
  const mood = moodOf(pet);
  const item = MENU[sel];

  const run = (id) => {
    if (id === 'status') { setMsg(''); return; }
    const res = onCare(id);
    setMsg(t(`tamagotchi.msg.${res.reason}`));
  };

  // Botones A (siguiente icono), B (aceptar) y C (cerrar), también con el teclado.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setSel((s) => (s + 1) % MENU.length);
      else if (e.key === 'ArrowLeft') setSel((s) => (s + MENU.length - 1) % MENU.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const icon = (m) => {
    const i = MENU.indexOf(m);
    return (
      <button
        key={m.id}
        type="button"
        className={`tama-icon${i === sel ? ' on' : ''}`}
        aria-label={t(`tamagotchi.actions.${m.id}`)}
        aria-pressed={i === sel}
        onClick={() => { setSel(i); run(m.id); }}
      >
        {m.icon}
      </button>
    );
  };

  return (
    <div className="tama-device" data-shell={pet.shell} style={{ left, bottom }} role="dialog" aria-label={t('tamagotchi.title')}>
      <div className="tama-menu tama-menu-top" role="toolbar" aria-label={t('tamagotchi.menu')}>{TOP.map(icon)}</div>
      <div className={`tama-lcd${pet.sleeping ? ' night' : ''}`}>
        {item.id === 'status' && !pet.dead ? (
          <div className="tama-status">
            <p>{t(`tamagotchi.stages.${stage}`)} · {formatAge(ageOf(pet, now), t)}</p>
            <Hearts value={pet.hunger} label={t('tamagotchi.stats.hunger')} />
            <Hearts value={pet.fun} label={t('tamagotchi.stats.fun')} />
            <Hearts value={pet.energy} label={t('tamagotchi.stats.energy')} />
            <Hearts value={pet.health} label={t('tamagotchi.stats.health')} />
            <p className="tama-small">{t('tamagotchi.generation', { n: pet.generation })}</p>
          </div>
        ) : (
          <div className={`tama-view mood-${mood}`}>
            <PetSprite stage={stage} kind={pet.kind} mood={mood} />
            {Array.from({ length: pet.poops }, (_, i) => <span key={i} className="tama-poop-slot" style={{ '--i': i }}><PoopSprite /></span>)}
            {pet.sleeping && (
              <>
                <span className="tama-zzz" aria-hidden="true">Z z z</span>
                <span className="tama-moon" aria-hidden="true">🌙</span>
                <span className="tama-star s1" aria-hidden="true">✦</span>
                <span className="tama-star s2" aria-hidden="true">✦</span>
                <span className="tama-star s3" aria-hidden="true">✦</span>
              </>
            )}
            {pet.sick && <span className="tama-skull" aria-hidden="true">☠</span>}
            <p className="tama-note" aria-live="polite">
              {pet.dead ? t('tamagotchi.dead') : msg || t(`tamagotchi.moods.${stage === 'egg' ? 'egg' : mood}`)}
            </p>
          </div>
        )}
      </div>
      <div className="tama-menu tama-menu-bottom" role="toolbar" aria-label={t('tamagotchi.menu')}>{BOTTOM.map(icon)}</div>
      <div className="tama-buttons">
        <button type="button" onClick={() => setSel((s) => (s + 1) % MENU.length)} aria-label={t('tamagotchi.buttons.a')}>A</button>
        <button type="button" onClick={() => (pet.dead ? onRestart() : run(item.id))} aria-label={t('tamagotchi.buttons.b')}>B</button>
        <button type="button" onClick={onClose} aria-label={t('tamagotchi.buttons.c')}>C</button>
      </div>
      <div className="tama-colors" role="group" aria-label={t('tamagotchi.color')}>
        {SHELLS.map((c) => (
          <button
            key={c}
            type="button"
            className={`tama-swatch${pet.shell === c ? ' on' : ''}`}
            data-shell={c}
            aria-label={t(`tamagotchi.colors.${c}`)}
            aria-pressed={pet.shell === c}
            title={t(`tamagotchi.colors.${c}`)}
            onClick={() => onPaint(c)}
          />
        ))}
      </div>
      <div className="tama-foot">
        {pet.dead && <button type="button" className="tama-link" onClick={onRestart}>{t('tamagotchi.newEgg')}</button>}
        <button type="button" className="tama-link" onClick={onHide}>{t('tamagotchi.hide')}</button>
      </div>
    </div>
  );
}

/**
 * Tamagotchi: una mascota de píxeles que pasea y salta por la web mientras hay una sesión iniciada.
 * Se arrastra, y al tocarla se abre el aparato (huevo con pantalla, iconos y tres botones).
 * Su estado vive en la cuenta (tabla `tamagotchi`).
 */
export default function Tamagotchi() {
  const { user } = useAuth() || {};
  const { pathname } = useLocation();
  const hiddenHere = HIDDEN_ON.some((p) => pathname.startsWith(p));
  const { status, pet, now, care, restart, paint } = useTamagotchi(hiddenHere ? null : user?.id ?? null);
  if (hiddenHere || status !== 'ready' || !pet) return null;
  return <Roamer pet={pet} now={now} care={care} restart={restart} paint={paint} />;
}

function Roamer({ pet, now, care, restart, paint }) {
  const { t } = useTranslation();
  const reduced = useMemo(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, []);
  const [x, setX] = useState(() => Math.max(GROUND, Math.round(window.innerWidth * 0.55)));
  const [y, setY] = useState(GROUND);
  const [face, setFace] = useState(1);
  const [action, setAction] = useState('idle'); // idle | walk | jump
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);

  const stage = stageOf(pet, now);
  const mood = moodOf(pet);
  const still = reduced || open || dragging || pet.sleeping || pet.dead || stage === 'egg';

  const maxX = () => Math.max(GROUND, window.innerWidth - SIZE - GROUND);

  // Cada pocos segundos decide: pasear, saltar o quedarse quieta.
  useEffect(() => {
    if (still) { setAction('idle'); return undefined; }
    let timer;
    const next = () => {
      const r = Math.random();
      if (r < 0.5) {
        const target = Math.round(GROUND + Math.random() * (maxX() - GROUND));
        setX((cur) => { setFace(target >= cur ? 1 : -1); return target; });
        setAction('walk');
        timer = setTimeout(() => { setAction('idle'); timer = setTimeout(next, 1500 + Math.random() * 2500); }, 2600);
      } else if (r < 0.8) {
        setAction('jump');
        timer = setTimeout(() => { setAction('idle'); timer = setTimeout(next, 1200 + Math.random() * 2500); }, 900);
      } else {
        setAction('idle');
        timer = setTimeout(next, 2000 + Math.random() * 3000);
      }
    };
    timer = setTimeout(next, 800);
    return () => clearTimeout(timer);
  }, [still]);

  // Si se encoge la ventana, no se queda fuera de la pantalla.
  useEffect(() => {
    const fit = () => setX((cur) => Math.min(cur, maxX()));
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, ox: x, oy: y, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (!d.moved && Math.hypot(dx, dy) > 6) { d.moved = true; setDragging(true); setAction('idle'); }
    if (d.moved) {
      setX(Math.min(maxX(), Math.max(GROUND, d.ox + dx)));
      setY(Math.min(window.innerHeight - SIZE - GROUND, Math.max(GROUND, d.oy - dy)));
    }
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved) { setDragging(false); setY(GROUND); } // al soltarla cae al suelo
    else setOpen((o) => !o);
  };
  const onKeyDown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen((o) => !o); } };

  const close = useCallback(() => setOpen(false), []);
  const needs = !pet.dead && stage !== 'egg' && (pet.hunger < 25 || pet.poops >= 2 || pet.sick || pet.fun < 20);

  if (hidden) return null;
  const panelLeft = Math.min(Math.max(8, x + SIZE / 2 - PANEL_W / 2), Math.max(8, window.innerWidth - PANEL_W - 8));
  const panelBottom = Math.min(y + SIZE + 8, Math.max(8, window.innerHeight - 440));

  return (
    <>
      <div
        className={`tama-pet ${action}${dragging ? ' dragging' : ''}${pet.dead ? ' dead' : ''}${pet.sleeping ? ' asleep' : ''}`}
        style={{ left: x, bottom: y, '--face': face }}
      >
        <button
          type="button"
          className="tama-hit"
          aria-label={t('tamagotchi.pet')}
          aria-expanded={open}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <span className="tama-body">
            <PetSprite stage={stage} kind={pet.kind} mood={mood} />
          </span>
          {needs && <span className="tama-alert" aria-hidden="true">!</span>}
          {pet.sleeping && <span className="tama-zzz" aria-hidden="true">Z z</span>}
        </button>
        <span className="tama-shadow" aria-hidden="true" />
      </div>
      {open && (
        <Device
          pet={pet}
          now={now}
          onCare={care}
          onRestart={restart}
          onPaint={paint}
          onClose={close}
          onHide={() => { setOpen(false); setHidden(true); }}
          left={panelLeft}
          bottom={panelBottom}
        />
      )}
    </>
  );
}
