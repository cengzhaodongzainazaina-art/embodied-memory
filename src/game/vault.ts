import type { DeckType, MemoryCard, VaultEntry } from './types';

const VAULT_STORAGE_KEY = 'xinyin_embodied_vault_v3';
const DAY_MS = 24 * 60 * 60 * 1000;
const INTERVAL_SCHEDULE_DAYS = [1, 3, 7, 14, 30];

export function loadVault(): Record<string, VaultEntry> {
  try {
    if (typeof window === 'undefined') return {};
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, VaultEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveVault(vault: Record<string, VaultEntry>): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // Ignore quota errors
  }
}

export function getDueVaultCards(
  vault: Record<string, VaultEntry>,
  deck: DeckType,
  now: number = Date.now(),
  limit = 4
): MemoryCard[] {
  return Object.values(vault)
    .filter((entry) => entry.deck === deck && entry.nextReviewAt <= now)
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt)
    .slice(0, limit)
    .map((entry) => entry.card);
}

export function countVaultStats(
  vault: Record<string, VaultEntry>,
  deck?: DeckType,
  now: number = Date.now()
): { totalVaulted: number; dueNow: number } {
  const entries = Object.values(vault).filter((e) => !deck || e.deck === deck);
  const dueNow = entries.filter((e) => e.nextReviewAt <= now).length;
  return { totalVaulted: entries.length, dueNow };
}

export function recordCardMasteredInVault(
  vault: Record<string, VaultEntry>,
  deck: DeckType,
  card: MemoryCard,
  now: number = Date.now()
): Record<string, VaultEntry> {
  const existing = vault[card.id];
  const nextCount = (existing?.masteredTimes ?? 0) + 1;
  const intervalDays =
    INTERVAL_SCHEDULE_DAYS[
      Math.min(nextCount - 1, INTERVAL_SCHEDULE_DAYS.length - 1)
    ];

  return {
    ...vault,
    [card.id]: {
      cardId: card.id,
      deck,
      card,
      intervalDays,
      nextReviewAt: now + intervalDays * DAY_MS,
      masteredTimes: nextCount,
      lapses: existing?.lapses ?? 0,
    },
  };
}
