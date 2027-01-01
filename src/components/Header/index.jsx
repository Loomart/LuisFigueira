import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Header.css';
import LanguageSelector from '../LanguageSelector';
import ThemeToggle from '../ThemeToggle';
import SnowToggle from '../Christmas/SnowToggle';
import ShareButton from '../ShareButton';
import MusicControl from '../MusicControl';
import AccountButton from '../Account/AccountButton';
import InstallMenuItem from '../InstallApp/InstallMenuItem';
import useAccess from '../../hooks/useAccess';
import '../Account/Account.css';

/**
 * Header Component
 * The main navigation bar for the application.
 * Contains:
 * - Navigation links (About, Portfolio, CV, etc.)
 * - Mobile burger menu toggle
 * - Background music (play/pause, volume)
 * - Theme toggle (Dark/Light)
 * - Language selector
 * - Account: "Sign in" / account dialog. Games, Stories, Crypto and Genealogy need an account and
 *   show a lock while signed out (they stay visible so a grown-up finds them).
 */
const Header = () => {
  const { t } = useTranslation();
  const locked = useAccess() === 'locked';
  const lock = locked && <span className="nav-lock" role="img" aria-label={t('account.locked')}>🔒</span>;

  // State for mobile menu visibility
  const [menuOpen, setMenuOpen] = useState(false);
  // Desktop "More" dropdown (extra pages that do not fit on one line)
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  const { pathname } = useLocation();
  const moreActive = ['/ia', '/musica', '/games', '/cuentos', '/agricultura', '/construccion', '/gasolineras', '/formula1'].some((p) => pathname.startsWith(p)) || pathname.startsWith('/crypto') || pathname.startsWith('/genealogia');

  useEffect(() => {
    if (!moreOpen) return undefined;
    const onDown = (e) => { if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setMoreOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [moreOpen]);

  /**
   * Toggles the mobile menu open/closed state.
   */
  const toggleMenu = () => {
    setMenuOpen(prev => !prev);
  };

  /**
   * Closes the mobile menu.
   * Used when a navigation link is clicked to improve UX.
   */
  const handleClose = () => { setMenuOpen(false); setMoreOpen(false); };
  // Clicking the brand always returns to the top, even when already on "/" (where <Link> alone would not scroll).
  const handleBrandClick = () => {
    handleClose();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="site-header">
      <div className="header-inner">

        {/* Navigation Wrapper (Burger Menu + Links) */}
        <div className="nav-wrapper">
          <Link to="/" className="brand" onClick={handleBrandClick}>Luis Figueira</Link>

          <nav className={`nav ${menuOpen ? 'open' : ''}`}>
            <ul>
              <li><NavLink to="/" end onClick={handleClose}>{t('about')}</NavLink></li>
              <li><NavLink to="/portfolio" onClick={handleClose}>{t('portfolio')}</NavLink></li>
              <li><NavLink to="/cv" onClick={handleClose}>{t('cv.title')}</NavLink></li>
              <li><NavLink to="/certificaciones" onClick={handleClose}>{t('certifications.title')}</NavLink></li>
              <li><NavLink to="/contacto" onClick={handleClose}>{t('contact.title')}</NavLink></li>
              <li className={`nav-more ${moreOpen ? 'open' : ''}`} ref={moreRef}>
                <button
                  type="button"
                  className={`nav-more-btn ${moreActive ? 'active' : ''}`}
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  onClick={() => setMoreOpen(prev => !prev)}
                >
                  {t('nav.more')}<span className="nav-more-caret" aria-hidden="true" />
                </button>
                <ul className="nav-more-list">
                  <li><NavLink to="/ia" onClick={handleClose} title={t('ai.title')}>{t('ai.nav')}</NavLink></li>
                  <li><NavLink to="/musica" onClick={handleClose}>{t('musicPage.nav')}</NavLink></li>
                  <li><NavLink to="/agricultura" onClick={handleClose}>{t('agriculture.title')}</NavLink></li>
                  <li><NavLink to="/construccion" onClick={handleClose}>{t('building.title')}</NavLink></li>
                  <li><NavLink to="/gasolineras" onClick={handleClose}>{t('fuel.title')}</NavLink></li>
                  <li><NavLink to="/formula1" onClick={handleClose}>{t('f1.title')}</NavLink></li>
                  <li><NavLink to="/games" onClick={handleClose}>{t('games.title')}{lock}</NavLink></li>
                  <li><NavLink to="/cuentos" onClick={handleClose}>{t('stories.title')}{lock}</NavLink></li>
                  <li><NavLink to="/crypto" onClick={handleClose}>{t('crypto.title')}{lock}</NavLink></li>
                  <li><NavLink to="/genealogia" onClick={handleClose}>{t('genealogy.title')}{lock}</NavLink></li>
                  <InstallMenuItem onOpen={handleClose} />
                </ul>
              </li>
              <ShareButton variant="menu" onDone={handleClose} />
              <SnowToggle variant="menu" />
              <li className="nav-account-item"><AccountButton variant="menu" onOpen={handleClose} /></li>
            </ul>
          </nav>
        </div>

        {/* Right Side Actions: Theme & Language */}
        <div className="header-actions">
          <MusicControl />
          <SnowToggle />
          <ShareButton />
          <ThemeToggle />
          <LanguageSelector />
          <AccountButton />
          <button className="burger" onClick={toggleMenu} aria-label={t('nav.menu')} aria-expanded={menuOpen}>
            ☰
          </button>
        </div>

      </div>
    </header>

  );
};

export default Header;
