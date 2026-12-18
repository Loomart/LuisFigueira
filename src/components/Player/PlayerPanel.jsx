import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ANIMALS, formatNickname } from '../../data/playerNames';
import { playerStore } from '../../lib/player';
import { ParentGate } from '../PlayTime/PlayTimeParents';
import NicknamePicker from './NicknamePicker';
import SignIn from './SignIn';
import '../PlayTime/PlayTime.css';
import './Player.css';

/** The signed-in player: nickname, rankings, rename, sign out, delete. */
const PlayerCard = ({ player, onRankings }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState('card'); // card | rename | deleteGate | deleteConfirm
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  if (mode === 'rename') {
    return (
      <NicknamePicker
        initial={{ adjective: player.adjective, animal: player.animal, number: player.number }}
        onDone={() => setMode('card')}
        onCancel={() => setMode('card')}
      />
    );
  }

  if (mode === 'deleteGate') {
    return <ParentGate intro={t('games.player.gateIntro')} onPass={() => setMode('deleteConfirm')} />;
  }

  if (mode === 'deleteConfirm') {
    const remove = async () => {
      setBusy(true);
      setError(false);
      const ok = await playerStore.deleteAccount();
      setBusy(false);
      if (!ok) setError(true);
    };
    return (
      <div className="pl-delete">
        <p>{t('games.player.deleteText')}</p>
        {error && <p className="pl-message is-error" role="alert">{t('games.player.deleteError')}</p>}
        <div className="pl-actions">
          <button type="button" className="pt-btn" onClick={() => setMode('card')} disabled={busy}>
            {t('games.player.cancel')}
          </button>
          <button type="button" className="pt-btn pl-btn-danger" onClick={remove} disabled={busy}>
            {t('games.player.deleteConfirm')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pl-card">
      <span className="pl-avatar pl-avatar-big" aria-hidden="true">{ANIMALS[player.animal]}</span>
      <p className="pl-card-hello">{t('games.player.hello')}</p>
      <p className="pl-card-name">{formatNickname(t, player)}</p>
      <p className="pl-note">{t('games.player.readyHelp')}</p>
      <div className="pl-card-actions">
        <button type="button" className="pt-btn pt-btn-primary" onClick={onRankings}>
          <span aria-hidden="true">🏆</span> {t('games.rankings.button')}
        </button>
        <button type="button" className="pt-btn" onClick={() => setMode('rename')}>
          <span aria-hidden="true">✏️</span> {t('games.player.rename')}
        </button>
        <button type="button" className="pt-btn" onClick={() => playerStore.signOut()}>
          {t('games.player.signOut')}
        </button>
      </div>
      <button type="button" className="pl-link pl-link-danger" onClick={() => setMode('deleteGate')}>
        {t('games.player.delete')}
      </button>
    </div>
  );
};

/**
 * Player account panel (inside the "Player" modal on /games).
 * Signing in and creating a player are for grown-ups: a multiplication
 * question comes first, as for the play-time settings.
 */
const PlayerPanel = ({ state, onRankings, skipGate = false }) => {
  const { t } = useTranslation();
  const [unlocked, setUnlocked] = useState(skipGate);

  switch (state.status) {
    case 'unavailable':
      return <p className="pl-intro">{t('games.player.unavailable')}</p>;
    case 'loading':
      return <p className="pl-intro">{t('games.loading')}</p>;
    case 'error':
      return (
        <div className="pl-card">
          <p className="pl-message is-error" role="alert">{t('games.player.loadError')}</p>
          <button type="button" className="pt-btn" onClick={() => playerStore.sync(state.userId, { force: true })}>
            {t('games.player.retry')}
          </button>
        </div>
      );
    case 'needsPlayer':
      return (
        <div className="pl-create">
          <h3 className="pl-title">{t('games.player.createTitle')}</h3>
          <p className="pl-intro">{t('games.player.createHelp')}</p>
          <NicknamePicker needsConsent />
          <button type="button" className="pl-link" onClick={() => playerStore.signOut()}>
            {t('games.player.signOut')}
          </button>
        </div>
      );
    case 'ready':
      return <PlayerCard player={state.player} onRankings={onRankings} />;
    default: // signedOut
      return unlocked ? (
        <SignIn notice={state.notice} />
      ) : (
        <ParentGate intro={t('games.player.gateIntro')} onPass={() => setUnlocked(true)} />
      );
  }
};

export default PlayerPanel;
