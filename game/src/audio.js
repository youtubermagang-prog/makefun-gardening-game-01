// TERAS KEBUN — sound. Everything is synthesized with WebAudio: no audio files,
// no network. The context is created only after a user gesture (browser autoplay
// rules), so in ?shot= screenshot mode it simply never starts and stays silent.
export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  let padStarted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.4;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.5);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      startPad();
    } catch {
      ctx = null;
    }
  }

  // A soft major-chord pad underneath everything, like late-afternoon sun.
  function startPad() {
    if (!ctx || padStarted) return;
    padStarted = true;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.03;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 640;
    for (const freq of [220, 277.2, 329.6]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = Math.random() * 6 - 3;
      osc.connect(filter);
      osc.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();
    filter.connect(padGain);
    padGain.connect(master);
  }

  function tone({ type = 'sine', from, to = from, dur = 0.15, vol = 0.2, when = 0 }) {
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise({ dur = 0.3, vol = 0.2, from = 3000, to = 800, when = 0 }) {
    if (!ctx || !noiseBuf) return;
    const t0 = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t0 + dur);
    filter.Q.value = 0.8;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.4;
      return muted;
    },
    start() {
      tone({ type: 'triangle', from: 523, to: 784, dur: 0.22, vol: 0.2 });
      tone({ type: 'triangle', from: 784, dur: 0.18, vol: 0.16, when: 0.14 });
    },
    plant() {
      tone({ type: 'triangle', from: 420, to: 640, dur: 0.12, vol: 0.2 });
    },
    water() {
      noise({ dur: 0.45, vol: 0.22, from: 2600, to: 700 });
    },
    harvest() {
      tone({ type: 'sine', from: 880, dur: 0.14, vol: 0.2 });
      tone({ type: 'sine', from: 1318, dur: 0.2, vol: 0.18, when: 0.09 });
    },
    coin() {
      tone({ type: 'square', from: 1568, to: 2093, dur: 0.09, vol: 0.08 });
    },
    buy() {
      tone({ type: 'triangle', from: 660, dur: 0.1, vol: 0.16 });
      tone({ type: 'triangle', from: 990, dur: 0.12, vol: 0.14, when: 0.07 });
    },
    clear() {
      tone({ type: 'triangle', from: 300, to: 520, dur: 0.12, vol: 0.16 });
    },
    pest() {
      tone({ type: 'sawtooth', from: 130, to: 90, dur: 0.28, vol: 0.12 });
    },
    season() {
      [523, 659, 784].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.2, vol: 0.16, when: i * 0.11 }));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.28, vol: 0.18, when: i * 0.13 }));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone({ type: 'triangle', from: f, dur: 0.3, vol: 0.16, when: i * 0.16 }));
    },
  };
}
