// LocalStorage Keys and Persistence Management for PyDuolearn

const STORAGE_KEYS = {
  USER_STATS: 'pyduolearn_user_stats',
  COMPLETED_LESSONS: 'pyduolearn_completed_lessons',
  CUSTOM_CURRICULUM: 'pyduolearn_custom_curriculum'
};

const DEFAULT_STATS = {
  xp: 0,
  streak: 0,
  lastCompletedDate: null, // ISO string or YYYY-MM-DD
  history: [], // { date, exerciseId, title, wpm, accuracy, xpGained }
  blindMode: false
};

export class StorageManager {
  static getStats() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER_STATS);
      if (!data) return { ...DEFAULT_STATS };
      const parsed = JSON.parse(data);
      return { ...DEFAULT_STATS, ...parsed };
    } catch (e) {
      console.error('Error reading stats from localStorage:', e);
      return { ...DEFAULT_STATS };
    }
  }

  static saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_STATS, JSON.stringify(stats));
    } catch (e) {
      console.error('Error writing stats to localStorage:', e);
    }
  }

  static getCompletedLessons() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.COMPLETED_LESSONS);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      return {};
    }
  }

  static markCompleted(exerciseId, result) {
    const completed = this.getCompletedLessons();
    completed[exerciseId] = {
      completedAt: new Date().toISOString(),
      bestWpm: Math.max(result.wpm || 0, completed[exerciseId]?.bestWpm || 0),
      bestAccuracy: Math.max(result.accuracy || 0, completed[exerciseId]?.bestAccuracy || 0)
    };
    localStorage.setItem(STORAGE_KEYS.COMPLETED_LESSONS, JSON.stringify(completed));

    // Update Streak & XP
    const stats = this.getStats();
    stats.xp = (stats.xp || 0) + (result.xp || 20);

    const todayStr = new Date().toISOString().split('T')[0];
    if (stats.lastCompletedDate) {
      const lastDate = new Date(stats.lastCompletedDate);
      const todayDate = new Date(todayStr);
      const diffDays = Math.round((todayDate - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        stats.streak = (stats.streak || 0) + 1;
        stats.lastCompletedDate = todayStr;
      } else if (diffDays > 1) {
        stats.streak = 1;
        stats.lastCompletedDate = todayStr;
      }
      // If diffDays === 0, practiced already today; keep streak as is
    } else {
      stats.streak = 1;
      stats.lastCompletedDate = todayStr;
    }

    stats.history = stats.history || [];
    stats.history.unshift({
      date: new Date().toISOString(),
      exerciseId,
      title: result.title || exerciseId,
      wpm: result.wpm,
      accuracy: result.accuracy,
      xpGained: result.xp || 20
    });
    // Keep max 50 recent records
    if (stats.history.length > 50) {
      stats.history = stats.history.slice(0, 50);
    }

    this.saveStats(stats);
    return stats;
  }

  static getLevel(xp) {
    // Level formula: Level 1 = 0-99, Level 2 = 100-249, Level 3 = 250+
    const level = Math.floor(Math.sqrt(xp / 25)) + 1;
    const currentLevelBaseXP = Math.pow(level - 1, 2) * 25;
    const nextLevelXP = Math.pow(level, 2) * 25;
    const progress = Math.min(100, Math.round(((xp - currentLevelBaseXP) / (nextLevelXP - currentLevelBaseXP || 1)) * 100));

    return { level, currentLevelBaseXP, nextLevelXP, progress };
  }

  static resetProgress() {
    localStorage.removeItem(STORAGE_KEYS.USER_STATS);
    localStorage.removeItem(STORAGE_KEYS.COMPLETED_LESSONS);
  }

  static getCustomCurriculum() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CUSTOM_CURRICULUM);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }

  static saveCustomCurriculum(curriculum) {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_CURRICULUM, JSON.stringify(curriculum));
    } catch (e) {
      console.error('Error saving custom curriculum:', e);
    }
  }
}
