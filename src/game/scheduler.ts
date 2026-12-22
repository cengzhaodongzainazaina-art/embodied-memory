import { buildDeckCards } from './decks';
import type {
  ActiveTurn,
  BufferClearPrompt,
  CardTrack,
  DeckType,
  GameMode,
  MemoryCard,
  MemoryStage,
  RunSnapshot,
  SpacedSession,
} from './types';

// Landauer & Bjork expanding within-session retrieval lags (intervening steps)
export const STAGE_LAGS: Record<MemoryStage, number> = {
  0: 2, // Freshly encoded -> returns after 2 intervening steps
  1: 5, // Survived short lag -> returns after 5 intervening steps (WM cleared)
  2: 10, // Survived medium lag -> returns after 10 steps (Deep / Reverse retrieval)
  3: 0, // Mastered on completing stage 3!
  4: 0,
};

export const DELAYED_LAG_THRESHOLD = 4;
export const SLOW_LATENCY_MS = 6500;
export const CHALLENGE_MAX_VITALITY = 3;
export const DEFAULT_MASTERY_GOAL = 6;
export const CHALLENGE_MASTERY_GOAL = 8;
export const INITIAL_ENCODE_BATCH = 3;
export const MAX_ACTIVE_IN_FLIGHT = 6;

export function createBufferClearPrompt(rng: () => number = Math.random): BufferClearPrompt {
  const start = 41 + Math.floor(rng() * 54);
  const step = rng() < 0.5 ? 3 : 4;
  const nums = [start, start - step, start - step * 2, start - step * 3];
  return {
    startNumber: start,
    step,
    sequenceText: nums.join(' → '),
    instruction: `默念连续减 ${step}，清空 3 秒短期语音缓存，再进行真实回忆`,
  };
}

export function computeAccuracy(remembered: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((remembered / total) * 100);
}

export function getStageLabel(stage: MemoryStage, isReverseCue?: boolean, isCrossDay?: boolean): string {
  if (isCrossDay) return '跨日长效复习';
  if (stage === 0) return '初识编码';
  if (stage === 1) return '短距巩固';
  if (stage === 2) return '抗干扰检索';
  if (stage === 3) return isReverseCue ? '反向深层巩固' : '深层长效巩固';
  return '已内化';
}

