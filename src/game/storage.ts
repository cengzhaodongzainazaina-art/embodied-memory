import type { PlayerStats } from './types';

const STORAGE_KEY = 'xinyin_embodied_stats_v3';

export const DEFAULT_STATS: PlayerStats = {
  bestScore: 0,
  totalMastered: 0,
  bestMaxLag: 0,
  bestStreak: 0,
  preferredDeck: 'pipeline',
  preferredMode: 'spaced',
  bufferClearEnabled: true,
  muted: false,
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      totalMastered:
        typeof parsed.totalMastered === 'number' ? parsed.totalMastered : 0,
      bestMaxLag:
        typeof parsed.bestMaxLag === 'number' ? parsed.bestMaxLag : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      preferredDeck:
        parsed.preferredDeck === 'pipeline' ||
        parsed.preferredDeck === 'spatial' ||
        parsed.preferredDeck === 'training' ||
        parsed.preferredDeck === 'metrics' ||
        parsed.preferredDeck === 'infra' ||
        parsed.preferredDeck === 'ros_hw' ||
        parsed.preferredDeck === 'autolabel' ||
        parsed.preferredDeck === 'interview'
          ? parsed.preferredDeck
          : 'pipeline',
      preferredMode:
        parsed.preferredMode === 'spaced' || parsed.preferredMode === 'challenge'
          ? parsed.preferredMode
          : 'spaced',
      bufferClearEnabled:
        typeof parsed.bufferClearEnabled === 'boolean'
          ? parsed.bufferClearEnabled
          : true,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}
