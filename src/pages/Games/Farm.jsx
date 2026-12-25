import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSpeech from '../../hooks/useSpeech';
import { useCanPersist } from '../../hooks/useCanPersist';
import { useRankedScore } from '../../hooks/usePlayer';
import { useGameSettings } from '../../hooks/useGameSettings';
import { STORAGE_KEYS } from '../../config/constants';
import { createFarm } from '../../games/farm';
import { isChristmasSeason } from '../../config/christmas';
import {
  CROPS, ANIMALS, TREES, DECOR, PLOT_COUNT, plotPrice, xpForLevel, seasonAt,
} from '../../games/farm/catalog';
import {
  newFarm, sanitize, levelOf, tapPlot, tapPen, tapTree, tapPond, tapHouse, tapDecor, passTime, buyPlot, buyItem, whyNot,
  unlocksAt, cook, deliver, skipOrder, fillOrders, canDeliver, removeInfo, removeAt,
} from '../../games/farm/model';
import FarmBarn from './FarmBarn';
import './Farm.css';

// La granja se guarda en localStorage con consentimiento de preferencias o con la cuenta sincronizada
// (viaja con la cuenta, src/lib/progressSync.js); si no,
// vive en memoria mientras la página siga abierta.
let memoryFarm = null;
const loadFarm = (canPersist) => {
  if (canPersist) {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.FARM));
      if (raw) return sanitize(raw);
    } catch { /* no-op */ }
  }
  return memoryFarm || newFarm();
};
const saveFarm = (farm, canPersist) => {
  memoryFarm = farm;
  if (!canPersist) return;
  try { localStorage.setItem(STORAGE_KEYS.FARM, JSON.stringify(farm)); } catch { /* no-op */ }
};

// Al arrastrar el dedo por el campo solo se avisa de esto: nada de ventanas ni «está creciendo» a medio gesto.
const DRAG_MSGS = ['noCoins', 'seedLocked', 'pickSeed'];

const SHOP_TABS = ['animals', 'trees', 'decor', 'land'];
const KIND = { animals: 'animal', trees: 'tree', decor: 'decor' };
// El pinito solo se vende en Navidad (si ya está plantado, se queda).
const shopItems = (tab, snowy) => (tab === 'animals' ? ANIMALS
  : tab === 'trees' ? TREES.filter((x) => !x.season || snowy) : DECOR);
// Dibujo del artículo en la tienda: los árboles enseñan el árbol y lo que dan.
const shopEmoji = (tab, item) => (tab === 'trees' ? (item.id === 'pine' ? '🎄' : '🌳') : item.emoji);
const shopProduct = (tab, item) => (tab === 'trees' ? ` → ${item.emoji}` : item.product ? ` → ${item.product}` : '');

