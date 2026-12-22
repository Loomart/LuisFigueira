// Azar para los juegos de letras y números. `rnd` se puede cambiar por uno con semilla (scripts/learningGames/verify.mjs).
export const rand = (n, rnd = Math.random) => Math.floor(rnd() * n);

/** Entero entre a y b, ambos incluidos. */
export const between = (a, b, rnd = Math.random) => a + rand(b - a + 1, rnd);

export const pickOne = (arr, rnd = Math.random) => arr[rand(arr.length, rnd)];

export const shuffle = (arr, rnd = Math.random) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1, rnd);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
