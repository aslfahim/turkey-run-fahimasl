// Harvest Moon Run — all sound is synthesized with the Web Audio API, so the
// game ships no audio files: a gobble, a jump whoosh, a corn pluck, a thud,
// the farmer's shout, and a short escape fanfare. Nothing starts until the
// first user gesture, and M toggles it off.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
    }
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  }

  function noise(duration, volume, lowpass) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const length = Math.floor(audio.sampleRate * duration);
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      noise(0.18, 0.12, 1800);
      tone(320, 0.16, 'sine', 0.10, 640);
    },
    corn() {
      tone(880, 0.09, 'triangle', 0.14);
      tone(1318, 0.12, 'triangle', 0.10);
    },
    hit() {
      noise(0.25, 0.22, 700);
      tone(140, 0.3, 'sawtooth', 0.14, 60);
    },
    gobble() {
      // Three quick low clucks, the turkey's alarm call.
      for (let index = 0; index < 3; index += 1) {
        setTimeout(() => tone(220 - index * 20, 0.09, 'square', 0.08, 160), index * 110);
      }
    },
    caught() {
      tone(196, 0.5, 'sawtooth', 0.16, 98);
      tone(147, 0.7, 'sawtooth', 0.12, 73);
    },
    escaped() {
      // A short rising fanfare: C E G C, plucked.
      const notes = [523, 659, 784, 1046];
      notes.forEach((frequency, index) => {
        setTimeout(() => tone(frequency, 0.28, 'triangle', 0.14), index * 130);
      });
    },
  };
}
