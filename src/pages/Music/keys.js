// Teclas del tablero, en filas de cinco. Se usa la posición física (`code`), así funciona en cualquier teclado.
export const PAD_KEYS = [
  ...'12345'.split('').map((label) => ({ label, code: `Digit${label}` })),
  ...'QWERTASDFGZXCVB'.split('').map((label) => ({ label, code: `Key${label}` })),
  ...'67890'.split('').map((label) => ({ label, code: `Digit${label}` })),
];
