import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackSection } from '../lib/activity';

// Mide el tiempo por sección (ver src/lib/activity.js). No pinta nada.
export default function ActivityTracker() {
  const { pathname } = useLocation();
  useEffect(() => { trackSection(pathname); }, [pathname]);
  return null;
}
