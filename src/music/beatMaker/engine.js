// Motor de audio del creador de ritmos (Web Audio).
//  - Un reloj programa con un poco de adelanto lo que toca en la línea de tiempo y los botones en bucle, así
//    que editar mientras suena se oye al momento y nada se descuadra.
//  - Los bucles del tablero entran en el pulso siguiente (el de la canción si suena, o el del primer bucle).
//  - Al grabar, cada botón que se toca se convierte en un clip: `onCapture({ sound, start, len, loop, every, vol })`.
//  - El audio final se calcula con las mismas funciones en un OfflineAudioContext.
import { clipHits, resolveEvery, songBeats, songSeconds, stepBeats, trackGain, TRACK_COUNT } from './model';
import { RATE } from './sounds';

const TICK_MS = 25;
const AHEAD = 0.12; // s que se programan por adelantado
const AHEAD_HIDDEN = 1.6; // con la pestaña oculta el navegador solo deja un aviso por segundo
const FADE = 0.008;

const buildGraph = (ctx, tracks) => {
  const master = ctx.createGain();
  master.gain.value = 0.7;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  master.connect(limiter).connect(ctx.destination);
  const lanes = Array.from({ length: TRACK_COUNT }, (_, i) => {
    const g = ctx.createGain();
    g.gain.value = trackGain(tracks, i);
    g.connect(master);
    return g;
  });
  return { master, lanes };
};

const hit = (ctx, dest, buffer, { when, offset = 0, dur, vol }) => {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  const end = when + dur;
  if (offset > 0) {
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + Math.min(FADE, dur / 2));
  } else {
    g.gain.setValueAtTime(vol, when);
  }
  g.gain.setValueAtTime(vol, Math.max(when + dur / 2, end - FADE));
  g.gain.linearRampToValueAtTime(0, end);
  src.connect(g).connect(dest);
  src.start(when, offset);
  src.stop(end + 0.01);
  return {
    src,
    stop: () => {
      const now = ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0, now, 0.004);
      try { src.stop(now + 0.03); } catch { /* ya parado */ }
    },
  };
};

/** Mezcla final: { channels, rate }. */
export const renderSong = async (project, getBuffer) => {
  const secs = songSeconds(project);
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * RATE), RATE);
  const { lanes } = buildGraph(ctx, project.tracks);
  const end = songBeats(project);
  const spb = 60 / project.bpm;
  for (const clip of project.clips) {
    const buffer = getBuffer(clip.sound);
    if (!buffer) continue;
    for (const h of clipHits(clip, buffer.duration, project.bpm, end)) {
      hit(ctx, lanes[clip.track], buffer, { when: h.beat * spb, dur: h.beats * spb, vol: clip.vol });
    }
  }
  const out = await ctx.startRendering();
  return { channels: [out.getChannelData(0), out.getChannelData(1)], rate: RATE };
};

const signature = (c) => `${c.sound}|${c.start}|${c.len}|${c.loop}|${c.every}|${c.track}|${c.vol}`;