function selectNextTurn(
  session: SpacedSession,
  rng: () => number
): {
  nextTurn: ActiveTurn;
  updatedTracks: Record<string, CardTrack>;
  updatedUnseen: MemoryCard[];
  recentEncodesCount: number;
  bufferClearedForBatch: boolean;
} {
  const { step, tracks, unseenPool, recentEncodesCount, bufferClearedForBatch, bufferClearEnabled } = session;
  const activeTracks = Object.values(tracks).filter((t) => t.stage >= 1 && t.stage <= 3);

  // 1. Check for any card due at or before current step (most overdue first, prioritizing deeper stages)
  const dueTracks = activeTracks
    .filter((t) => t.dueAtStep <= step)
    .sort((a, b) => {
      const overdueDiff = (step - b.dueAtStep) - (step - a.dueAtStep);
      if (overdueDiff !== 0) return overdueDiff;
      return b.stage - a.stage;
    });

  // 2. If we just finished encoding a fresh initial batch (>= 2 new items) and haven't cleared WM buffer yet,
  // insert a brief Brown-Peterson buffer clear before starting the first recall!
  if (
    bufferClearEnabled &&
    recentEncodesCount >= 2 &&
    !bufferClearedForBatch &&
    (dueTracks.length > 0 || activeTracks.length >= INITIAL_ENCODE_BATCH)
  ) {
    return {
      nextTurn: {
        kind: 'buffer_clear',
        bufferPrompt: createBufferClearPrompt(rng),
      },
      updatedTracks: tracks,
      updatedUnseen: unseenPool,
      recentEncodesCount,
      bufferClearedForBatch: true,
    };
  }

  // 3. Before recalling anything at the very start of the run, encode the initial micro-batch of 3 cards
  // so there are genuine intervening items right from the beginning!
  const totalIntroduced = Object.keys(tracks).length;
  if (totalIntroduced < INITIAL_ENCODE_BATCH && unseenPool.length > 0) {
    const [nextCard, ...rest] = unseenPool;
    const newTrack: CardTrack = {
      card: nextCard,
      stage: 0,
      dueAtStep: step,
      lastSeenStep: step,
      lapses: 0,
      lastLatencyMs: null,
    };
    return {
      nextTurn: { kind: 'encode', cardId: nextCard.id },
      updatedTracks: { ...tracks, [nextCard.id]: newTrack },
      updatedUnseen: rest,
      recentEncodesCount: recentEncodesCount + 1,
      bufferClearedForBatch: false,
    };
  }

  // 4. Serve due retrieval card if available
  if (dueTracks.length > 0) {
    const chosen = dueTracks[0];
    const actualLag = Math.max(1, step - chosen.lastSeenStep);
    const supportsReverse = Boolean(chosen.card.reverseCueTitle && chosen.card.reverseAnswerMain);
    const isReverseCue = chosen.stage === 3 && supportsReverse;
    return {
      nextTurn: {
        kind: 'recall',
        cardId: chosen.card.id,
        actualLag,
        isReverseCue,
        isCrossDayReview: Boolean(chosen.fromVault && chosen.lastSeenStep < 0),
      },
      updatedTracks: tracks,
      updatedUnseen: unseenPool,
      recentEncodesCount: 0,
      bufferClearedForBatch,
    };
  }

  // 5. Introduce a fresh card if pool has unseen cards and in-flight count is under cap
  if (unseenPool.length > 0 && activeTracks.length < MAX_ACTIVE_IN_FLIGHT) {
    const [nextCard, ...rest] = unseenPool;
    const newTrack: CardTrack = {
      card: nextCard,
      stage: 0,
      dueAtStep: step,
      lastSeenStep: step,
      lapses: 0,
      lastLatencyMs: null,
    };
    return {
      nextTurn: { kind: 'encode', cardId: nextCard.id },
      updatedTracks: { ...tracks, [nextCard.id]: newTrack },
      updatedUnseen: rest,
      recentEncodesCount: recentEncodesCount + 1,
      bufferClearedForBatch: false,
    };
  }

  // 6. Otherwise pull the soonest-due active card (prioritizing the one with the largest actual lag!)
  if (activeTracks.length > 0) {
    const sorted = [...activeTracks].sort((a, b) => a.dueAtStep - b.dueAtStep);
    const chosen = sorted[0];
    const actualLag = Math.max(1, step - chosen.lastSeenStep);
    const supportsReverse = Boolean(chosen.card.reverseCueTitle && chosen.card.reverseAnswerMain);
    const isReverseCue = chosen.stage === 3 && supportsReverse;
    return {
      nextTurn: {
        kind: 'recall',
        cardId: chosen.card.id,
        actualLag,
        isReverseCue,
        isCrossDayReview: Boolean(chosen.fromVault && chosen.lastSeenStep < 0),
      },
      updatedTracks: tracks,
      updatedUnseen: unseenPool,
      recentEncodesCount: 0,
      bufferClearedForBatch,
    };
  }

  // 7. If all cards in deck were mastered, recycle deck for endless practice
  const refreshed = buildDeckCards(session.deck, rng);
  const [first, ...rest] = refreshed;
  const freshTrack: CardTrack = {
    card: first,
    stage: 0,
    dueAtStep: step,
    lastSeenStep: step,
    lapses: 0,
    lastLatencyMs: null,
  };
  return {
    nextTurn: { kind: 'encode', cardId: first.id },
    updatedTracks: { ...tracks, [first.id]: freshTrack },
    updatedUnseen: rest,
    recentEncodesCount: 1,
    bufferClearedForBatch: false,
  };
}

