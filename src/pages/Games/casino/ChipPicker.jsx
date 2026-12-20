import { useTranslation } from 'react-i18next';
import { CHIP_COLORS, CHIP_VALUES } from './chips';

/** Selector del valor de ficha. */
const ChipPicker = ({ value, onChange, max = Infinity }) => {
  const { t } = useTranslation();
  return (
    <div className="chip-picker" role="radiogroup" aria-label={t('games.casino.chip')}>
      {CHIP_VALUES.map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          className={`chip${value === v ? ' chip-active' : ''}`}
          style={{ '--chip': CHIP_COLORS[v] }}
          disabled={v > max}
          onClick={() => onChange(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
};

export default ChipPicker;
