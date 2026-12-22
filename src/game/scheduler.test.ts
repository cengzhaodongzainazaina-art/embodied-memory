import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHALLENGE_MAX_VITALITY,
  applyRecallJudgment,
  buildRunSnapshot,
  completeBufferClearTurn,
  completeEncodeTurn,
  createSpacedSession,
} from './scheduler';
import { getDueVaultCards, recordCardMasteredInVault } from './vault';
import {
  ALL_DECK_IDS,
  PIPELINE_CARDS,
  TOTAL_CARD_COUNT,
  buildDeckCards,
} from './decks';

function makeDeterministicRng(seed = 42): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

test('pipeline deck preserves end-to-end order and triggers Brown-Peterson buffer clear before recall', () => {
  const rng = makeDeterministicRng(1);
  let s = createSpacedSession('pipeline', 'spaced', { bufferClearEnabled: true, rng });

  assert.equal(s.currentTurn.kind, 'encode');
  const firstId = s.currentTurn.cardId!;
  assert.equal(s.tracks[firstId].card.orderIndex, 1, 'Pipeline deck should start at step 01 (MCAP)');

  s = completeEncodeTurn(s, rng);
  assert.equal(s.currentTurn.kind, 'encode');
  s = completeEncodeTurn(s, rng);
  assert.equal(s.currentTurn.kind, 'buffer_clear');
  assert.ok(s.currentTurn.bufferPrompt?.sequenceText.includes('→'));

  s = completeBufferClearTurn(s, rng);
  assert.ok(s.currentTurn.kind === 'encode' || s.currentTurn.kind === 'recall');
});

test('expanding retrieval advances Embodied concepts through Stage 1 -> 2 -> 3 (reverse cue) -> Mastered', () => {
  const rng = makeDeterministicRng(7);
  let s = createSpacedSession('pipeline', 'spaced', { bufferClearEnabled: false, rng });

  let sawReverseCue = false;
  let masteredCardCount = 0;

  for (let i = 0; i < 60 && masteredCardCount < 2; i++) {
    if (s.currentTurn.kind === 'encode') {
      s = completeEncodeTurn(s, rng);
    } else if (s.currentTurn.kind === 'buffer_clear') {
      s = completeBufferClearTurn(s, rng);
    } else {
      if (s.currentTurn.isReverseCue) sawReverseCue = true;
      const res = applyRecallJudgment(s, true, { latencyMs: 2200, rng });
      s = res.session;
      if (res.justMasteredCard) masteredCardCount += 1;
    }
  }

  assert.ok(sawReverseCue, 'Stage 3 Embodied concept cards must test bidirectional reverse retrieval');
  assert.ok(masteredCardCount >= 2, 'cards should reach Mastery (Stage 4) after surviving expanding lags');
  assert.ok(s.metrics.delayedRecalls > 0, 'session must accumulate true delayed recalls (Lag >= 4)');
  assert.ok(s.metrics.maxLagRemembered >= 4, 'max remembered lag should reflect multi-card interference');
});

test('slow fragile retrieval (>6.5s) schedules a shorter desirable-difficulty lag than fluent retrieval', () => {
  const rng1 = makeDeterministicRng(15);
  const rng2 = makeDeterministicRng(15);
  let fastSession = createSpacedSession('spatial', 'spaced', { bufferClearEnabled: false, rng: rng1 });
  let slowSession = createSpacedSession('spatial', 'spaced', { bufferClearEnabled: false, rng: rng2 });

  while (fastSession.currentTurn.kind !== 'recall') {
    fastSession = completeEncodeTurn(fastSession, rng1);
  }
  while (slowSession.currentTurn.kind !== 'recall') {
    slowSession = completeEncodeTurn(slowSession, rng2);
  }

  const cardId = fastSession.currentTurn.cardId!;
  const fastRes = applyRecallJudgment(fastSession, true, { latencyMs: 1800, rng: rng1 });
  const slowRes = applyRecallJudgment(slowSession, true, { latencyMs: 8200, rng: rng2 });

  const fastDue = fastRes.session.tracks[cardId].dueAtStep;
  const slowDue = slowRes.session.tracks[cardId].dueAtStep;
  assert.ok(slowDue < fastDue, `slow recall (${slowDue}) should schedule sooner than fluent recall (${fastDue})`);
});

