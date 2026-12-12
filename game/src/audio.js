// Tiny WebAudio synth: no audio files, everything generated. Mute with the Sound button.
let ctx = null, muted = false;
export const isMuted = () => muted;
export function toggleMute() { muted = !muted; return muted; }
function tone(freq, dur, type = 'sine', gain = 0.06, slide = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio is optional */ }
}
export const sfx = {
  card: () => tone(520, 0.09, 'triangle', 0.05, 220),
  hit: () => tone(160, 0.14, 'sawtooth', 0.05, -90),
  block: () => tone(300, 0.1, 'square', 0.03, -60),
  hurt: () => tone(110, 0.2, 'sawtooth', 0.07, -50),
  coin: () => { tone(880, 0.08, 'sine', 0.05); setTimeout(() => tone(1320, 0.12, 'sine', 0.05), 70); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.06), i * 110)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 140)),
  turn: () => tone(440, 0.07, 'sine', 0.035),
};
