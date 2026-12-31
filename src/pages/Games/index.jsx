import { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { trackDetail } from '../../lib/activity';
import { useTranslation } from 'react-i18next';
import Modal from '../../components/Modal';
import GameErrorBoundary from '../../components/GameErrorBoundary';
import VoiceToggle from '../../components/MusicControl/VoiceToggle';
import PlayerPanel from '../../components/Player/PlayerPanel';
import Rankings from '../../components/Player/Rankings';
import PlayTimeParents from '../../components/PlayTime/PlayTimeParents';
import PlayTimeWarning from '../../components/PlayTime/PlayTimeWarning';
import TimeUpScreen from '../../components/PlayTime/TimeUpScreen';
import { COOKIE_KEYS } from '../../config/constants';
import { useConsent } from '../../context/useConsent';
import { gameCategories, games, HIDEABLE_GAMES } from '../../data/games';
import { fetchSiteFlags } from '../../lib/siteFlags';
import usePlayer from '../../hooks/usePlayer';
import usePlayTime from '../../hooks/usePlayTime';
import { ANIMALS, formatNickname } from '../../data/playerNames';
import { playTime } from '../../lib/playTime';
import { startGamepadKeys } from '../../lib/gamepad';
import { gameProfile, PROFILE_EMOJI } from '../../lib/gameProfile';
import ProfilePicker from './ProfilePicker';
import GameCover from './GameCover';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import './Games.css';

// Sections with the games of one profile ('kid' | 'adult'); null = every game.
const sectionsFor = (profile, hidden = new Set()) =>
  gameCategories
    .map((category) => ({
      ...category,
      games: games.filter((g) => g.category === category.id && !hidden.has(g.id) && (!profile || g.audience?.includes(profile))),
    }))
    .filter((section) => section.games.length > 0);

const sections = sectionsFor(null);

if (import.meta.env.DEV) {
  const categoryIds = new Set(gameCategories.map((c) => c.id));
  games
    .filter((g) => !categoryIds.has(g.category))
    .forEach((g) => console.warn(`[games] "${g.id}" has unknown category "${g.category}" and is not shown.`));
}

// Open sections are remembered in a cookie (comma-separated ids), only with preferences consent.
// Without it, every visit starts with all sections collapsed.
const SECTION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const readOpenSections = () => {
  const match = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_KEYS.GAME_SECTIONS}=([^;]*)`));
  if (!match) return null;
  const known = new Set(sections.map((s) => s.id));
  return new Set(decodeURIComponent(match[1]).split(',').filter((id) => known.has(id)));
};

const writeOpenSections = (ids) => {
  const value = encodeURIComponent([...ids].join(','));
  document.cookie = `${COOKIE_KEYS.GAME_SECTIONS}=${value}; path=/; max-age=${SECTION_COOKIE_MAX_AGE}; SameSite=Lax`;
};

const Games = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('games.title'));
  const [selectedId, setSelectedId] = useState(null);
  const { consent } = useConsent() || { consent: { preferences: false } };
  const canPersist = Boolean(consent?.preferences);
  const [openIds, setOpenIds] = useState(() => new Set());
  const restored = useRef(false);
  const closeModal = useCallback(() => setSelectedId(null), []);
  // Maximizar (botón ⛶ dentro del juego): se recuerda en memoria al pasar de un juego a otro.
  const [maximized, setMaximized] = useState(false);
  const timeLimit = usePlayTime();
  const player = usePlayer();
  // Back from a social / email sign-in (?player=1): reopen the player panel, past the grown-up question.
  const [returning] = useState(() => new URLSearchParams(window.location.search).get('player') === '1');
  const [panel, setPanel] = useState(returning ? 'player' : null); // null | 'player' | 'rankings'
  const closePanel = useCallback(() => setPanel(null), []);
  useEffect(() => {
    if (!returning) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('player');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [returning]);
  const [parentsOpen, setParentsOpen] = useState(false);
  const closeParents = useCallback(() => setParentsOpen(false), []);
  // Peques / Mayores: which games this device shows (picked by a grown-up).
  const profile = useSyncExternalStore(gameProfile.subscribe, gameProfile.get);
  // Juegos que el admin tiene ocultos (site_flags build_<id>, ocultos por defecto).
  const [hiddenGames, setHiddenGames] = useState(() => new Set(HIDEABLE_GAMES.flatMap((h) => h.games)));
  useEffect(() => {
    let off = false;
    fetchSiteFlags().then((flags) => {
      if (off) return;
      setHiddenGames(new Set(HIDEABLE_GAMES.filter((h) => flags[`build_${h.id}`]).flatMap((h) => h.games)));
    });
    return () => { off = true; };
  }, []);
  const visibleSections = useMemo(() => sectionsFor(profile, hiddenGames), [profile, hiddenGames]);
  const [profileOpen, setProfileOpen] = useState(false);
  const closeProfile = useCallback(() => setProfileOpen(false), []);

  useEffect(() => {
    gameProfile.setPersist(canPersist);
  }, [canPersist]);

  // Límite de juego: se guarda solo con consentimiento de preferencias.
  useEffect(() => {
    playTime.setPersist(canPersist);
  }, [canPersist]);

  // Cambio de día con la página abierta (o vuelta a la pestaña al día siguiente).
  useEffect(() => {
    playTime.refresh();
    const onVisible = () => {
      if (document.visibilityState === 'visible') playTime.refresh();
      else playTime.flush();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  // El tiempo solo corre con un juego abierto y la pestaña visible.
  const counting = selectedId !== null && timeLimit.enabled && !timeLimit.locked;
  useEffect(() => {
    if (!counting) return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(now - last, 2000); // si el móvil se durmió, no contar ese rato
      last = now;
      if (document.visibilityState === 'visible') playTime.addTime(delta);
    }, 1000);
    return () => {
      clearInterval(id);
      playTime.flush();
    };
  }, [counting]);

  // Con el límite alcanzado, el juego se desmonta y se muestra la pantalla de descanso.
  const timeUp = selectedId !== null && timeLimit.locked;
  // Mando de consola (Xbox, PlayStation…): mientras hay un juego abierto, sus botones se convierten en teclas.
  const gameOpen = selectedId !== null && !timeUp;
  useEffect(() => (gameOpen ? startGamepadKeys() : undefined), [gameOpen]);
  // Estadísticas de tiempo: qué juego está abierto (solo el id, ver src/lib/activity.js).
  useEffect(() => {
    trackDetail(gameOpen ? selectedId : '');
    return () => trackDetail('');
  }, [gameOpen, selectedId]);
  const openParentsFromTimeUp = useCallback(() => {
    setSelectedId(null);
    setParentsOpen(true);
  }, []);

  // Consent is read asynchronously, so restore once it says yes. No cookie yet: keep the current state.
  useEffect(() => {
    if (!canPersist || restored.current) return;
    restored.current = true;
    const saved = readOpenSections();
    if (saved) setOpenIds(saved);
  }, [canPersist]);

  const toggleSection = (id) => {
    const next = new Set(openIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setOpenIds(next);
    if (canPersist) writeOpenSections(next);
  };

  const selected = games.find((g) => g.id === selectedId);
  const GameComponent = selected?.component;

  return (
    <section className="games page">
      <div className="games-content">
        <h1>{t('games.title')}</h1>
        <p className="games-subtitle">{t('games.subtitle')}</p>

        <div className="games-toolbar">
          {profile && (
            <button type="button" className="games-playtime-btn" onClick={() => setProfileOpen(true)}>
              <span aria-hidden="true">{PROFILE_EMOJI[profile]}</span> {t('games.profile.button')}
              <span className="games-playtime-value">{t(`games.profile.${profile}.name`)}</span>
            </button>
          )}
          <button type="button" className="games-playtime-btn" onClick={() => setParentsOpen(true)}>
            <span aria-hidden="true">⏰</span> {t('games.playTime.button')}
            <span className="games-playtime-value">
              {timeLimit.enabled
                ? t('games.playTime.perDay', { count: timeLimit.limit + timeLimit.extra })
                : t('games.playTime.off')}
            </span>
          </button>
          {player.status !== 'unavailable' && (
            <>
              <button type="button" className="games-playtime-btn" onClick={() => setPanel('rankings')}>
                <span aria-hidden="true">🏆</span> {t('games.rankings.button')}
              </button>
              <button type="button" className="games-playtime-btn" onClick={() => setPanel('player')}>
                <span aria-hidden="true">{player.status === 'ready' ? ANIMALS[player.player.animal] : '👤'}</span>
                {player.status === 'ready' ? formatNickname(t, player.player) : t('games.player.button')}
              </button>
            </>
          )}
        </div>

        {timeLimit.locked && (
          <p className="games-rest-banner" role="status">
            <span aria-hidden="true">🌙</span> {t('games.playTime.lockedBanner')}
          </p>
        )}

        {!profile && (
          <div className="games-profile-first">
            <h2 className="games-profile-title">{t('games.profile.title')}</h2>
            <ProfilePicker />
          </div>
        )}

        {profile && (
        <div className="games-sections">
          {visibleSections.map((section) => {
            const isOpen = openIds.has(section.id);
            const headerId = `games-section-${section.id}`;
            const panelId = `${headerId}-panel`;
            return (
              <div
                key={section.id}
                className={`games-section${isOpen ? ' is-open' : ''}`}
                style={{ '--section-color': section.color }}
              >
                <h2 className="games-section-heading">
                  <button
                    type="button"
                    id={headerId}
                    className="games-section-toggle"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleSection(section.id)}
                  >
                    <span className="games-section-icon" aria-hidden="true">{section.emoji}</span>
                    <span className="games-section-text">
                      <span className="games-section-title">{t(`games.categories.${section.id}.title`)}</span>
                      <span className="games-section-description">
                        {t(`games.categories.${section.id}.description`)}
                      </span>
                    </span>
                    <span className="games-section-count">{t('games.count', { count: section.games.length })}</span>
                    <span className="games-section-chevron" aria-hidden="true" />
                  </button>
                </h2>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={headerId}
                  className="games-section-panel"
                  inert={!isOpen}
                >
                  <div className="games-section-panel-inner">
                    <ul className="games-list">
                      {section.games.map((game) => (
                        <li key={game.id}>
                          <button
                            type="button"
                            className="game-card"
                            onClick={() => {
                              playTime.refresh();
                              setSelectedId(game.id);
                            }}
                          >
                            <GameCover cover={game.cover} />
                            <span className="game-card-body">
                              <span className="game-title">{t(`games.items.${game.id}.title`)}</span>
                              <span className="game-description">{t(`games.items.${game.id}.description`)}</span>
                              <span className="game-play" aria-hidden="true">
                                {t('games.play')} <span className="game-play-arrow">▶</span>
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {timeUp && <TimeUpScreen onClose={closeModal} onParents={openParentsFromTimeUp} />}

      {selected && !timeUp && timeLimit.warning && <PlayTimeWarning />}

      {profileOpen && (
        <Modal title={t('games.profile.title')} onClose={closeProfile}>
          <ProfilePicker current={profile} onDone={closeProfile} />
        </Modal>
      )}

      {parentsOpen && (
        <Modal title={t('games.playTime.parentsTitle')} onClose={closeParents}>
          <PlayTimeParents canPersist={canPersist} onDone={closeParents} />
        </Modal>
      )}

      {panel === 'player' && (
        <Modal title={t('games.player.title')} onClose={closePanel}>
          <PlayerPanel state={player} skipGate={returning} onRankings={() => setPanel('rankings')} />
        </Modal>
      )}

      {panel === 'rankings' && (
        <Modal title={t('games.rankings.title')} onClose={closePanel}>
          <Rankings state={player} onSignIn={() => setPanel('player')} />
        </Modal>
      )}

      {selected && !timeUp && (
        <Modal
          title={t(`games.items.${selected.id}.title`)}
          onClose={closeModal}
          maximizable={!selected.ownMaximize}
          maximized={maximized}
          onMaximizedChange={setMaximized}
          actions={<VoiceToggle />}
        >
          {GameComponent ? (
            <GameErrorBoundary key={selected.id} onClose={closeModal}>
              <Suspense fallback={<p>{t('games.loading')}</p>}>
                <GameComponent onClose={closeModal} />
              </Suspense>
            </GameErrorBoundary>
          ) : (
            <p className="game-coming-soon">{t('games.comingSoon')}</p>
          )}
        </Modal>
      )}
    </section>
  );
};

export default Games;