export function createSpacedSession(
  deck: DeckType,
  mode: GameMode,
  options?: {
    bufferClearEnabled?: boolean;
    dueVaultCards?: MemoryCard[];
    rng?: () => number;
  }
): SpacedSession {
  const rng = options?.rng ?? Math.random;
  const bufferClearEnabled = options?.bufferClearEnabled ?? true;
  const dueVaultCards = options?.dueVaultCards ?? [];

  const fullDeck = buildDeckCards(deck, rng);
  const dueIds = new Set(dueVaultCards.map((c) => c.id));
  const unseenPool = fullDeck.filter((c) => !dueIds.has(c.id));

  // Pre-seed cross-day due vault cards at Stage 2 so they surface right away for real long-term testing!
  const initialTracks: Record<string, CardTrack> = {};
  dueVaultCards.forEach((card, i) => {
    initialTracks[card.id] = {
      card,
      stage: 2,
      dueAtStep: i,
      lastSeenStep: -10,
      lapses: 0,
      lastLatencyMs: null,
      fromVault: true,
    };
  });

  const targetMasteryGoal =
    mode === 'challenge' ? CHALLENGE_MASTERY_GOAL : DEFAULT_MASTERY_GOAL;

  const base: SpacedSession = {
    deck,
    mode,
    bufferClearEnabled,
    step: 0,
    targetMasteryGoal,
    score: 0,
    streak: 0,
    bestStreak: 0,
    vitality: CHALLENGE_MAX_VITALITY,
    maxVitality: CHALLENGE_MAX_VITALITY,
    tracks: initialTracks,
    unseenPool,
    recentEncodesCount: 0,
    bufferClearedForBatch: false,
    currentTurn: { kind: 'encode' },
    weakCardIds: [],
    metrics: {
      totalRecalls: 0,
      rememberedRecalls: 0,
      delayedRecalls: 0,
      delayedRemembered: 0,
      honestCorrections: 0,
      masteredCount: 0,
      maxLagRemembered: 0,
      totalLatencyMs: 0,
      latencySamples: 0,
    },
    runOutcome: 'playing',
  };

  // If cross-day due cards exist, start by testing the first due card immediately; otherwise encode Card 1
  if (dueVaultCards.length > 0) {
    const firstDue = dueVaultCards[0];
    return {
      ...base,
      currentTurn: {
        kind: 'recall',
        cardId: firstDue.id,
        actualLag: 10,
        isReverseCue: false,
        isCrossDayReview: true,
      },
    };
  }

  const sel = selectNextTurn(base, rng);
  return {
    ...base,
    tracks: sel.updatedTracks,
    unseenPool: sel.updatedUnseen,
    recentEncodesCount: sel.recentEncodesCount,
    bufferClearedForBatch: sel.bufferClearedForBatch,
    currentTurn: sel.nextTurn,
  };
}

/** Completes encoding of the current new card and schedules its Stage 1 (Lag 2) retrieval */
export function completeEncodeTurn(
  session: SpacedSession,
  rng: () => number = Math.random
): SpacedSession {
  if (session.currentTurn.kind !== 'encode' || !session.currentTurn.cardId) {
    return session;
  }

  const cardId = session.currentTurn.cardId;
  const track = session.tracks[cardId];
  if (!track) return session;

  const nextStep = session.step + 1;
  const updatedTrack: CardTrack = {
    ...track,
    stage: 1,
    lastSeenStep: session.step,
    dueAtStep: session.step + STAGE_LAGS[0],
  };

  const nextBase: SpacedSession = {
    ...session,
    step: nextStep,
    tracks: {
      ...session.tracks,
      [cardId]: updatedTrack,
    },
  };

  const sel = selectNextTurn(nextBase, rng);
  return {
    ...nextBase,
    tracks: sel.updatedTracks,
    unseenPool: sel.updatedUnseen,
    recentEncodesCount: sel.recentEncodesCount,
    bufferClearedForBatch: sel.bufferClearedForBatch,
    currentTurn: sel.nextTurn,
  };
}

/** Completes the Brown-Peterson working memory buffer clear and enters recall */
export function completeBufferClearTurn(
  session: SpacedSession,
  rng: () => number = Math.random
): SpacedSession {
  if (session.currentTurn.kind !== 'buffer_clear') return session;

  const nextBase: SpacedSession = {
    ...session,
    step: session.step + 1,
    recentEncodesCount: 0,
    bufferClearedForBatch: true,
  };

  const sel = selectNextTurn(nextBase, rng);
  return {
    ...nextBase,
    tracks: sel.updatedTracks,
    unseenPool: sel.updatedUnseen,
    recentEncodesCount: sel.recentEncodesCount,
    bufferClearedForBatch: sel.bufferClearedForBatch,
    currentTurn: sel.nextTurn,
  };
}