export const createEngine = ({ project: initial, getBuffer, onChange, onCapture }) => {
  let project = initial;
  let ctx = null;
  let graph = null;
  let timer = null;

  let playing = false;
  let recording = false;
  let repeat = false;
  let metronome = false;
  let origin = 0; // instante del contexto en el que cae el pulso 0 de esta vuelta
  let sched = 0; // pulso hasta el que ya está programado
  let from = 0; // pulso desde el que se dio a reproducir
  let wrapped = false;
  let resting = 0; // posición con la canción parada
  const voices = new Set(); // sonidos de la línea de tiempo
  const skip = new Set(); // clips recién grabados: ya se han oído en esta pasada
  const loops = new Map(); // botón → bucle en marcha
  const shots = new Map(); // botón → último golpe
  let anchor = 0; // pulso de referencia de los bucles con la canción parada

  const spb = () => 60 / project.bpm;
  const end = () => songBeats(project);
  const emit = () => onChange({ playing, recording, loops: [...loops.keys()] });

  const ensure = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ latencyHint: 'interactive' });
      graph = buildGraph(ctx, project.tracks);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  };

  const beatAt = (time) => {
    const beat = (time - origin) / spb();
    if (beat < 0 && wrapped) return beat + end();
    return wrapped ? beat : Math.max(from, beat);
  };
  const position = () => (playing ? Math.min(end(), beatAt(ctx.currentTime)) : resting);

  const nextGrid = (time) => {
    const zero = playing ? origin : anchor;
    if (!playing && !loops.size) return time;
    return zero + Math.ceil((time - zero) / spb() - 1e-3) * spb();
  };

  const silence = () => { voices.forEach((v) => v.stop()); voices.clear(); };

  const click = (when, strong) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = strong ? 1500 : 1000;
    g.gain.setValueAtTime(0.25, when);
    g.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
    o.connect(g).connect(graph.master);
    o.start(when);
    o.stop(when + 0.06);
  };

  // Programa lo que empieza en [a, b). Con `first`, también lo que ya estaba sonando en `a`.
  const schedule = (a, b, first = false) => {
    const beatSecs = spb();
    for (const clip of project.clips) {
      if (skip.has(clip.id) || clip.start >= b) continue;
      const buffer = getBuffer(clip.sound);
      if (!buffer) continue;
      for (const h of clipHits(clip, buffer.duration, project.bpm, end())) {
        const late = first && h.beat < a && h.beat + h.beats > a + 1e-3 ? a - h.beat : 0;
        if ((h.beat < a && !late) || h.beat >= b) continue;
        const voice = hit(ctx, graph.lanes[clip.track], buffer, {
          when: Math.max(ctx.currentTime, origin + (h.beat + late) * beatSecs),
          offset: late * beatSecs,
          dur: (h.beats - late) * beatSecs,
          vol: clip.vol,
        });
        voice.clip = clip.id;
        voice.sig = signature(clip);
        voices.add(voice);
        voice.src.onended = () => voices.delete(voice);
      }
    }
    if (metronome) for (let n = Math.ceil(a - 1e-6); n < b; n += 1) click(Math.max(ctx.currentTime, origin + n * beatSecs), n % 4 === 0);
  };

  const closeCaptures = () => {
    const at = position();
    loops.forEach((loop, i) => {
      if (loop.recStart === null) return;
      capture(project.pads[i], loop.recStart, at - loop.recStart);
      loop.recStart = null;
    });
  };

  const capture = (pad, start, len = null) => {
    if (len !== null && len <= 0) return;
    const buffer = getBuffer(pad.sound);
    if (!buffer) return;
    const id = onCapture({
      sound: pad.sound, start, len, loop: len !== null, vol: pad.vol,
      every: resolveEvery(pad.every, buffer.duration, project.bpm),
    });
    if (id) skip.add(id);
  };

  const sleep = () => { if (!playing && !loops.size) { clearInterval(timer); timer = null; } };
  const wake = () => { if (!timer) timer = setInterval(tick, TICK_MS); };

  const halt = (at) => {
    if (!playing) return;
    if (recording) closeCaptures();
    // Los bucles del tablero siguen: se quedan con el pulso que llevaba la canción.
    anchor = origin;
    playing = false;
    recording = false;
    resting = at;
    silence();
    skip.clear();
    sleep();
    emit();
  };

  function tick() {
    const ahead = ctx.currentTime + (document.hidden ? AHEAD_HIDDEN : AHEAD);
    if (playing) {
      const last = end();
      const to = (ahead - origin) / spb();
      if (to < last) {
        if (to > sched) { schedule(sched, to); sched = to; }
      } else {
        if (sched < last) { schedule(sched, last); sched = last; }
        if (repeat && !recording) {
          origin += last * spb();
          wrapped = true;
          skip.clear();
          sched = Math.max(0, (ahead - origin) / spb());
          schedule(0, sched);
        } else if (ctx.currentTime >= origin + last * spb()) {
          halt(0);
        }
      }
    }
    loops.forEach((loop, i) => {
      const pad = project.pads[i];
      const buffer = getBuffer(pad.sound);
      if (!buffer) return;
      const step = stepBeats(resolveEvery(pad.every, buffer.duration, project.bpm), buffer.duration, project.bpm) * spb();
      if (loop.next < ctx.currentTime - step) loop.next = nextGrid(ctx.currentTime);
      while (loop.next < ahead) {
        loop.voice = hit(ctx, graph.master, buffer, {
          when: Math.max(ctx.currentTime, loop.next), dur: Math.min(buffer.duration, step), vol: pad.vol,
        });
        loop.next += step;
      }
    });
  }

  const start = (at, rec = false) => {
    ensure();
    silence();
    skip.clear();
    from = at >= end() - 0.01 ? 0 : at;
    let when = ctx.currentTime + 0.06;
    if (loops.size) { // entra con los bucles que ya suenan
      if (playing) anchor = origin;
      playing = false;
      when = nextGrid(when);
      from = Math.floor(from);
    }
    origin = when - from * spb();
    playing = true;
    recording = rec;
    wrapped = false;
    sched = from;
    const to = Math.min(end(), (Math.max(ctx.currentTime + AHEAD, when + 0.01) - origin) / spb());
    schedule(from, to, true);
    sched = to;
    loops.forEach((loop) => { loop.recStart = rec ? from : null; });
    wake();
    emit();
  };

  const stopLoop = (i) => {
    const loop = loops.get(i);
    if (!loop) return;
    if (recording && loop.recStart !== null) capture(project.pads[i], loop.recStart, position() - loop.recStart);
    loop.voice?.stop();
    loops.delete(i);
    sleep();
  };

  return {
    position,
    unlock: () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); },

    setProject(next) {
      const prev = project;
      if (next === prev) return;
      const at = position();
      const oldEnd = end();
      project = next;
      if (!ctx) { resting = Math.min(resting, end()); return; }
      const now = ctx.currentTime;
      graph.lanes.forEach((g, i) => g.gain.setTargetAtTime(trackGain(next.tracks, i), now, 0.015));
      if (next.pads !== prev.pads) {
        loops.forEach((loop, i) => { if (next.pads[i].sound !== prev.pads[i].sound || next.pads[i].mode !== 'loop') { loop.voice?.stop(); loops.delete(i); } });
        sleep();
        emit();
      }
      if (next.bpm !== prev.bpm || end() !== oldEnd) {
        const rec = recording;
        const starts = [...loops.values()].map((l) => l.recStart);
        if (playing) {
          const kept = new Set(skip);
          loops.forEach((loop) => { loop.voice?.stop(); });
          const active = [...loops];
          loops.clear(); // la canción manda: los bucles se recolocan sobre su pulso
          start(Math.min(at, end()), rec);
          kept.forEach((id) => skip.add(id));
          active.forEach(([i, loop], k) => loops.set(i, { ...loop, next: nextGrid(ctx.currentTime), recStart: starts[k] }));
          emit();
        } else {
          resting = Math.min(resting, end());
          if (loops.size) {
            anchor = now + 0.03;
            loops.forEach((loop) => { loop.voice?.stop(); loop.next = anchor; });
          }
        }
        return;
      }
      if (next.clips !== prev.clips && voices.size) {
        const sigs = new Map(next.clips.map((c) => [c.id, signature(c)]));
        voices.forEach((v) => { if (sigs.get(v.clip) !== v.sig) { v.stop(); voices.delete(v); } });
      }
    },

    setOptions(options) {
      repeat = options.repeat;
      metronome = options.metronome;
    },

    play: () => start(resting),
    record: () => start(resting, true),
    pause: () => halt(position()),
    stop() { halt(0); resting = 0; },
    seek(beat) {
      const at = Math.min(end(), Math.max(0, beat));
      if (playing && !recording) start(at);
      else if (!playing) resting = at;
    },

    /** Toca un botón: un golpe, o enciende/apaga su bucle. */
    press(i) {
      ensure();
      const pad = project.pads[i];
      const buffer = getBuffer(pad.sound);
      if (!buffer) return;
      if (pad.mode === 'loop') {
        if (loops.has(i)) stopLoop(i);
        else {
          const now = ctx.currentTime + 0.005;
          const next = nextGrid(now);
          if (!playing && !loops.size) anchor = next;
          loops.set(i, { next, voice: null, recStart: recording ? Math.min(end(), beatAt(next)) : null });
          wake();
          tick();
        }
        emit();
        return;
      }
      shots.get(i)?.stop();
      shots.set(i, hit(ctx, graph.master, buffer, { when: ctx.currentTime, dur: buffer.duration, vol: pad.vol }));
      if (recording) capture(pad, position());
    },

    stopLoops() {
      [...loops.keys()].forEach(stopLoop);
      shots.forEach((s) => s.stop());
      shots.clear();
      emit();
    },

    destroy() {
      clearInterval(timer);
      timer = null;
      playing = false;
      ctx?.close().catch(() => {});
      ctx = null;
    },
  };
};
