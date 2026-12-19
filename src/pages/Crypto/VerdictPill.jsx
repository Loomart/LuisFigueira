import React from 'react';

const VERDICT_LEAN = { strongBuy: 'strongUp', buy: 'up', hold: 'neutral', sell: 'down', strongSell: 'strongDown' };

/** Verdict word plus score, coloured like the factor pills (word and sign, never colour alone). */
export default function VerdictPill({ verdict, score, t }) {
  return (
    <span className={`cx-lean cx-lean-${VERDICT_LEAN[verdict]}`}>
      {t(`crypto.analysis.verdict.${verdict}`)} <span className="cx-pill-score">{score > 0 ? `+${score}` : score}</span>
    </span>
  );
}