export interface RecallJudgmentResult {
  session: SpacedSession;
  pointsAwarded: number;
  justMasteredCard: MemoryCard | null;
}

/**
 * Applies the player's honest judgment ("我记得" vs "不记得" / "其实记错了")
 * with expanding lag progression, latency-sensitive consolidation, and defeat/mastery checks.
 */
export function applyRecallJudgment(
  session: SpacedSession,
  remembered: boolean,
  options?: {
    latencyMs?: number;
    wasHonestCorrection?: boolean;
    rng?: () => number;
  }
): RecallJudgmentResult {
  if (
    session.currentTurn.kind !== 'recall' ||
    !session.currentTurn.cardId ||
    session.runOutcome !== 'playing'
  ) {
    return { session, pointsAwarded: 0, justMasteredCard: null };
  }

  const rng = options?.rng ?? Math.random;
  const latencyMs = Math.max(200, Math.min(30000, options?.latencyMs ?? 2500));
  const wasHonestCorrection = Boolean(options?.wasHonestCorrection);

  const cardId = session.currentTurn.cardId;
  const track = session.tracks[cardId];
  if (!track) {
    return { session, pointsAwarded: 0, justMasteredCard: null };
  }

  const actualLag = session.currentTurn.actualLag ?? Math.max(1, session.step - track.lastSeenStep);
  const isDelayed = actualLag >= DELAYED_LAG_THRESHOLD || Boolean(session.currentTurn.isCrossDayReview);

  const nextMetrics = {
    ...session.metrics,
    totalRecalls: session.metrics.totalRecalls + 1,
    rememberedRecalls: session.metrics.rememberedRecalls + (remembered ? 1 : 0),
    delayedRecalls: session.metrics.delayedRecalls + (isDelayed ? 1 : 0),
    delayedRemembered: session.metrics.delayedRemembered + (isDelayed && remembered ? 1 : 0),
    honestCorrections: session.metrics.honestCorrections + (wasHonestCorrection ? 1 : 0),
    totalLatencyMs: session.metrics.totalLatencyMs + latencyMs,
    latencySamples: session.metrics.latencySamples + 1,
  };

  let nextStreak = remembered ? session.streak + 1 : 0;
  const nextBestStreak = Math.max(session.bestStreak, nextStreak);

  let pointsAwarded = 0;
  let justMasteredCard: MemoryCard | null = null;
  let nextStage: MemoryStage = track.stage;
  let nextDueAtStep = session.step + 2;
  let nextLapses = track.lapses;
  let nextVitality = session.vitality;
  const nextWeakCardIds = [...session.weakCardIds];

  if (remembered) {
    const isSlow = latencyMs > SLOW_LATENCY_MS;
    nextMetrics.maxLagRemembered = Math.max(nextMetrics.maxLagRemembered, actualLag);

    if (track.stage === 1) {
      nextStage = 2;
      // Desirable difficulty adaptation: slow fragile recall returns sooner (lag 3 vs 5)
      nextDueAtStep = session.step + (isSlow ? 3 : STAGE_LAGS[1]);
    } else if (track.stage === 2) {
      nextStage = 3;
      nextDueAtStep = session.step + (isSlow ? 6 : STAGE_LAGS[2]);
    } else if (track.stage === 3) {
      if (isSlow && track.lapses > 0) {
        // One more deep verification if previously lapsed AND still slow
        nextStage = 3;
        nextDueAtStep = session.step + 6;
      } else {
        nextStage = 4;
        nextMetrics.masteredCount += 1;
        justMasteredCard = track.card;
        // Mastering a card in Challenge mode recovers 1 vitality if damaged!
        if (session.mode === 'challenge' && nextVitality < session.maxVitality) {
          nextVitality += 1;
        }
      }
    }

    // Scoring rewards real delayed retrieval & mastery much more than short-term echo
    const lagBonus = isDelayed ? 60 : 20;
    const masteryBonus = justMasteredCard ? 150 : 0;
    const streakBonus = Math.min(nextStreak - 1, 5) * 20;
    pointsAwarded = 80 + lagBonus + masteryBonus + streakBonus;
  } else {
    // Forgotten or honest self-correction: reset to Stage 1 with short Lag 2 re-consolidation!
    nextStage = 1;
    nextLapses = track.lapses + 1;
    nextDueAtStep = session.step + STAGE_LAGS[0];
    if (!nextWeakCardIds.includes(cardId)) {
      nextWeakCardIds.push(cardId);
    }
    if (session.mode === 'challenge') {
      nextVitality = Math.max(0, session.vitality - 1);
    }
  }

  const updatedTrack: CardTrack = {
    ...track,
    stage: nextStage,
    lastSeenStep: session.step,
    dueAtStep: nextDueAtStep,
    lapses: nextLapses,
    lastLatencyMs: latencyMs,
  };

  const nextScore = session.score + pointsAwarded;
  const nextStep = session.step + 1;
  const updatedTracks = { ...session.tracks, [cardId]: updatedTrack };

  // Check defeat in challenge mode
  if (session.mode === 'challenge' && nextVitality <= 0) {
    return {
      session: {
        ...session,
        step: nextStep,
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        vitality: 0,
        tracks: updatedTracks,
        weakCardIds: nextWeakCardIds,
        metrics: nextMetrics,
        runOutcome: 'defeat',
      },
      pointsAwarded,
      justMasteredCard,
    };
  }

  // Check victory in challenge mode when mastery goal reached
  if (
    session.mode === 'challenge' &&
    nextMetrics.masteredCount >= session.targetMasteryGoal
  ) {
    return {
      session: {
        ...session,
        step: nextStep,
        score: nextScore,
        streak: nextStreak,
        bestStreak: nextBestStreak,
        vitality: nextVitality,
        tracks: updatedTracks,
        weakCardIds: nextWeakCardIds,
        metrics: nextMetrics,
        runOutcome: 'victory',
      },
      pointsAwarded,
      justMasteredCard,
    };
  }

  const nextBase: SpacedSession = {
    ...session,
    step: nextStep,
    score: nextScore,
    streak: nextStreak,
    bestStreak: nextBestStreak,
    vitality: nextVitality,
    tracks: updatedTracks,
    weakCardIds: nextWeakCardIds,
    metrics: nextMetrics,
  };

  const sel = selectNextTurn(nextBase, rng);
  return {
    session: {
      ...nextBase,
      tracks: sel.updatedTracks,
      unseenPool: sel.updatedUnseen,
      recentEncodesCount: sel.recentEncodesCount,
      bufferClearedForBatch: sel.bufferClearedForBatch,
      currentTurn: sel.nextTurn,
    },
    pointsAwarded,
    justMasteredCard,
  };
}

