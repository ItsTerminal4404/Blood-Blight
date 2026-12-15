const recipes = {
  "footstep-grass": { notes: [105, 78], duration: 0.075, wave: "triangle", volume: 0.09 },
  "footstep-stone": { notes: [145, 92], duration: 0.085, wave: "square", volume: 0.07 },
  jump: { notes: [180, 420], duration: 0.22, wave: "sine", volume: 0.12, glide: true },
  land: { notes: [100, 55], duration: 0.18, wave: "triangle", volume: 0.16, noise: true },
  dash: { notes: [620, 220, 780], duration: 0.24, wave: "sawtooth", volume: 0.1, noise: true },
  slash: { notes: [360, 140], duration: 0.14, wave: "sawtooth", volume: 0.1, noise: true },
  bite: { notes: [115, 65, 92], duration: 0.28, wave: "triangle", volume: 0.15 },
  magic: { notes: [260, 520, 390], duration: 0.3, wave: "sine", volume: 0.12 },
  crossbow: { notes: [260, 90], duration: 0.13, wave: "square", volume: 0.1, noise: true },
  brew: { notes: [140, 180, 260], duration: 0.45, wave: "sine", volume: 0.12, noise: true },
  gulp: { notes: [170, 95], duration: 0.18, wave: "triangle", volume: 0.11 },
  coin: { notes: [980, 1480, 1960], duration: 0.2, wave: "sine", volume: 0.1 },
  level: { notes: [392, 523, 784, 1047], duration: 0.52, wave: "sine", volume: 0.14 },
  gasp: { notes: [650, 310], duration: 0.25, wave: "sine", volume: 0.12, noise: true },
  horn: { notes: [73, 55, 82], duration: 0.85, wave: "sawtooth", volume: 0.17 }
};

export default class SoundFX {
  constructor() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.context = AudioContext ? new AudioContext() : null;
    this.muted = false;
    this.master = this.context?.createGain() ?? null;
    if (this.master) {
      this.master.gain.value = 0.7;
      this.master.connect(this.context.destination);
    }

    this.unlockAudio = () => {
      if (this.context?.state === "suspended") this.context.resume();
    };
    document.addEventListener("pointerdown", this.unlockAudio, { once: true });
    document.addEventListener("keydown", this.unlockAudio, { once: true });
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.7, this.context.currentTime, 0.015);
    }
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  play(name) {
    const recipe = recipes[name];
    if (!recipe || !this.context || this.muted || this.context.state !== "running") return;

    const now = this.context.currentTime;
    const noteLength = recipe.duration / recipe.notes.length;
    recipe.notes.forEach((frequency, index) => {
      const start = now + index * noteLength * 0.82;
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();
      oscillator.type = recipe.wave;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (recipe.glide) {
        oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, frequency * 1.8), start + noteLength);
      }
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(recipe.volume, start + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + noteLength);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + noteLength + 0.01);
    });

    if (recipe.noise) this.playNoise(now, recipe.duration, recipe.volume * 0.32);
  }

  playNoise(start, duration, volume) {
    const buffer = this.context.createBuffer(1, Math.ceil(this.context.sampleRate * duration), this.context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length);
    }
    const source = this.context.createBufferSource();
    const envelope = this.context.createGain();
    source.buffer = buffer;
    envelope.gain.setValueAtTime(volume, start);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(envelope);
    envelope.connect(this.master);
    source.start(start);
  }
}
