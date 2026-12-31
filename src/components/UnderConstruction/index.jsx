import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchSiteFlag } from '../../lib/siteFlags';
import { useAuth } from '../../context/useAuth';
import { useRBAC } from '../../hooks/useRBAC';
import { ROLES } from '../../config/rbac';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './UnderConstruction.css';

const Sign = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('construction.title'));
  return (
    <section className="page uc-page">
      <span className="uc-icon" aria-hidden="true">🚧</span>
      <h1>{t('construction.title')}</h1>
      <p className="uc-text">{t('construction.text')}</p>
    </section>
  );
};

/**
 * Envuelve una página: si el admin la puso en construcción, el público ve un
 * aviso «próximamente» y el admin (sesión iniciada) ve la página con una
 * banda de aviso. Solo cambia lo que se muestra; sin Supabase no hay interruptores.
 */
const UnderConstruction = ({ page, children }) => {
  const { t } = useTranslation();
  const { loading } = useAuth();
  const { role } = useRBAC();
  const [on, setOn] = useState(null);

  useEffect(() => {
    let off = false;
    fetchSiteFlag(`build_${page}`).then((v) => { if (!off) setOn(v); });
    return () => { off = true; };
  }, [page]);

  if (on === null || (on && loading)) return null;
  if (!on) return children;
  if (role === ROLES.ADMIN) {
    return (
      <>
        <p className="uc-admin-band" role="status">🚧 {t('construction.adminBand')}</p>
        {children}
      </>
    );
  }
  return <Sign />;
};

export default UnderConstruction;
