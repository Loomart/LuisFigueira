/** WAV PCM de 16 bits a partir de los canales (Float32Array). Si algo pasa de 1, baja todo para no distorsionar. */
export const encodeWav = (channels, rate) => {
  const frames = channels[0].length;
  const count = channels.length;
  let peak = 1;
  for (const ch of channels) for (let i = 0; i < frames; i += 1) peak = Math.max(peak, Math.abs(ch[i]));
  const bytes = frames * count * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at, s) => { for (let i = 0; i < s.length; i += 1) view.setUint8(at + i, s.charCodeAt(i)); };
  text(0, 'RIFF');
  view.setUint32(4, 36 + bytes, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, count, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * count * 2, true);
  view.setUint16(32, count * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, bytes, true);
  let at = 44;
  for (let i = 0; i < frames; i += 1) {
    for (let c = 0; c < count; c += 1, at += 2) view.setInt16(at, Math.round((channels[c][i] / peak) * 32767), true);
  }
  return view.buffer;
};
