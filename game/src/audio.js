// Tiny procedural sound for Starward Drift — no audio files, every tone
// is synthesised with WebAudio when an event happens. Browsers require a
// first gesture before sound, so the engine stays silent until then.

export function createAudio() {
  let context = null;
  let unlocked = false;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqFrom, freqTo, seconds, type, volume) {
    if (!unlocked) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  return {
    unlock() {
      unlocked = true;
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    scan() { tone(880, 1320, 0.16, 'sine', 0.08); },
    discovery() { tone(523, 1046, 0.34, 'triangle', 0.12); setTimeout(() => tone(784, 1568, 0.3, 'sine', 0.08), 70); },
    hurt() { tone(180, 60, 0.28, 'sawtooth', 0.12); },
    refuel() { tone(392, 587, 0.22, 'sine', 0.09); },
    win() { tone(523, 1318, 0.7, 'triangle', 0.14); },
  };
}
