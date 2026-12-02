// audio.js — all sound is synthesized with WebAudio: no audio files.
// Engine hum follows speed, drift is filtered noise, the crowd cheers
// at the finish. Created on the first user gesture; M toggles mute.

export function makeAudio() {
  const a = {
    ctx: null, muted: false, engineOsc: null, engineGain: null,
    noiseBuf: null, driftGain: null, started: false,
  };

  a.ensure = function () {
    if (a.ctx) { if (a.ctx.state === 'suspended') a.ctx.resume(); return; }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      a.ctx = new Ctx();
      // Engine: two detuned sawtooths through a low-pass filter.
      a.engineOsc = a.ctx.createOscillator();
      a.engineOsc.type = 'sawtooth';
      a.engineOsc.frequency.value = 60;
      const osc2 = a.ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.value = 90;
      const filt = a.ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 900;
      a.engineGain = a.ctx.createGain();
      a.engineGain.gain.value = 0.0;
      a.engineOsc.connect(filt); osc2.connect(filt);
      filt.connect(a.engineGain); a.engineGain.connect(a.ctx.destination);
      a.engineOsc.start(); osc2.start();
      a.osc2 = osc2; a.filt = filt;
      // Drift noise: looped white noise through a band-pass.
      const len = a.ctx.sampleRate * 1;
      a.noiseBuf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
      const data = a.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = a.ctx.createBufferSource();
      src.buffer = a.noiseBuf; src.loop = true;
      const bp = a.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.8;
      a.driftGain = a.ctx.createGain(); a.driftGain.gain.value = 0;
      src.connect(bp); bp.connect(a.driftGain); a.driftGain.connect(a.ctx.destination);
      src.start();
      a.started = true;
    } catch (e) { /* audio unavailable — the game plays silent */ }
  };

  a.engine = function (speed, topSpeed, drifting, boosting) {
    if (!a.ctx || a.muted) { if (a.engineGain) a.engineGain.gain.value = 0; return; }
    const f = speed / topSpeed;
    const freq = 55 + f * 190 + (boosting ? 40 : 0);
    a.engineOsc.frequency.setTargetAtTime(freq, a.ctx.currentTime, 0.05);
    a.osc2.frequency.setTargetAtTime(freq * 1.5, a.ctx.currentTime, 0.05);
    a.engineGain.gain.setTargetAtTime(0.05 + f * 0.05, a.ctx.currentTime, 0.1);
    a.filt.frequency.setTargetAtTime(500 + f * 1600, a.ctx.currentTime, 0.1);
    a.driftGain.gain.setTargetAtTime(drifting ? 0.12 : 0, a.ctx.currentTime, 0.05);
  };

  a.beep = function (freq, dur) {
    if (!a.ctx || a.muted) return;
    const o = a.ctx.createOscillator(), g = a.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.22, a.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.ctx.currentTime + dur);
    o.connect(g); g.connect(a.ctx.destination);
    o.start(); o.stop(a.ctx.currentTime + dur);
  };

  a.cheer = function () {
    if (!a.ctx || a.muted) return;
    // Crowd swell: several detuned noise bursts rising together.
    for (let i = 0; i < 5; i++) {
      const src = a.ctx.createBufferSource();
      src.buffer = a.noiseBuf;
      const bp = a.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 900 + i * 220; bp.Q.value = 1.2;
      const g = a.ctx.createGain();
      const t = a.ctx.currentTime + i * 0.08;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      src.connect(bp); bp.connect(g); g.connect(a.ctx.destination);
      src.start(t); src.stop(t + 1.2);
    }
  };

  a.toggleMute = function () {
    a.muted = !a.muted;
    if (a.engineGain) a.engineGain.gain.value = 0;
    if (a.driftGain) a.driftGain.gain.value = 0;
    return a.muted;
  };
  return a;
}
