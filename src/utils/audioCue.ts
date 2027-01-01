/**
 * Gentle monochrome Web Audio API completion chime (zero external assets).
 * Safe no-op in headless/Node environments or when AudioContext is blocked.
 */
export function playCompletionCue(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number, peakGain: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(784, 0, 0.16, 0.055);
    playTone(1046.5, 0.11, 0.24, 0.055);

    window.setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 480);
  } catch {
    // Ignore autoplay/browser audio restrictions silently
  }
}
