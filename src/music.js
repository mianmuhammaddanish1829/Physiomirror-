// Plays a fast 160 BPM beat with the Web Audio API. Returns a function that stops it.
export default function startBeat() {
  const ctx = new AudioContext();
  const step = 60 / 160 / 2; // eighth notes, 16 per 3-second move
  const bass = [110, 110, 131, 110, 147, 110, 165, 147];
  const lead = [440, 523, 659, 523, 587, 659, 784, 659];

  function tone(freq, time, length, volume, type, endFreq = freq) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + length);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(time);
    osc.stop(time + length);
  }

  let n = 0;
  let nextTime = ctx.currentTime + 0.05;
  const timer = setInterval(() => {
    while (nextTime < ctx.currentTime + 0.2) {
      if (n % 2 === 0) tone(150, nextTime, 0.15, 0.5, "sine", 40); // kick drum
      else tone(8000, nextTime, 0.04, 0.04, "square"); // hi-hat
      tone(bass[n % 8], nextTime, step, 0.12, "sawtooth");
      if (n % 16 >= 8) tone(lead[n % 8], nextTime, step, 0.07, "square");
      nextTime += step;
      n++;
    }
  }, 50);
  ctx.resume();

  return () => {
    clearInterval(timer);
    ctx.close();
  };
}
