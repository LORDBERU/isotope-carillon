// Progress persistence via localStorage (unlocked levels, best scores, stars)

const STORAGE_KEY = 'isotope_carillon_progress_v1';

export class ProgressManager {
  constructor(totalLevels = 10) {
    this.totalLevels = totalLevels;
    this.data = this._load();
  }

  _defaultData() {
    return {
      unlocked: 1,
      scores: {},
      stars: {},
    };
  }

  _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this._defaultData();
      const parsed = JSON.parse(raw);
      return {
        unlocked: Math.max(1, Math.min(this.totalLevels, Number(parsed.unlocked) || 1)),
        scores: parsed.scores || {},
        stars: parsed.stars || {},
      };
    } catch {
      return this._defaultData();
    }
  }

  _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  isUnlocked(level) {
    return level <= this.data.unlocked;
  }

  getScore(level) {
    return this.data.scores[level] || 0;
  }

  getStars(level) {
    return this.data.stars[level] || 0;
  }

  completeLevel(level, score, stars) {
    if (score > (this.data.scores[level] || 0)) {
      this.data.scores[level] = score;
    }
    if (stars > (this.data.stars[level] || 0)) {
      this.data.stars[level] = stars;
    }
    if (level >= this.data.unlocked && level < this.totalLevels) {
      this.data.unlocked = level + 1;
    }
    this._save();
  }

  reset() {
    this.data = this._defaultData();
    this._save();
  }
}
