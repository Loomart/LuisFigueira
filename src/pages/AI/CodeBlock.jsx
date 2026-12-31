import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { copyText } from '../../lib/copyText';

/** Comando o fichero de ejemplo con botón de copiar. `label` dice qué se copia (lectores de pantalla). */
export default function CodeBlock({ code, label }) {
  const { t } = useTranslation();
  const [state, setState] = useState('idle'); // idle | copied | failed
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    setState((await copyText(code)) ? 'copied' : 'failed');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2000);
  };

  return (
    <div className="ai-code">
      <pre tabIndex={0} aria-label={label}><code>{code}</code></pre>
      <button type="button" onClick={copy} aria-label={`${t('ai.copy')}: ${label}`}>
        <span role="status">{t(state === 'idle' ? 'ai.copy' : `ai.${state}`)}</span>
      </button>
    </div>
  );
}
