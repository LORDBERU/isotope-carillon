// Manages Main Menu, Level Select, Settings, Credits, transitions & audio feedback

export class MenuController {
  /**
   * @param {Object} options
   * @param {import('../audio/AudioManager.js').AudioManager} options.audio
   * @param {(level: number) => void} options.onStartLevel
   * @param {() => void} options.onReturnToMenu
   */
  constructor({ audio, onStartLevel, onReturnToMenu }) {
    this.audio = audio;
    this.onStartLevel = onStartLevel;
    this.onReturnToMenu = onReturnToMenu;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
    };

    this.hudBar = document.getElementById('hud-bar');
    this.hudLevelLabel = document.getElementById('hud-level-label');
    this.audioLabel = document.getElementById('audio-label');
    this.audioIcon = document.getElementById('audio-icon');

    this._bindEvents();
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('active', key === name);
    });
    if (name === 'game') {
      this.hudBar?.classList.remove('hidden');
    } else {
      this.hudBar?.classList.add('hidden');
    }
  }

  _wireButton(id, handler) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('mouseenter', () => this.audio.playHover());
    btn.addEventListener('click', () => {
      this.audio.startMusic();
      handler();
    });
  }

  _updateAudioToggleUI() {
    if (this.audioLabel) {
      this.audioLabel.textContent = this.audio.muted ? 'AUDIO OFF' : 'AUDIO ON';
    }
    if (this.audioIcon) {
      this.audioIcon.textContent = this.audio.muted ? '×' : '♪';
    }
  }

  _bindEvents() {
    // Primary menu navigation
    this._wireButton('btn-play', () => {
      this.audio.playLaunch();
      this.startLevel(1, 'ALPHA CORE');
    });
    this._wireButton('btn-levels', () => {
      this.audio.playClick();
      this.showScreen('levels');
    });
    this._wireButton('btn-settings', () => {
      this.audio.playClick();
      this.showScreen('settings');
    });
    this._wireButton('btn-credits', () => {
      this.audio.playClick();
      this.showScreen('credits');
    });

    // Back buttons
    this._wireButton('btn-levels-back', () => {
      this.audio.playClick();
      this.showScreen('menu');
    });
    this._wireButton('btn-settings-back', () => {
      this.audio.playClick();
      this.showScreen('menu');
    });
    this._wireButton('btn-credits-back', () => {
      this.audio.playClick();
      this.showScreen('menu');
    });

    // Return to menu from game HUD
    this._wireButton('btn-menu-return', () => {
      this.audio.playClick();
      this.showScreen('menu');
      this.onReturnToMenu();
    });

    // Quick audio toggle
    const audioBtn = document.getElementById('btn-audio-toggle');
    if (audioBtn) {
      audioBtn.addEventListener('click', () => {
        this.audio.startMusic();
        const muted = this.audio.toggleMute();
        const muteCheckbox = document.getElementById('toggle-mute');
        const valMute = document.getElementById('val-mute');
        if (muteCheckbox) muteCheckbox.checked = muted;
        if (valMute) valMute.textContent = muted ? 'ON' : 'OFF';
        this._updateAudioToggleUI();
      });
    }

    // Level select cards
    document.querySelectorAll('.level-card:not(:disabled)').forEach((card) => {
      card.addEventListener('mouseenter', () => this.audio.playHover());
      card.addEventListener('click', () => {
        this.audio.startMusic();
        this.audio.playLaunch();
        const level = Number(card.dataset.level || 1);
        const name = card.querySelector('.lvl-name')?.textContent || `SECTOR ${level}`;
        this.startLevel(level, name);
      });
    });

    // Settings controls
    const musicSlider = document.getElementById('slider-music');
    const valMusic = document.getElementById('val-music');
    if (musicSlider) {
      musicSlider.addEventListener('input', () => {
        const pct = Number(musicSlider.value);
        if (valMusic) valMusic.textContent = `${pct}%`;
        this.audio.setMusicVolume(pct / 100);
      });
    }

    const sfxSlider = document.getElementById('slider-sfx');
    const valSfx = document.getElementById('val-sfx');
    if (sfxSlider) {
      sfxSlider.addEventListener('input', () => {
        const pct = Number(sfxSlider.value);
        if (valSfx) valSfx.textContent = `${pct}%`;
        this.audio.setSfxVolume(pct / 100);
      });
    }

    const muteCheckbox = document.getElementById('toggle-mute');
    const valMute = document.getElementById('val-mute');
    if (muteCheckbox) {
      muteCheckbox.addEventListener('change', () => {
        this.audio.setMuted(muteCheckbox.checked);
        if (valMute) valMute.textContent = muteCheckbox.checked ? 'ON' : 'OFF';
        this._updateAudioToggleUI();
      });
    }
  }

  startLevel(level, name) {
    if (this.hudLevelLabel) {
      this.hudLevelLabel.textContent = `LEVEL ${String(level).padStart(2, '0')} · ${name}`;
    }
    this.showScreen('game');
    this.onStartLevel(level);
  }
}
