// Entry point for Isotope Carillon — Complete 10-Level Playable Game

import { CONFIG } from './config.js';
import { Engine } from './engine/Engine.js';
import { AudioManager } from './audio/AudioManager.js';
import { ProgressManager } from './systems/ProgressManager.js';
import { LEVELS } from './levels/LevelData.js';
import { MenuBackgroundScene } from './scenes/MenuBackground.js';
import { GameScene } from './scenes/GameScene.js';
import { MenuController } from './ui/MenuController.js';

const canvas = document.getElementById('game-canvas');
const engine = new Engine({
  canvas,
  width: CONFIG.width,
  height: CONFIG.height,
  backgroundColor: CONFIG.backgroundColor,
  maxDeltaTime: CONFIG.maxDeltaTime,
});

const audio = new AudioManager();
const progress = new ProgressManager(LEVELS.length);
const menuBgScene = new MenuBackgroundScene(CONFIG.width, CONFIG.height);

let activeGameScene = null;

const menu = new MenuController({
  audio,
  levels: LEVELS,
  progress,
  onStartLevel: (levelId) => {
    const levelData = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
    activeGameScene = new GameScene({
      levelData,
      audio,
      onLevelComplete: (result) => {
        progress.completeLevel(result.level, result.score, result.stars);
        menu.showVictory(result);
      },
    });
    engine.setScene(activeGameScene);
  },
  onReturnToMenu: () => {
    activeGameScene = null;
    audio.setLevelTheme(0);
    engine.setScene(menuBgScene);
  },
  onPauseToggle: (forceState) => {
    if (!activeGameScene) return false;
    activeGameScene.paused = typeof forceState === 'boolean' ? forceState : !activeGameScene.paused;
    return activeGameScene.paused;
  },
  onRestart: () => {
    if (activeGameScene) activeGameScene.restart();
  },
});

// Keyboard Escape toggles pause during gameplay
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && activeGameScene && !activeGameScene.completed) {
    activeGameScene.paused = !activeGameScene.paused;
    menu.showScreen(activeGameScene.paused ? 'pause' : 'game');
  }
});

engine.setScene(menuBgScene);
engine.start();
