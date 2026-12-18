import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useConsent } from '../../context/useConsent';
import { isSnowEnabled, setSnowEnabled, subscribeSnow } from '../../lib/snow';
import { isChristmasSeason } from '../../config/christmas';

/**
 * Botón ❄️ de la cabecera: enciende o apaga la nieve. Solo en temporada.
 * variant 'menu': entrada del menú hamburguesa en móviles (la fila de la cabecera ya va llena).
 */
export default function SnowToggle({ variant = 'header' }) {
  const { t } = useTranslation();
  const { consent } = useConsent() || {};
  const on = useSyncExternalStore(subscribeSnow, isSnowEnabled, isSnowEnabled);
  if (!isChristmasSeason()) return null;
  const label = on ? t('christmas.snow.turnOff') : t('christmas.snow.turnOn');

  const toggle = () => setSnowEnabled(!on, { persist: !!consent?.preferences });

  if (variant === 'menu') {
    return (
      <li className="nav-snow-item">
        <button type="button" className="nav-account" onClick={toggle} aria-pressed={on}>
          <span aria-hidden="true">❄️</span> {label}
        </button>
      </li>
    );
  }

  return (
    <button
      type="button"
      className={`theme-toggle xmas-snow-toggle${on ? '' : ' is-off'}`}
      onClick={toggle}
      aria-label={label}
      aria-pressed={on}
      title={label}
    >
      ❄️
    </button>
  );
}
