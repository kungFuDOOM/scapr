// Pure procedural Web Audio synthesizer for city life, skilling, driving, and alerts.
// Respects the user's sound setting and unlocks cleanly on first pointer/key gesture.

export function createAudio(config = true) {
  let enabled = typeof config === 'function' ? true : typeof config === 'object' ? (config.enabled ?? true) : Boolean(config);
  const checkEnabled = typeof config === 'function' ? () => Boolean(config()) : () => enabled;
  let ctx = null;
  let unlocked = false;

  function ensure() {
    if (!checkEnabled()) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    ensure();
  }
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true, passive: true });

  function tone(freq, duration, { type = 'triangle', gain = 0.08, endFreq = null, delay = 0 } = {}) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // The engine note: one oscillator that follows the speed for as long as you drive.
  let motor = null;
  function stopMotor() {
    if (!motor || !ctx) return;
    const { osc, gain } = motor;
    motor = null;
    gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
    osc.stop(ctx.currentTime + 0.5);
  }

  /** Short filtered noise: the crunch in a chop, a chip of stone, a splash. */
  let noise = null;
  function hiss(duration, { gain = 0.05, freq = 1200, q = 0.8, delay = 0 } = {}) {
    const c = ensure();
    if (!c) return;
    if (!noise) {
      noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const data = noise.getChannelData(0);
      for (let k = 0; k < data.length; k++) data[k] = Math.random() * 2 - 1;
    }
    const now = c.currentTime + delay;
    const source = c.createBufferSource();
    source.buffer = noise;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter).connect(g).connect(c.destination);
    source.start(now);
    source.stop(now + duration);
  }

  const api = {
    /** Call every frame while driving with speed 0 to 1, or null to switch off. */
    motor(speed) {
      if (speed === null || !checkEnabled()) return stopMotor();
      const c = ensure();
      if (!c || c.state !== 'running') return undefined;
      if (!motor) {
        const osc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const gain = c.createGain();
        osc.type = 'sawtooth';
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        gain.gain.value = 0.0001;
        osc.connect(filter).connect(gain).connect(c.destination);
        osc.start();
        motor = { osc, filter, gain };
      }
      const now = c.currentTime;
      motor.osc.frequency.setTargetAtTime(38 + speed * 74, now, 0.09);
      motor.filter.frequency.setTargetAtTime(220 + speed * 520, now, 0.12);
      motor.gain.gain.setTargetAtTime(0.012 + speed * 0.016, now, 0.1);
      return undefined;
    },
    chop() {
      hiss(0.09, { gain: 0.09, freq: 700 });
      tone(150, 0.08, { type: 'triangle', gain: 0.07, endFreq: 85 });
    },
    mine() {
      hiss(0.05, { gain: 0.05, freq: 3200, q: 2 });
      tone(1480, 0.09, { type: 'triangle', gain: 0.03, endFreq: 1180 });
    },
    splash() { hiss(0.22, { gain: 0.045, freq: 900, q: 0.5 }); },
    gain() { tone(660, 0.09, { type: 'triangle', gain: 0.045, endFreq: 780 }); },
    skid() { hiss(0.18, { gain: 0.03, freq: 1700, q: 3 }); },
    brake() { hiss(0.32, { gain: 0.035, freq: 1300, q: 2.4 }); },
    setEnabled(next) {
      enabled = Boolean(next);
      if (!enabled) stopMotor();
    },
    isEnabled: () => checkEnabled(),
    tap() { tone(520, 0.06, { type: 'sine', gain: 0.04, endFreq: 680 }); },
    xp() {
      tone(587, 0.11, { type: 'triangle', gain: 0.06 });
      tone(880, 0.14, { type: 'triangle', gain: 0.05, delay: 0.06 });
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone(f, 0.22, { type: 'triangle', gain: 0.08, delay: i * 0.075 });
      });
    },
    cash() {
      tone(987.77, 0.09, { type: 'sine', gain: 0.07 });
      tone(1318.5, 0.18, { type: 'sine', gain: 0.07, delay: 0.07 });
    },
    horn() {
      tone(370, 0.24, { type: 'sawtooth', gain: 0.045 });
      tone(466, 0.24, { type: 'sawtooth', gain: 0.04 });
    },
    door() {
      tone(190, 0.09, { type: 'triangle', gain: 0.07, endFreq: 120 });
    },
    engine() {
      tone(110, 0.16, { type: 'sawtooth', gain: 0.05, endFreq: 175 });
    },
    bump() {
      tone(135, 0.09, { type: 'triangle', gain: 0.06, endFreq: 70 });
    },
    siren() {
      tone(640, 0.22, { type: 'sine', gain: 0.035, endFreq: 860 });
      tone(860, 0.22, { type: 'sine', gain: 0.035, endFreq: 640, delay: 0.22 });
    },
    hack() {
      [440, 620, 820].forEach((f, i) => tone(f, 0.07, { type: 'square', gain: 0.03, delay: i * 0.05 }));
    },
    warn() {
      tone(310, 0.16, { type: 'sawtooth', gain: 0.05, endFreq: 210 });
    },
    complete() {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        tone(f, 0.2, { type: 'triangle', gain: 0.075, delay: i * 0.07 });
      });
    },
    play(name) {
      const alias = { click: 'tap', level: 'levelUp', success: 'complete', busted: 'warn' }[name] ?? name;
      if (typeof api[alias] === 'function' && alias !== 'play' && alias !== 'setEnabled' && alias !== 'isEnabled') {
        api[alias]();
      }
    },
  };
  return api;
}
