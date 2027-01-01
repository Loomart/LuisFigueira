import { useTranslation } from 'react-i18next';
import { BUILTIN, EVERY } from '../../music/beatMaker/model';
import Icon from './Icon';
import { groupOf, nameOf } from './soundInfo';

const GROUPS = ['drums', 'perc', 'bass', 'keys', 'fx'];

/** Ventana de ajustes dentro del creador: abajo en el móvil, arriba a la derecha en pantallas grandes. */
export const Sheet = ({ title, onClose, children }) => {
  const { t } = useTranslation();
  return (
    <>
      <div className="bm-backdrop" onClick={onClose} />
      <div className="bm-sheet" role="dialog" aria-label={title}>
        <div className="bm-sheet-head">
          <h3>{title}</h3>
          <button type="button" className="bm-btn" onClick={onClose} aria-label={t('musicPage.notice.close')} autoFocus><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </>
  );
};

export const Slider = ({ label, value, onChange, min = 0, max = 1, step = 0.05, text }) => (
  <label className="bm-field">
    <span>{label} <output>{text ?? `${Math.round(value * 100)} %`}</output></span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
  </label>
);

export const EverySelect = ({ value, onChange, auto = false }) => {
  const { t } = useTranslation();
  return (
    <label className="bm-field">
      <span>{t('musicPage.every.label')}</span>
      <select value={value ?? 'auto'} onChange={(e) => onChange(e.target.value === 'auto' ? null : Number(e.target.value))}>
        {auto && <option value="auto">{t('musicPage.every.auto')}</option>}
        {EVERY.map((n) => <option key={n} value={n}>{t(`musicPage.every.b${String(n).replace('.', '_')}`)}</option>)}
        <option value={0}>{t('musicPage.every.own')}</option>
      </select>
    </label>
  );
};

/** Ajustes del último botón tocado. */
export const PadPanel = ({ pad, samples, onChange, onUpload, onAdd }) => {
  const { t } = useTranslation();
  return (
    <div className="bm-panel">
      <h3 className={`bm-tag bm-${groupOf(pad.sound)}`}>{nameOf(pad.sound, t)}</h3>
      <div className="bm-segment" role="group" aria-label={t('musicPage.pads.mode')}>
        {['shot', 'loop'].map((mode) => (
          <button key={mode} type="button" aria-pressed={pad.mode === mode} onClick={() => onChange({ mode })}>
            {t(`musicPage.pads.${mode}`)}
          </button>
        ))}
      </div>
      <div className="bm-pair">
        <Slider label={t('musicPage.volume')} value={pad.vol} onChange={(vol) => onChange({ vol }, 'vol')} />
        {pad.mode === 'loop' && <EverySelect auto value={pad.every} onChange={(every) => onChange({ every }, 'every')} />}
      </div>
      <label className="bm-field">
        <span>{t('musicPage.pads.sound')}</span>
        <select value={pad.sound} onChange={(e) => onChange({ sound: e.target.value })}>
          {samples.size > 0 && (
            <optgroup label={t('musicPage.groups.own')}>
              {[...samples.values()].map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </optgroup>
          )}
          {GROUPS.map((g) => (
            <optgroup key={g} label={t(`musicPage.groups.${g}`)}>
              {BUILTIN.filter((s) => s.group === g).map((s) => <option key={s.id} value={s.id}>{nameOf(s.id, t)}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="bm-actions">
        <button type="button" className="bm-btn" onClick={onUpload}>{t('musicPage.pads.upload')}</button>
        <button type="button" className="bm-btn" onClick={onAdd}>{t('musicPage.pads.add')}</button>
      </div>
      <p className="bm-note">{t('musicPage.pads.uploadHint')}</p>
    </div>
  );
};

/** Ajustes del clip elegido en la línea de tiempo. */
export const ClipPanel = ({ clip, onChange, onDuplicate, onDelete }) => {
  const { t } = useTranslation();
  return (
    <div className="bm-panel">
      <h3 className={`bm-tag bm-${groupOf(clip.sound)}`}>{nameOf(clip.sound, t)}</h3>
      <label className="bm-check">
        <input type="checkbox" checked={clip.loop} onChange={(e) => onChange({ loop: e.target.checked })} /> {t('musicPage.clip.loop')}
      </label>
      <div className="bm-pair">
        <Slider label={t('musicPage.volume')} value={clip.vol} onChange={(vol) => onChange({ vol }, 'vol')} />
        {clip.loop && <EverySelect value={clip.every} onChange={(every) => onChange({ every: every ?? 1 })} />}
      </div>
      <div className="bm-actions">
        <button type="button" className="bm-btn" onClick={onDuplicate}>{t('musicPage.clip.duplicate')}</button>
        <button type="button" className="bm-btn" onClick={onDelete}>{t('musicPage.clip.delete')}</button>
      </div>
    </div>
  );
};
