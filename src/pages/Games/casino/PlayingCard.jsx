import { useTranslation } from 'react-i18next';
import { SUIT_SYMBOL, isRed, rankLabel } from '../../../games/casino/cards';

/** Carta francesa dibujada con CSS. Sin `card`, o con `hidden`, se ve el dorso. */
const PlayingCard = ({ card, hidden = false, small = false, highlight = false, dim = false, delay = 0 }) => {
  const { t } = useTranslation();
  const cls = `pcard${small ? ' pcard-small' : ''}${highlight ? ' pcard-hl' : ''}${dim ? ' pcard-dim' : ''}`;
  if (!card || hidden) {
    return <span className={`${cls} pcard-back`} style={{ animationDelay: `${delay}ms` }} aria-label={t('games.casino.cardHidden')} role="img" />;
  }
  const rank = rankLabel(card);
  const suit = SUIT_SYMBOL[card[1]];
  return (
    <span
      className={`${cls} ${isRed(card) ? 'pcard-red' : 'pcard-black'}`}
      style={{ animationDelay: `${delay}ms` }}
      role="img"
      aria-label={t('games.casino.cardName', { rank: t(`games.casino.ranks.${card[0]}`), suit: t(`games.casino.suits.${card[1]}`) })}
    >
      <span className="pcard-corner" aria-hidden="true">{rank}<br />{suit}</span>
      <span className="pcard-suit" aria-hidden="true">{suit}</span>
    </span>
  );
};

export default PlayingCard;
