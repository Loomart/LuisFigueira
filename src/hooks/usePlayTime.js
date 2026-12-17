import { useSyncExternalStore } from 'react';
import { playTime } from '../lib/playTime';

/** Estado visible del límite de juego: { enabled, limit, extra, locked, warning }. */
export default function usePlayTime() {
  return useSyncExternalStore(playTime.subscribe, playTime.getSnapshot);
}