export function buildRunSnapshot(
  session: SpacedSession,
  previousBestScore: number,
  outcomeOverride?: 'victory' | 'defeat' | 'ended'
): RunSnapshot {
  const outcome =
    outcomeOverride ??
    (session.runOutcome === 'victory'
      ? 'victory'
      : session.runOutcome === 'defeat'
        ? 'defeat'
        : 'ended');

  const isNewBest = session.score > previousBestScore;
  const bestScore = Math.max(previousBestScore, session.score);
  const { metrics } = session;

  const avgLatencySec =
    metrics.latencySamples > 0
      ? Number((metrics.totalLatencyMs / metrics.latencySamples / 1000).toFixed(1))
      : null;

  const weakCards = session.weakCardIds
    .map((id) => session.tracks[id]?.card)
    .filter((c): c is MemoryCard => Boolean(c));

  return {
    outcome,
    deck: session.deck,
    mode: session.mode,
    score: session.score,
    bestScore,
    isNewBest,
    masteredCount: metrics.masteredCount,
    targetMasteryGoal: session.targetMasteryGoal,
    totalRecalls: metrics.totalRecalls,
    overallAccuracy: computeAccuracy(metrics.rememberedRecalls, metrics.totalRecalls),
    delayedRecalls: metrics.delayedRecalls,
    delayedAccuracy:
      metrics.delayedRecalls > 0
        ? computeAccuracy(metrics.delayedRemembered, metrics.delayedRecalls)
        : null,
    maxLagRemembered: metrics.maxLagRemembered,
    avgLatencySec,
    honestCorrections: metrics.honestCorrections,
    bestStreak: session.bestStreak,
    weakCards,
  };
}
