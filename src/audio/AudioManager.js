// Procedural Web Audio synthesizer for Isotope Carillon (music, bells, gates, SFX)

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicVolume = 0.45;
    this.sfxVolume = 0.6;
    this.muted = false;
    this.musicPlaying = false;
    this._musicTimer = null;
    this._step = 0;
    this.currentTheme = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.sfxGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMusicVolume(value) {
    this.musicVolume = Math.max(0, Math.min(1, value));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }
  }

  setSfxVolume(value) {
    this.sfxVolume = Math.max(0, Math.min(1, value));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  setLevelTheme(levelIndex) {
    this.currentTheme = levelIndex;
  }

  startMusic() {
    if (this.musicPlaying) return;
    if (!this._ensureContext()) return;
    this.musicPlaying = true;

    const themes = [
      [146.83, 220.0, 261.63, 293.66, 329.63, 220.0, 174.61, 261.63], // D Lydian
      [164.81, 246.94, 293.66, 329.63, 392.0, 246.94, 196.0, 293.66], // E minor
      [130.81, 196.0, 246.94, 293.66, 329.63, 261.63, 220.0, 196.0],  // C maj7 cosmic
      [110.0, 164.81, 196.0, 233.08, 220.0, 164.81, 146.83, 196.0],   // A dark toxic
      [196.0, 293.66, 329.63, 392.0, 440.0, 329.63, 261.63, 293.66],  // G clockwork
    ];

    const playStep = () => {
      if (!this.musicPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const seq = themes[this.currentTheme % themes.length];
      const freq = seq[this._step % seq.length];
      this._step++;

      if (this._step % 4 === 1) {
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(freq / 2, now);
        subGain.gain.setValueAtTime(0.001, now);
        subGain.gain.linearRampToValueAtTime(0.16, now + 0.8);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 4.8);
        sub.connect(subGain);
        subGain.connect(this.musicGain);
        sub.start(now);
        sub.stop(now + 5.0);
      }

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 2, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.5);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.6);
    };

    playStep();
    this._musicTimer = setInterval(playStep, 1250);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }

  playTone(freq, type = 'sine', duration = 0.15, volume = 0.08, endFreq = null) {
    if (!this._ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHover() {
    this.playTone(720, 'sine', 0.07, 0.035, 980);
  }

  playClick() {
    this.playTone(520, 'triangle', 0.12, 0.1, 1040);
  }

  playLaunch() {
    if (!this._ensureContext() || this.muted) return;
    [392.0, 523.25, 659.25].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'sine', 0.55, 0.09), i * 60);
    });
  }

  playJump() {
    this.playTone(220, 'sine', 0.14, 0.08, 460);
  }

  playDash() {
    this.playTone(620, 'sawtooth', 0.16, 0.06, 140);
  }

  playLand() {
    this.playTone(110, 'triangle', 0.09, 0.07, 55);
  }

  playBell(freq = 523.25) {
    if (!this._ensureContext() || this.muted) return;
    const now = this.ctx.currentTime;
    // Fundamental + harmonic overtone for rich carillon bell chime
    [1, 2.0, 3.01].forEach((mult, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * mult, now);
      const amp = idx === 0 ? 0.16 : idx === 1 ? 0.06 : 0.03;
      const dur = idx === 0 ? 1.4 : idx === 1 ? 0.9 : 0.5;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    });
  }

  playError() {
    this.playTone(180, 'sawtooth', 0.25, 0.09, 110);
  }

  playGateUnlock() {
    if (!this._ensureContext() || this.muted) return;
    [330, 440, 554.37, 659.25].forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.35, 0.1), i * 70);
    });
  }

  playHurt() {
    this.playTone(140, 'sawtooth', 0.22, 0.11, 60);
  }

  playPortal() {
    this.playTone(300, 'sine', 0.28, 0.09, 880);
  }

  playGravityFlip() {
    this.playTone(420, 'triangle', 0.22, 0.08, 180);
  }

  playVictory() {
    if (!this._ensureContext() || this.muted) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      setTimeout(() => this.playBell(freq), i * 110);
    });
  }
}
