/**
 * A short two-note chime made with Web Audio (no audio file to load). Browsers only
 * allow sound after the page has been interacted with, which turning the sound toggle
 * on counts as; until then this fails silently.
 */
let context: AudioContext | null = null;

export function playChime() {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    const now = context.currentTime;
    for (const [i, frequency] of [880, 1318.5].entries()) {
      const start = now + i * 0.12;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = "sine";
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(gain).connect(context.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    }
  } catch {
    // No Web Audio, or blocked: the toast still shows.
  }
}
