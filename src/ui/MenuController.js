// Manages Main Menu, 10-Level Select, Settings, Credits, Pause, Victory & localStorage progress

export class MenuController {
  constructor({ audio, levels, progress, onStartLevel, onReturnToMenu, onPauseToggle, onRestart }) {
    this.audio = audio;
    this.levels = levels;
    this.progress = progress;
    this.onStartLevel = onStartLevel;
    this.onReturnToMenu = onReturnToMenu;
    this.onPauseToggle = onPauseToggle;
    this.onRestart = onRestart;

    this.currentLevelId = 1;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
      pause: document.getElementById('screen-pause'),
      victory: document.getElementById('screen-victory'),
    };

    this.hudBar = document.getElementById('hud-bar');
    this.hudLevelLabel = document.getElementById('hud-level-label');
    this.audioLabel = document.getElementById('audio-label');
    this.audioIcon = document.getElementById('audio-icon');
    this.levelGrid = document.getElementById('level-grid');

    this.renderLevelGrid();
    this._bindEvents();
  }

  renderLevelGrid() {
    if (!this.levelGrid) return;
    this.levelGrid.innerHTML = '';

    for (const lvl of this.levels) {
      const unlocked = this.progress.isUnlocked(lvl.id);
      const stars = this.progress.getStars(lvl.id);
      const score = this.progress.getScore(lvl.id);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-card${unlocked ? '' : ' locked'}`;
      btn.dataset.level = String(lvl.id);
      if (!unlocked) btn.disabled = true;

      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
      btn.innerHTML = `
        <span class="lvl-num" style="color:${lvl.accent}">${String(lvl.id).padStart(2, '0')}</span>
        <span class="lvl-name">${lvl.name}</span>
        <span class="lvl-meta">${unlocked ? (starStr || 'UNLOCKED') : 'LOCKED'}</span>
        ${score > 0 ? `<span class="lvl-meta" style="color:${lvl.accent}">BEST: ${score}</span>` : ''}
      `;

      if (unlocked) {
        btn.addEventListener('mouseenter', () => this.audio.playHover());
        btn.addEventListener('click', () => {
          this.audio.startMusic();
          this.audio.playLaunch();
          this.startLevel(lvl.id);
        });
      }
      this.levelGrid.appendChild(btn);
    }
  }

  showScreen(name) {
    Object.entries(this.screens).forEach(([key, el]) => {
      if (!el) return;
      el.classList.toggle('active', key === name);
    });
    if (name === 'game' || name === 'pause' || name === 'victory') {
      this.hudBar?.classList.remove('hidden');
    } else {
      this.hudBar?.classList.add('hidden');
    }
  }

  showVictory({ level, score, stars }) {
    this.renderLevelGrid();
    const title = document.getElementById('victory-title');
    const starsEl = document.getElementById('victory-stars');
    const scoreEl = document.getElementById('victory-score');
    const nextBtn = document.getElementById('btn-next-level');

    if (title) {
      title.textContent = level >= this.levels.length ? 'REACTOR HARMONIZED!' : `LEVEL ${String(level).padStart(2, '0')} CLEARED`;
    }
    if (starsEl) starsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    if (scoreEl) scoreEl.textContent = `SCORE: ${score}`;
    if (nextBtn) {
      nextBtn.style.display = level < this.levels.length ? 'inline-block' : 'none';
    }
    this.showScreen('victory');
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
    if (this.audioLabel) this.audioLabel.textContent = this.audio.muted ? 'AUDIO OFF' : 'AUDIO ON';
    if (this.audioIcon) this.audioIcon.textContent = this.audio.muted ? '×' : '♪';
  }

  _bindEvents() {
    this._wireButton('btn-play', () => {
      this.audio.playLaunch();
      this.startLevel(this.currentLevelId);
    });
    this._wireButton('btn-levels', () => {
      this.audio.playClick();
      this.renderLevelGrid();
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
    this._wireButton('btn-reset-progress', () => {
      this.progress.reset();
      this.renderLevelGrid();
      this.audio.playClick();
    });

    // HUD buttons
    this._wireButton('btn-menu-return', () => {
      this.audio.playClick();
      this.showScreen('menu');
      this.onReturnToMenu();
    });
    this._wireButton('btn-hud-restart', () => {
      this.audio.playClick();
      this.showScreen('game');
      this.onRestart();
    });
    this._wireButton('btn-hud-pause', () => {
      this.audio.playClick();
      const paused = this.onPauseToggle();
      this.showScreen(paused ? 'pause' : 'game');
    });

    // Pause menu buttons
    this._wireButton('btn-resume', () => {
      this.audio.playClick();
      this.onPauseToggle(false);
      this.showScreen('game');
    });
    this._wireButton('btn-restart', () => {
      this.audio.playClick();
      this.onPauseToggle(false);
      this.showScreen('game');
      this.onRestart();
    });
    this._wireButton('btn-pause-menu', () => {
      this.audio.playClick();
      this.onPauseToggle(false);
      this.showScreen('menu');
      this.onReturnToMenu();
    });

    // Victory menu buttons
    this._wireButton('btn-next-level', () => {
      this.audio.playLaunch();
      if (this.currentLevelId < this.levels.length) {
        this.startLevel(this.currentLevelId + 1);
      }
    });
    this._wireButton('btn-victory-retry', () => {
      this.audio.playClick();
      this.startLevel(this.currentLevelId);
    });
    this._wireButton('btn-victory-menu', () => {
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

  startLevel(levelId) {
    this.currentLevelId = levelId;
    const lvl = this.levels.find((l) => l.id === levelId) || this.levels[0];
    if (this.hudLevelLabel) {
      this.hudLevelLabel.textContent = `LEVEL ${String(lvl.id).padStart(2, '0')} · ${lvl.name}`;
    }
    this.showScreen('game');
    this.onStartLevel(lvl.id);
  }
}
