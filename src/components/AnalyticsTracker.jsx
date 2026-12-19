import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageview } from '../lib/analytics';

// Cuenta una visita por cada cambio de ruta (la web es una SPA). No pinta nada.
export default function AnalyticsTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Espera un instante para que la página ya tenga su título.
    const id = setTimeout(() => trackPageview(pathname), 300);
    return () => clearTimeout(id);
  }, [pathname]);
  return null;
}
