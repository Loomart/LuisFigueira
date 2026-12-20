import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ITEMS, RECIPES } from '../../games/farm/catalog';
import { levelOf, whyNotCook, canDeliver } from '../../games/farm/model';

// Ventana del granero de «Mi granja»: lo guardado, la cocina y los pedidos de los vecinos.

const TABS = ['orders', 'kitchen', 'storage'];

const Needs = ({ needs, storage }) => {
  const { t } = useTranslation();
  return (
    <span className="farm-needs">
      {Object.entries(needs).map(([k, n]) => {
        const have = storage[k] || 0;
        return (
          <span
            key={k}
            className={`farm-need${have >= n ? ' is-ok' : ''}`}
            title={t(`games.farm.items.${k}`)}
            role="img"
            aria-label={`${t(`games.farm.items.${k}`)} ${Math.min(have, n)}/${n}`}
          >
            <span aria-hidden="true">{ITEMS[k].emoji}</span>
            <span className="farm-need-n" aria-hidden="true">{Math.min(have, n)}/{n}</span>
          </span>
        );
      })}
    </span>
  );
};

const FarmBarn = ({ farm, christmas, startTab, onCook, onDeliver, onSkip, onClose }) => {
  const { t } = useTranslation();
  const [tab, setTab] = useState(startTab || 'orders');
  const level = levelOf(farm);
  const stored = Object.entries(farm.storage).filter(([, n]) => n > 0);
  const recipes = RECIPES.filter((r) => !r.season || christmas);

  return (
    <div className="farm-overlay farm-overlay--panel" role="dialog" aria-modal="true" aria-label={t('games.farm.barn')}>
      <div className="farm-shop">
        <div className="farm-shop-head">
          <h3>🧺 {t('games.farm.barn')}</h3>
          <span className="farm-coins">🪙 {farm.coins}</span>
          <button type="button" className="farm-x" onClick={onClose} aria-label={t('games.farm.close')}>✕</button>
        </div>
        <div className="farm-tabs" role="tablist">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`farm-tab${tab === id ? ' is-on' : ''}`}
              onClick={() => setTab(id)}
            >
              {t(`games.farm.barnTabs.${id}`)}
            </button>
          ))}
        </div>

        {tab === 'storage' && (
          stored.length === 0 ? <p className="farm-empty">{t('games.farm.storageEmpty')}</p> : (
            <ul className="farm-store">
              {stored.map(([k, n]) => (
                <li key={k} title={t(`games.farm.items.${k}`)}>
                  <span className="farm-store-emoji" aria-hidden="true">{ITEMS[k].emoji}</span>
                  <span className="farm-store-name">{t(`games.farm.items.${k}`)}</span>
                  <span className="farm-store-n">× {n}</span>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'kitchen' && (
          <ul className="farm-recipes">
            {recipes.map((r) => {
              const why = whyNotCook(farm, r, christmas);
              const locked = r.level > level;
              return (
                <li key={r.id} className={`farm-recipe${locked ? ' is-locked' : ''}`}>
                  <span className="farm-recipe-emoji" aria-hidden="true">{locked ? '🔒' : r.emoji}</span>
                  <span className="farm-recipe-body">
                    <span className="farm-recipe-name">{t(`games.farm.recipes.${r.id}`)}</span>
                    {locked ? <span className="farm-recipe-lock">{t('games.farm.level', { n: r.level })}</span>
                      : <Needs needs={r.needs} storage={farm.storage} />}
                  </span>
                  <button type="button" className="farm-btn farm-btn--primary" disabled={!!why} onClick={() => onCook(r.id)}>
                    👩‍🍳 {t('games.farm.cook')} · 🪙 {r.sell}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {tab === 'orders' && (
          <>
            <p className="farm-empty">{t('games.farm.ordersHelp')}</p>
            <ul className="farm-orders">
              {farm.orders.map((o) => {
                const ready = canDeliver(farm, o);
                return (
                  <li key={o.id} className={`farm-order${ready ? ' is-ready' : ''}`}>
                    <span className="farm-order-who" aria-hidden="true">{o.who}</span>
                    <span className="farm-recipe-body">
                      <Needs needs={o.needs} storage={farm.storage} />
                      <span className="farm-order-prize">🪙 {o.coins} · ⭐ {o.xp}</span>
                    </span>
                    <span className="farm-order-actions">
                      <button type="button" className="farm-btn farm-btn--primary" disabled={!ready} onClick={() => onDeliver(o.id)}>
                        📦 {t('games.farm.deliver')}
                      </button>
                      <button type="button" className="farm-btn farm-btn--ghost" onClick={() => onSkip(o.id)} aria-label={t('games.farm.skipLabel')}>
                        🔄
                      </button>
                    </span>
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

export default FarmBarn;
