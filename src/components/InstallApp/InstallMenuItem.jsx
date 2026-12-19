import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { isStandalone } from '../../lib/installApp';
import InstallGuide from './InstallGuide';
import './InstallApp.css';

/** Entrada del menú «Más»: abre la guía en cualquier momento (no sale si la web ya es una app instalada). */
export default function InstallMenuItem({ onOpen }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (isStandalone()) return null;
  return (
    <li>
      <button type="button" className="nav-install" onClick={() => { onOpen?.(); setOpen(true); }}>
        <span aria-hidden="true">📲</span> {t('installApp.menu')}
      </button>
      {open && <InstallGuide onClose={() => setOpen(false)} />}
    </li>
  );
}
