export function createSound() {
  let ctx = null;
  let muted = false;

  function context() {
    const Ctx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctx || muted) return null;
    if (!ctx) ctx = new Ctx();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  }

  function tone(freq, seconds, type, gain) {
    const audio = context();
    if (!audio) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.value = gain;
    osc.connect(amp);
    amp.connect(audio.destination);
    const now = audio.currentTime;
    osc.start(now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.stop(now + seconds);
  }

  return {
    fire() {
      tone(520, 0.05, "square", 0.03);
    },
    mine() {
      tone(180, 0.03, "triangle", 0.02);
    },
    unlock() {
      tone(440, 0.08, "sine", 0.04);
      tone(660, 0.1, "sine", 0.03);
    },
    raise() {
      tone(590, 0.07, "sine", 0.03);
    },
    win() {
      tone(523, 0.2, "sine", 0.05);
      tone(659, 0.24, "sine", 0.04);
    },
    toggle() {
      muted = !muted;
      return muted;
    },
  };
}
