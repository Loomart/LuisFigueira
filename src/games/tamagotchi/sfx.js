/**
 * Pitidos de «aparato de bolsillo» del Tamagotchi (Web Audio, ondas cuadradas; sin archivos de audio).
 * Solo suenan por un toque del jugador en el aparato. Se pueden silenciar (`mute` va en la cuenta).
 * Siguen la regla de la web: los efectos suenan encima de la música y nunca la pausan.
 */
const PATTERNS = {
  select: [[880, 0.04]],
  ok: [[660, 0.07], [880, 0.09]],
  no: [[220, 0.14], [165, 0.18]],
  eat: [[523, 0.06], [659, 0.06], [523, 0.06], [659, 0.06]],
  clean: [[988, 0.05], [1175, 0.05], [1319, 0.08]],
  heal: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.14]],
  sleep: [[784, 0.12], [659, 0.12], [523, 0.2]],
  wake: [[523, 0.1], [659, 0.1], [784, 0.16]],
  win: [[784, 0.08], [988, 0.08], [1175, 0.08], [1568, 0.2]],
  lose: [[392, 0.12], [330, 0.12], [262, 0.24]],
  hatch: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.1], [784, 0.1], [1047, 0.3]],
};

let ctx = null;

/** Reproduce un pitido (`name` de PATTERNS). No hace nada si `muted` o no hay Web Audio. */
export const beep = (name, muted = false) => {
  const pattern = PATTERNS[name];
  if (muted || !pattern || typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx ||= new AC();
    if (ctx.state === 'suspended') ctx.resume();
    let t = ctx.currentTime + 0.01;
    for (const [freq, dur] of pattern) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      t += dur;
    }
  } catch { /* sin audio */ }
};

/** Qué pitido corresponde al resultado de un cuidado (`reason` de engine.act). */
export const soundFor = (res) => {
  if (!res.ok) return 'no';
  return { ate: 'eat', played: 'win', cleaned: 'clean', healed: 'heal', sleep: 'sleep', wake: 'wake' }[res.reason] || 'ok';
};
