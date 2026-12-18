import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './Header.css';
import LanguageSelector from '../LanguageSelector';
import ThemeToggle from '../ThemeToggle';
import MusicControl from '../MusicControl';

/**
 * Header Component
 * The main navigation bar for the application.
 * Contains:
 * - Navigation links (About, Portfolio, CV, etc.)
 * - Mobile burger menu toggle
 * - Background music (play/pause, volume)
 * - Theme toggle (Dark/Light)
 * - Language selector
 */
const Header = () => {
  const { t } = useTranslation();
  
  // State for mobile menu visibility
  const [menuOpen, setMenuOpen] = useState(false);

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
  const handleClose = () => setMenuOpen(false);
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
              <li><NavLink to="/games" onClick={handleClose}>{t('games.title')}</NavLink></li>
              <li><NavLink to="/crypto" onClick={handleClose}>{t('crypto.title')}</NavLink></li>
            </ul>
          </nav>
        </div>

        {/* Right Side Actions: Theme & Language */}
        <div className="header-actions">
          <MusicControl />
          <ThemeToggle />
          <LanguageSelector />
          <button className="burger" onClick={toggleMenu} aria-label={t('nav.menu')} aria-expanded={menuOpen}>
            ☰
          </button>
        </div>

      </div>
    </header>

  );
};

export default Header;