test('forgetting or honest self-correction resets card to Stage 1 Lag 2 and records weakCard + honestCorrection', () => {
  const rng = makeDeterministicRng(21);
  let s = createSpacedSession('training', 'challenge', { bufferClearEnabled: false, rng });

  while (s.currentTurn.kind !== 'recall') {
    s = completeEncodeTurn(s, rng);
  }
  const cardId = s.currentTurn.cardId!;

  const res = applyRecallJudgment(s, false, {
    latencyMs: 3100,
    wasHonestCorrection: true,
    rng,
  });
  s = res.session;

  assert.equal(s.tracks[cardId].stage, 1);
  assert.equal(s.tracks[cardId].lapses, 1);
  assert.equal(s.metrics.honestCorrections, 1);
  assert.equal(s.vitality, CHALLENGE_MAX_VITALITY - 1);
  assert.ok(s.weakCardIds.includes(cardId));
});

test('three lapses in challenge mode triggers defeat and produces full scientific RunSnapshot', () => {
  const rng = makeDeterministicRng(33);
  let s = createSpacedSession('metrics', 'challenge', { bufferClearEnabled: false, rng });

  for (let i = 0; i < 20 && s.runOutcome === 'playing'; i++) {
    if (s.currentTurn.kind === 'encode') {
      s = completeEncodeTurn(s, rng);
    } else if (s.currentTurn.kind === 'recall') {
      s = applyRecallJudgment(s, false, { latencyMs: 4000, rng }).session;
    }
  }

  assert.equal(s.runOutcome, 'defeat');
  assert.equal(s.vitality, 0);
  const snap = buildRunSnapshot(s, 500);
  assert.equal(snap.outcome, 'defeat');
  assert.equal(snap.overallAccuracy, 0);
  assert.equal(snap.avgLatencySec, 4);
  assert.ok(snap.weakCards.length > 0);
});

test('cross-day vault schedules expanding day intervals and surfaces due Embodied cards first', () => {
  const card = PIPELINE_CARDS[0];
  const day0 = 1_700_000_000_000;
  let vault = recordCardMasteredInVault({}, 'pipeline', card, day0);

  assert.equal(getDueVaultCards(vault, 'pipeline', day0 + 12 * 3600 * 1000).length, 0);
  const due = getDueVaultCards(vault, 'pipeline', day0 + 25 * 3600 * 1000);
  assert.equal(due.length, 1);
  assert.equal(due[0].id, card.id);

  vault = recordCardMasteredInVault(vault, 'pipeline', card, day0 + 25 * 3600 * 1000);
  assert.equal(vault[card.id].intervalDays, 3);
});

test('all 8 Embodied AI curriculum decks build 128 unique valid cards and start cleanly', () => {
  const rng = makeDeterministicRng(99);
  assert.equal(ALL_DECK_IDS.length, 8);
  assert.equal(TOTAL_CARD_COUNT, 128);

  const seenIds = new Set<string>();
  for (const deckId of ALL_DECK_IDS) {
    const cards = buildDeckCards(deckId, rng);
    assert.equal(cards.length, 16, `deck ${deckId} should have 16 cards`);
    for (const c of cards) {
      assert.ok(!seenIds.has(c.id), `duplicate card id ${c.id}`);
      seenIds.add(c.id);
      assert.ok(c.cueTitle.length > 0);
      assert.ok(c.answerMain.length > 0);
      assert.ok(c.answerDetail.length > 0);
    }

    const session = createSpacedSession(deckId, 'spaced', {
      bufferClearEnabled: true,
      rng,
    });
    assert.equal(session.currentTurn.kind, 'encode');
    assert.ok(session.currentTurn.cardId);
  }
  assert.equal(seenIds.size, 128);
});
