// All-synth WebAudio: villager hmm, the low whistle, the adder's hiss, the
// bell, and the small punctuation of a case going well or badly. No sample
// files; everything is oscillators and noise, started on the first gesture.

let ac: AudioContext | null = null;
let master: GainNode | null = null;

export function ensureAudio(): void {
  if (ac === null) {
    const AC = window.AudioContext;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.5;
    master.connect(ac.destination);
  }
  if (ac.state === 'suspended') void ac.resume();
}

export type Sfx =
  | 'hmm'
  | 'whistle'
  | 'hiss'
  | 'bell'
  | 'sting'
  | 'chime'
  | 'knock'
  | 'click';

function noiseBuffer(seconds: number): AudioBuffer {
  const buf = ac?.createBuffer(1, Math.floor((ac?.sampleRate ?? 44100) * seconds), ac?.sampleRate ?? 44100) as AudioBuffer;
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function play(name: Sfx): void {
  if (ac === null || master === null) return;
  const t = ac.currentTime;
  const g = ac.createGain();
  g.connect(master);
  switch (name) {
    case 'hmm': {
      // a villager's idle hum: low sine with a slow vibrato and a fifth above
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = 174;
      const o2 = ac.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = 261;
      const g2 = ac.createGain();
      g2.gain.value = 0.35;
      const lfo = ac.createOscillator();
      lfo.frequency.value = 5.5;
      const lg = ac.createGain();
      lg.gain.value = 7;
      lfo.connect(lg);
      lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g);
      o2.connect(g2);
      g2.connect(g);
      o.start(t);
      o2.start(t);
      lfo.start(t);
      o.stop(t + 0.75);
      o2.stop(t + 0.75);
      lfo.stop(t + 0.75);
      break;
    }
    case 'whistle': {
      // the low, clear whistle: two descending sines, soft attack
      for (const [f, at] of [
        [740, 0],
        [520, 0.38],
      ] as Array<[number, number]>) {
        const o = ac.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t + at);
        o.frequency.linearRampToValueAtTime(f * 0.92, t + at + 0.34);
        const gg = ac.createGain();
        gg.gain.setValueAtTime(0.0001, t + at);
        gg.gain.exponentialRampToValueAtTime(0.16, t + at + 0.06);
        gg.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.36);
        o.connect(gg);
        gg.connect(master);
        o.start(t + at);
        o.stop(t + at + 0.4);
      }
      g.disconnect();
      return;
    }
    case 'hiss': {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(1.1);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600, t);
      bp.frequency.exponentialRampToValueAtTime(700, t + 1.0);
      bp.Q.value = 1.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.2, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      src.connect(bp);
      bp.connect(g);
      src.start(t);
      break;
    }
    case 'bell': {
      // FM bell: loudest block in the game, canon volume 24
      const car = ac.createOscillator();
      car.type = 'sine';
      car.frequency.value = 622;
      const mod = ac.createOscillator();
      mod.frequency.value = 933;
      const mg = ac.createGain();
      mg.gain.value = 260;
      mod.connect(mg);
      mg.connect(car.frequency);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      car.connect(g);
      car.start(t);
      mod.start(t);
      car.stop(t + 1.7);
      mod.stop(t + 1.7);
      break;
    }
    case 'sting': {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 110;
      const o2 = ac.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.value = 116.5;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(lp);
      o2.connect(lp);
      lp.connect(g);
      o.start(t);
      o2.start(t);
      o.stop(t + 0.55);
      o2.stop(t + 0.55);
      break;
    }
    case 'chime': {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ac!.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        const gg = ac!.createGain();
        gg.gain.setValueAtTime(0.0001, t + i * 0.13);
        gg.gain.exponentialRampToValueAtTime(0.14, t + i * 0.13 + 0.02);
        gg.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.13 + 0.5);
        o.connect(gg);
        gg.connect(master!);
        o.start(t + i * 0.13);
        o.stop(t + i * 0.13 + 0.55);
      });
      g.disconnect();
      return;
    }
    case 'knock': {
      const src = ac.createBufferSource();
      src.buffer = noiseBuffer(0.12);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(lp);
      lp.connect(g);
      src.start(t);
      break;
    }
    case 'click': {
      const o = ac.createOscillator();
      o.type = 'square';
      o.frequency.value = 820;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.06, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g);
      o.start(t);
      o.stop(t + 0.08);
      break;
    }
  }
}