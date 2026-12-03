// sound.js — tiny WebAudio feedback: a chime when a row plants, a low buzz on a
// refusal, a ding when seed is banked. No audio files; everything is synthesized
// and every call is guarded so a browser without audio simply stays silent.
let ctx = null;

function audio() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ac.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur);
  } catch {
    // Audio is decoration; never let it break a plant.
  }
}

export function plantSound() {
  tone(523.25, 0, 0.16);
  tone(783.99, 0.09, 0.22);
}

export function refuseSound() {
  tone(140, 0, 0.22, 'sawtooth', 0.07);
}

export function earnSound() {
  tone(1046.5, 0, 0.14);
}

export function harvestSound() {
  tone(392, 0, 0.16);
  tone(523.25, 0.1, 0.16);
  tone(659.25, 0.2, 0.24);
}

export function endSound(win) {
  if (win) {
    tone(523.25, 0, 0.18);
    tone(659.25, 0.13, 0.18);
    tone(783.99, 0.26, 0.3);
  } else {
    tone(220, 0, 0.3, 'triangle');
    tone(164.81, 0.22, 0.4, 'triangle');
  }
}
