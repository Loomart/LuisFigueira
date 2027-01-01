import { useTranslation } from 'react-i18next';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import BeatMaker from './BeatMaker';
import './Music.css';

/** Música (/musica). Por ahora con una herramienta: el creador de ritmos. */
const Music = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('musicPage.title'));
  return (
    <div className="music-page">
      <header className="music-hero">
        <h1>{t('musicPage.title')}</h1>
        <p>{t('musicPage.intro')}</p>
      </header>
      <BeatMaker />
    </div>
  );
};

export default Music;
