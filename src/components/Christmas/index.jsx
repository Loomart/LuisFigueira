import React, { useSyncExternalStore } from 'react';
import { isChristmasSeason } from '../../config/christmas';
import { isSnowEnabled, subscribeSnow } from '../../lib/snow';
import Snowfall from './Snowfall';
import ChristmasGift from './ChristmasGift';
import ExitGift from './ExitGift';
import ChristmasTree from './ChristmasTree';
import './Christmas.css';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Decoración de temporada: pino de fondo, nieve (se puede apagar) y el regalo del sorteo. */
export default function Christmas() {
  const snowOn = useSyncExternalStore(subscribeSnow, isSnowEnabled, isSnowEnabled);
  if (!isChristmasSeason()) return null;
  return (
    <>
      <ChristmasTree />
      {snowOn && !prefersReducedMotion() && <Snowfall />}
      <ChristmasGift />
      <ExitGift />
    </>
  );
}