const Shop = ({ farm, snowy, onBuy, onBuyPlot, onClose, onRestart, startTab }) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState(startTab || 'animals');
  const [confirmRestart, setConfirmRestart] = useState(false);
  const level = levelOf(farm);
  const items = shopItems(tab, snowy);
  const kind = KIND[tab];
  const full = farm.unlocked >= PLOT_COUNT;
  const price = plotPrice(farm.unlocked);

  return (
    <div className="farm-overlay farm-overlay--panel" role="dialog" aria-modal="true" aria-label={t('games.farm.shop')}>
      <div className="farm-shop">
        <div className="farm-shop-head">
          <h3>🛒 {t('games.farm.shop')}</h3>
          <span className="farm-coins">🪙 {farm.coins}</span>
          <button type="button" className="farm-x" onClick={onClose} aria-label={t('games.farm.close')}>✕</button>
        </div>
        <div className="farm-tabs" role="tablist">
          {SHOP_TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`farm-tab${tab === id ? ' is-on' : ''}`}
              onClick={() => setTab(id)}
            >
              {t(`games.farm.tabs.${id}`)}
            </button>
          ))}
        </div>

        {tab === 'land' ? (
          <div className="farm-land">
            <p>{full ? t('games.farm.msg.landFull') : t('games.farm.landText', { done: farm.unlocked, total: PLOT_COUNT })}</p>
            {!full && (
              <button type="button" className="farm-btn farm-btn--primary" disabled={farm.coins < price} onClick={onBuyPlot}>
                🟫 {t('games.farm.buyPlot')} · 🪙 {price}
              </button>
            )}
            <div className="farm-restart">
              {!confirmRestart ? (
                <button type="button" className="farm-btn farm-btn--ghost" onClick={() => setConfirmRestart(true)}>
                  ⟲ {t('games.farm.restart')}
                </button>
              ) : (
                <>
                  <p>{t('games.farm.restartConfirm')}</p>
                  <button type="button" className="farm-btn" onClick={() => setConfirmRestart(false)}>{t('games.farm.no')}</button>
                  <button type="button" className="farm-btn farm-btn--danger" onClick={onRestart}>{t('games.farm.yes')}</button>
                </>
              )}
            </div>
          </div>
        ) : (
          <>
          {!farm[{ animal: 'pens', tree: 'trees', decor: 'decor' }[kind]].includes(null) && (
            <p className="farm-full-hint">{t('games.farm.fullHint')}</p>
          )}
          <ul className="farm-items">
            {items.map((item) => {
              const why = whyNot(farm, kind, item);
              const locked = item.level > level;
              const product = shopProduct(tab, item);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`farm-item${locked ? ' is-locked' : ''}`}
                    disabled={!!why}
                    onClick={() => onBuy(kind, item.id)}
                  >
                    <span className="farm-item-emoji" aria-hidden="true">{locked ? '🔒' : shopEmoji(tab, item)}</span>
                    <span className="farm-item-name">{t(`games.farm.${tab}.${item.id}`)}{product}</span>
                    <span className="farm-item-price">
                      {locked ? t('games.farm.level', { n: item.level })
                        : why === 'full' ? t('games.farm.msg.full') : `🪙 ${item.cost}`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          </>
        )}
      </div>
    </div>
  );
};

const Farm = () => {
  const { t } = useTranslation();
  const speak = useSpeech();
  const canPersist = useCanPersist();
  const { settings } = useGameSettings('farm');
  const speed = Math.max(1, Number(settings?.speed) || 1);
  const snowy = isChristmasSeason();

  const [farm, setFarm] = useState(() => loadFarm(canPersist));
  const [seed, setSeed] = useState('carrot');
  const [shop, setShop] = useState(null); // null o pestaña inicial
  const [barn, setBarn] = useState(null); // null o pestaña inicial del granero
  // Estación del juego (cambia cada pocos minutos de reloj real).
  const [season, setSeason] = useState(() => seasonAt(Date.now()));
  const [askPlot, setAskPlot] = useState(false);
  // Modo «tirar»: tocar algo del campo pregunta si se quita (devuelve metade do preço).
  const [removing, setRemoving] = useState(false);
  const [askRemove, setAskRemove] = useState(null); // { type, index, info }
  const [toast, setToast] = useState(null);
  const [levelUp, setLevelUp] = useState(null);

  const boxRef = useRef(null);
  const boardRef = useRef(null);
  const farmRef = useRef(farm);
  const toastTimer = useRef(null);
  const live = useRef({});
  const covered = !!(shop || barn || askPlot || askRemove || levelUp); // hay una ventana encima del campo
  live.current = { seed, speed, snowy, speak, t, removing, covered };

  const level = levelOf(farm);
  // Clasificación: nivel de la granja (el 1 es el de partida, no cuenta).
  useRankedScore('farm', level > 1 ? level : 0);
  const xpFrom = xpForLevel(level);
  const xpTo = xpForLevel(level + 1);

  const commit = useCallback((next) => {
    farmRef.current = next;
    setFarm(next);
  }, []);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const onResult = useCallback((res, type, index) => {
    const { t: tr, speak: say } = live.current;
    if (res.state !== farmRef.current) commit(res.state);
    if (res.fx && index != null) res.fx.forEach((fx) => boardRef.current?.effect(type, index, fx));
    if (res.levelUp) {
      setLevelUp(res.levelUp);
      say(tr('games.farm.levelUp'), { full: true });
    }
    if (res.msg === 'buyPlot') setAskPlot(true);
    else if (res.msg === 'openShop') setShop(res.tab || 'animals');
    else if (res.msg) {
      if (index != null && !['growing', 'busy', 'wait', 'escaped', 'clean'].includes(res.msg)) boardRef.current?.shake(type, index);
      showToast(tr(`games.farm.msg.${res.msg}`, { seconds: res.seconds }));
    }
  }, [commit, showToast]);

  useEffect(() => {
    const board = createFarm({
      parent: boxRef.current,
      onTap: ({ type, index, drag }) => {
        const { seed: s, speed: sp, removing: rm, covered: cov, t: tr } = live.current;
        if (drag && (rm || cov)) return; // quitar cosas es de una en una
        const now = Date.now();
        const farmNow = farmRef.current;
        if (rm) {
          const info = removeInfo(farmNow, type, index);
          if (info) setAskRemove({ type, index, info });
          else showToast(tr('games.farm.msg.nothingHere'));
          return;
        }
        const res = type === 'plot' ? tapPlot(farmNow, index, s, now, sp)
          : type === 'pen' ? tapPen(farmNow, index, now, sp)
            : type === 'tree' ? tapTree(farmNow, index, now, sp)
              : type === 'decor' ? tapDecor(farmNow, index, now, sp)
                : type === 'pond' ? tapPond(farmNow, now)
                  : tapHouse(farmNow, index);
        if (drag && res.msg) {
          if (DRAG_MSGS.includes(res.msg)) showToast(tr(`games.farm.msg.${res.msg}`));
          return;
        }
        onResult(res, type, index);
      },
    });
    boardRef.current = board;
    const { speak: say, t: tr } = live.current;
    say(tr('games.farm.goal'));
    return () => { boardRef.current = null; board.destroy(); clearTimeout(toastTimer.current); };
  }, [onResult, showToast]);

  useEffect(() => { boardRef.current?.setFarm(farm, speed, snowy, season.id); }, [farm, speed, snowy, season]);
  useEffect(() => { boardRef.current?.setRemoveMode(removing); }, [removing]);

  const onRemove = () => {
    if (!askRemove) return;
    const { type, index } = askRemove;
    onResult(removeAt(farmRef.current, type, index), type, index);
    setAskRemove(null);
  };
  const removeName = (info) => t(`games.farm.${{ crop: 'crops', animal: 'animals', tree: 'trees', decor: 'decor' }[info.kind]}.${info.id}`);

  // Con el tiempo salen malas hierbas, se ensucia la casa y (en Navidad) nieva en la puerta.
  useEffect(() => {
    const tick = () => {
      const { speed: sp, snowy: sn } = live.current;
      const now = Date.now();
      const next = fillOrders(passTime(farmRef.current, now, { speed: sp, snowy: sn }));
      if (next !== farmRef.current) commit(next);
      setSeason((prev) => (prev.id === seasonAt(now).id ? prev : seasonAt(now)));
    };
    tick();
    const id = setInterval(tick, 3000);
    return () => clearInterval(id);
  }, [commit]);
  useEffect(() => { saveFarm(farm, canPersist); }, [farm, canPersist]);

  const onBuy = (kind, id) => {
    const res = buyItem(farmRef.current, kind, id);
    onResult(res);
    if (!res.msg) {
      setShop(null);
      if (kind === 'animal') boardRef.current?.effect('pen', res.index, { kind: 'unlock', text: '🎉' });
      if (kind === 'tree') boardRef.current?.effect('tree', res.index, { kind: 'unlock', text: '🎉' });
    }
  };
  const onBuyPlot = () => {
    const res = buyPlot(farmRef.current);
    onResult(res);
    setAskPlot(false);
    if (!res.msg) {
      setShop(null);
      boardRef.current?.effect('plot', res.index, { kind: 'unlock', text: '🎉' });
    }
  };
  // Granero: cocinar y entregar pedidos. El efecto sale sobre la puerta del granero.
  const onBarnResult = (res) => {
    onResult(res);
    if (!res.msg && res.fx) res.fx.forEach((fx) => boardRef.current?.effect('house', 2, fx));
  };
  const onCook = (id) => onBarnResult(cook(farmRef.current, id, snowy));
  const onDeliver = (id) => onBarnResult(deliver(farmRef.current, id));
  const onSkip = (id) => commit(skipOrder(farmRef.current, id).state);
  const readyOrders = farm.orders.filter((o) => canDeliver(farm, o)).length;

  const onRestart = () => {
    commit(newFarm());
    setSeed('carrot');
    setShop(null);
  };

  const unlocked = levelUp ? unlocksAt(levelUp.level) : [];

  return (
    <div className="farm">
      <div className="farm-hud">
        <span className="farm-coins" aria-label={t('games.farm.coinsLabel', { count: farm.coins })}>🪙 {farm.coins}</span>
        <span className="farm-level">
          <span className="farm-level-n">⭐ {t('games.farm.level', { n: level })}</span>
          <span
            className="farm-xp"
            role="progressbar"
            aria-label={t('games.farm.xpLabel')}
            aria-valuemin={xpFrom}
            aria-valuemax={xpTo}
            aria-valuenow={farm.xp}
          >
            <span style={{ width: `${Math.round(((farm.xp - xpFrom) / (xpTo - xpFrom)) * 100)}%` }} />
          </span>
        </span>
        <span className="farm-season" title={t('games.farm.seasonHelp')}>
          {season.emoji} {t(`games.farm.seasons.${season.id}`)}
        </span>
        <span className="farm-hud-buttons">
          <button type="button" className="farm-btn" onClick={() => { setAskPlot(false); setShop(null); setRemoving(false); setBarn('orders'); }}>
            🧺 {t('games.farm.barn')}
            {readyOrders > 0 && <span className="farm-badge" aria-label={t('games.farm.readyOrders', { count: readyOrders })}>{readyOrders}</span>}
          </button>
          <button type="button" className="farm-btn farm-btn--primary" onClick={() => { setAskPlot(false); setBarn(null); setRemoving(false); setShop('animals'); }}>
            🛒 {t('games.farm.shop')}
          </button>
          <button
            type="button"
            className={`farm-btn${removing ? ' farm-btn--danger' : ''}`}
            aria-pressed={removing}
            onClick={() => { setAskPlot(false); setShop(null); setBarn(null); setRemoving((r) => !r); }}
          >
            {removing ? `✅ ${t('games.farm.removeDone')}` : `🗑️ ${t('games.farm.removeBtn')}`}
          </button>
        </span>
      </div>

      <div className="farm-board-wrap">
        <div className="farm-board" ref={boxRef} role="application" aria-label={t('games.farm.boardLabel')} />
        {toast && <div className="farm-toast" role="status">{toast}</div>}
        {removing && !askRemove && !toast && <div className="farm-remove-banner" role="status">🗑️ {t('games.farm.removeHelp')}</div>}
        {askRemove && (
          <div className="farm-overlay">
            <div className="farm-ask">
              <p className="farm-ask-emoji" aria-hidden="true">{askRemove.info.emoji}</p>
              <p>{t('games.farm.removeAsk', { name: removeName(askRemove.info) })}</p>
              {askRemove.info.refund > 0 && <p>{t('games.farm.removeRefund', { coins: askRemove.info.refund })}</p>}
              <div className="farm-ask-actions">
                <button type="button" className="farm-btn" onClick={() => setAskRemove(null)}>{t('games.farm.no')}</button>
                <button type="button" className="farm-btn farm-btn--danger" onClick={onRemove}>🗑️ {t('games.farm.yes')}</button>
              </div>
            </div>
          </div>
        )}
        {askPlot && (
          <div className="farm-overlay">
            <div className="farm-ask">
              <p>🟫 {t('games.farm.askPlot', { price: plotPrice(farm.unlocked) })}</p>
              <div className="farm-ask-actions">
                <button type="button" className="farm-btn" onClick={() => setAskPlot(false)}>{t('games.farm.no')}</button>
                <button type="button" className="farm-btn farm-btn--primary" disabled={farm.coins < plotPrice(farm.unlocked)} onClick={onBuyPlot}>
                  {t('games.farm.yes')} · 🪙 {plotPrice(farm.unlocked)}
                </button>
              </div>
            </div>
          </div>
        )}
        {levelUp && (
          <div className="farm-overlay">
            <div className="farm-levelup" role="status">
              <div className="farm-confetti" aria-hidden="true">{'🎉✨🌟✨🎉'}</div>
              <p className="farm-levelup-title">{t('games.farm.levelUp')}</p>
              <p className="farm-levelup-n">⭐ {t('games.farm.level', { n: levelUp.level })}</p>
              <p>{t('games.farm.bonus', { count: levelUp.bonus })}</p>
              {unlocked.length > 0 && (
                <p className="farm-levelup-new">
                  {t('games.farm.newThings')} <span aria-hidden="true">{unlocked.map((x) => x.emoji).join(' ')}</span>
                </p>
              )}
              <button type="button" className="farm-btn farm-btn--primary" onClick={() => setLevelUp(null)}>
                {t('games.farm.continue')} ▶
              </button>
            </div>
          </div>
        )}
        {barn && (
          <FarmBarn
            farm={farm}
            christmas={snowy}
            startTab={barn}
            onCook={onCook}
            onDeliver={onDeliver}
            onSkip={onSkip}
            onClose={() => setBarn(null)}
          />
        )}
        {shop && (
          <Shop
            farm={farm}
            snowy={snowy}
            startTab={shop}
            onBuy={onBuy}
            onBuyPlot={onBuyPlot}
            onRestart={onRestart}
            onClose={() => setShop(null)}
          />
        )}
      </div>

      <div className="farm-seeds" role="radiogroup" aria-label={t('games.farm.seeds')}>
        {CROPS.map((c) => {
          const locked = c.level > level;
          const hot = !locked && season.crops.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={seed === c.id}
              disabled={locked}
              className={`farm-seed${seed === c.id ? ' is-on' : ''}${!locked && farm.coins < c.cost ? ' is-poor' : ''}`}
              onClick={() => setSeed(c.id)}
              title={hot ? `${t(`games.farm.crops.${c.id}`)} · ${t('games.farm.inSeason')}` : t(`games.farm.crops.${c.id}`)}
            >
              {hot && <span className="farm-seed-hot" aria-label={t('games.farm.inSeason')}>{season.emoji}</span>}
              <span className="farm-seed-emoji" aria-hidden="true">{locked ? '🔒' : c.emoji}</span>
              <span className="farm-seed-name">{t(`games.farm.crops.${c.id}`)}</span>
              <span className="farm-seed-cost">{locked ? t('games.farm.level', { n: c.level }) : `🪙 ${c.cost}`}</span>
            </button>
          );
        })}
      </div>

      <p className="farm-help">{t('games.farm.help')}</p>
      {!canPersist && <p className="farm-note">{t('games.farm.noSave')}</p>}
    </div>
  );
};

export default Farm;
