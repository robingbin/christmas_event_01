let ctx = null;

/** Browsers allow sound only after a click, so call this from a button. */
export async function unlockSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;
  if (!ctx) ctx = new AudioCtx();
  await ctx.resume();
  return ctx.state === "running";
}

/** Three soft bell notes. Does nothing until sound is unlocked. */
export function playChime() {
  if (!ctx || ctx.state !== "running") return;
  [659.25, 783.99, 1046.5].forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.28;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.5);
  });
}
