export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type DeckType =
  | 'pipeline'
  | 'spatial'
  | 'training'
  | 'metrics'
  | 'infra'
  | 'ros_hw'
  | 'autolabel'
  | 'interview';

export type GameMode = 'spaced' | 'challenge';

export type CardKind = DeckType;

export type SymbolId =
  | 'moon'
  | 'compass'
  | 'crane'
  | 'pine'
  | 'hourglass'
  | 'lotus'
  | 'sun'
  | 'wave'
  | 'lantern'
  | 'mountain'
  | 'key'
  | 'feather'
  | 'shell'
  | 'star'
  | 'bamboo'
  | 'bell';

export type InkTone = 'indigo' | 'vermilion' | 'pine' | 'ochre' | 'plum' | 'slate';

export interface MemoryCard {
  id: string;
  kind: CardKind;
  categoryLabel: string;
  /** Short sub-domain tag shown quietly in metadata line */
  topicTag: string;
  /** Primary cue (Forward recall — concept name or real troubleshooting scenario) */
  cueTitle: string;
  cueHint: string;
  /** Core engineering answer to recall in head */
  answerMain: string;
  /** Deeper engineering mechanism / mnemonic takeaway */
  answerDetail: string;
  /** Optional reverse cue for Stage 3 bidirectional retrieval */
  reverseCueTitle?: string;
  reverseCueHint?: string;
  reverseAnswerMain?: string;
  /** Pipeline order index when studying sequential data pipeline */
  orderIndex?: number;
  symbolId?: SymbolId;
  inkTone?: InkTone;
}

/**
 * Memory consolidation stages grounded in Landauer & Bjork expanding retrieval:
 * 0 = New / Needs encoding
 * 1 = Short lag (Lag 2 intervening cards)
 * 2 = Interference lag (Lag 5 intervening cards — working memory cleared)
 * 3 = Deep consolidation (Lag 10 + Bidirectional reverse cue when supported)
 * 4 = Mastered in session -> promoted to Cross-Day Vault
 */
export type MemoryStage = 0 | 1 | 2 | 3 | 4;

export interface CardTrack {
  card: MemoryCard;
  stage: MemoryStage;
  dueAtStep: number;
  lastSeenStep: number;
  lapses: number;
  lastLatencyMs: number | null;
  fromVault?: boolean;
}

export type ActiveStepKind = 'encode' | 'buffer_clear' | 'recall';

export interface BufferClearPrompt {
  startNumber: number;
  step: number;
  sequenceText: string;
  instruction: string;
}

export interface ActiveTurn {
  kind: ActiveStepKind;
  cardId?: string;
  /** Number of intervening steps since this card was last seen */
  actualLag?: number;
  /** True when Stage 3 flips cue <-> answer for bidirectional retrieval */
  isReverseCue?: boolean;
  /** True when card comes from previous-day spaced vault */
  isCrossDayReview?: boolean;
  /** Buffer clear data when kind === 'buffer_clear' */
  bufferPrompt?: BufferClearPrompt;
}

export interface SessionMetrics {
  totalRecalls: number;
  rememberedRecalls: number;
  /** Recalls at Lag >= 4 (true hippocampal/delayed retrieval, not short-term echo) */
  delayedRecalls: number;
  delayedRemembered: number;
  /** How many times user caught an Illusion of Competence ("其实记错了") */
  honestCorrections: number;
  masteredCount: number;
  maxLagRemembered: number;
  totalLatencyMs: number;
  latencySamples: number;
}

export interface SpacedSession {
  deck: DeckType;
  mode: GameMode;
  bufferClearEnabled: boolean;
  step: number;
  targetMasteryGoal: number;
  score: number;
  streak: number;
  bestStreak: number;
  vitality: number;
  maxVitality: number;
  tracks: Record<string, CardTrack>;
  unseenPool: MemoryCard[];
  recentEncodesCount: number;
  bufferClearedForBatch: boolean;
  currentTurn: ActiveTurn;
  weakCardIds: string[];
  metrics: SessionMetrics;
  runOutcome: 'playing' | 'victory' | 'defeat';
}

export interface VaultEntry {
  cardId: string;
  deck: DeckType;
  card: MemoryCard;
  intervalDays: number;
  nextReviewAt: number;
  masteredTimes: number;
  lapses: number;
}

export interface RunSnapshot {
  outcome: 'victory' | 'defeat' | 'ended';
  deck: DeckType;
  mode: GameMode;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  masteredCount: number;
  targetMasteryGoal: number;
  totalRecalls: number;
  overallAccuracy: number;
  delayedRecalls: number;
  delayedAccuracy: number | null;
  maxLagRemembered: number;
  avgLatencySec: number | null;
  honestCorrections: number;
  bestStreak: number;
  weakCards: MemoryCard[];
}

export interface PlayerStats {
  bestScore: number;
  totalMastered: number;
  bestMaxLag: number;
  bestStreak: number;
  preferredDeck: DeckType;
  preferredMode: GameMode;
  bufferClearEnabled: boolean;
  muted: boolean;
}
