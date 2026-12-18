import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ParentGate } from '../../components/PlayTime/PlayTimeParents';
import { gameProfile, PROFILE_EMOJI, PROFILES } from '../../lib/gameProfile';

/**
 * "Who is playing?": Peques (kid) or Mayores (adult). Peques is one tap;
 * Mayores asks the grown-up question first, so a child in kid mode cannot
 * switch by themselves. `onDone` runs after a pick.
 */
const ProfilePicker = ({ current = null, onDone }) => {
  const { t } = useTranslation();
  const [gate, setGate] = useState(false);

  const pick = (profile) => {
    gameProfile.set(profile);
    onDone?.();
  };

  if (gate) return <ParentGate intro={t('games.profile.gateIntro')} onPass={() => pick('adult')} />;

  return (
    <div className="gp-picker">
      <p className="gp-intro">{t('games.profile.intro')}</p>
      <ul className="gp-options">
        {PROFILES.map((profile) => (
          <li key={profile}>
            <button
              type="button"
              className={`gp-option gp-option-${profile}${current === profile ? ' is-current' : ''}`}
              aria-pressed={current === profile}
              onClick={() => (profile === 'adult' && current !== 'adult' ? setGate(true) : pick(profile))}
            >
              <span className="gp-option-emoji" aria-hidden="true">{PROFILE_EMOJI[profile]}</span>
              <span className="gp-option-name">{t(`games.profile.${profile}.name`)}</span>
              <span className="gp-option-help">{t(`games.profile.${profile}.help`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ProfilePicker;
