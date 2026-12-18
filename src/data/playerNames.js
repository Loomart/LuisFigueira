/**
 * Kid-safe player nicknames: an adjective + an animal + a number (1–99),
 * all picked from fixed lists, so no one types a real name or a bad word.
 * The words are translated under games.player.adjectives / animals in the four
 * locale files; Spanish, Portuguese and French also give each animal a
 * grammatical gender (games.player.animalGender) so the adjective agrees
 * (i18next context: `clever_female`).
 *
 * Keep both lists in sync with the checks in supabase/players.sql.
 */
export const ADJECTIVES = [
  'happy', 'brave', 'speedy', 'clever', 'sunny', 'lucky', 'mighty', 'sparkly',
  'cosmic', 'gentle', 'bouncy', 'curious', 'friendly', 'super', 'jolly', 'dreamy',
];

/** Animal id → emoji used as the player's picture. */
export const ANIMALS = {
  penguin: '🐧', fox: '🦊', panda: '🐼', owl: '🦉',
  turtle: '🐢', bunny: '🐰', lion: '🦁', koala: '🐨',
  dolphin: '🐬', octopus: '🐙', frog: '🐸', tiger: '🐯',
  unicorn: '🦄', dino: '🦕', bee: '🐝', whale: '🐳',
};

export const ANIMAL_IDS = Object.keys(ANIMALS);

const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const randomNumber = () => 1 + Math.floor(Math.random() * 99);

export const randomNickname = () => ({
  adjective: pick(ADJECTIVES),
  animal: pick(ANIMAL_IDS),
  number: randomNumber(),
});

/** Nickname in the current language, e.g. "Brave Penguin 42" / "Pingüino Valiente 42". */
export const formatNickname = (t, { adjective, animal, number }) => {
  const gender = t(`games.player.animalGender.${animal}`, { defaultValue: '' });
  return t('games.player.nameFormat', {
    adjective: t(`games.player.adjectives.${adjective}`, gender ? { context: gender } : undefined),
    animal: t(`games.player.animals.${animal}`),
    number,
  });
};
