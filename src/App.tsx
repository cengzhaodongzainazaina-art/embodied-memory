import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  applyRecallJudgment,
  buildRunSnapshot,
  completeBufferClearTurn,
  completeEncodeTurn,
  createSpacedSession,
} from './game/scheduler';
import {
  playCardDeal,
  playCardFlip,
  playDefeat,
  playForget,
  playRemember,
  playRoundClear,
  playVictory,
  setAudioMuted,
} from './game/sound';
import { loadPlayerStats, savePlayerStats } from './game/storage';
import {
  countVaultStats,
  getDueVaultCards,
  loadVault,
  recordCardMasteredInVault,
  saveVault,
} from './game/vault';
import type {
  DeckType,
  GameMode,
  GameState,
  PlayerStats,
  RunSnapshot,
  SpacedSession,
  VaultEntry,
} from './game/types';
import { BufferClearCard } from './components/BufferClearCard';
import { GameHud } from './components/GameHud';
import { MemoryCardView, type RecallSubState } from './components/MemoryCardView';
import { ScienceModal } from './components/ScienceModal';
import { GameOverModal, PauseModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import TABLE_BG_URL from './assets/images/memory_table_bg_1797926094302.jpg';

const VERIFY_AUTO_MS = 3000;

export default function App() {
  const [stats, setStats] = useState<PlayerStats>(() => {
    const loaded = loadPlayerStats();
    setAudioMuted(loaded.muted);
    return loaded;
  });

  const [vault, setVault] = useState<Record<string, VaultEntry>>(() => loadVault());

  const [selectedDeck, setSelectedDeck] = useState<DeckType>(stats.preferredDeck);
  const [selectedMode, setSelectedMode] = useState<GameMode>(stats.preferredMode);
  const [bufferClearEnabled, setBufferClearEnabled] = useState<boolean>(
    stats.bufferClearEnabled
  );
  const [showScienceModal, setShowScienceModal] = useState(false);

  const shouldAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [gameState, setGameState] = useState<GameState>(() =>
    shouldAutostart ? 'playing' : 'title'
  );

  const [session, setSession] = useState<SpacedSession>(() =>
    createSpacedSession(stats.preferredDeck, stats.preferredMode, {
      bufferClearEnabled: stats.bufferClearEnabled,
      dueVaultCards: getDueVaultCards(loadVault(), stats.preferredDeck),
    })
  );
  const [snapshot, setSnapshot] = useState<RunSnapshot | null>(null);

  // Active recall sub-state: waiting -> verifying_remembered (with 1-tap honesty override) OR reencoding_forgotten
  const [recallSubState, setRecallSubState] = useState<RecallSubState>('waiting');
  const [isManuallyPeeked, setIsManuallyPeeked] = useState(false);
  const [verifyProgress, setVerifyProgress] = useState(0);
  const [pendingPoints, setPendingPoints] = useState(0);
  const [masteredBanner, setMasteredBanner] = useState<string | null>(null);

  // Measure real retrieval latency from when the cue card appeared
  const turnShownAtRef = useRef<number>(performance.now());
  const capturedLatencyRef = useRef<number>(2000);
  const verifyIntervalRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const vaultSummary = useMemo(
    () => countVaultStats(vault, selectedDeck),
    [vault, selectedDeck]
  );

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  // Reset latency clock whenever a new turn arrives
  useEffect(() => {
    turnShownAtRef.current = performance.now();
  }, [session.step, session.currentTurn.kind, session.currentTurn.cardId]);

  const stopVerifyTimer = useCallback(() => {
    if (verifyIntervalRef.current !== null) {
      window.clearInterval(verifyIntervalRef.current);
      verifyIntervalRef.current = null;
    }
    setVerifyProgress(0);
  }, []);

  const flashMasteredBanner = useCallback((cardTitle: string) => {
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    setMasteredBanner(`「${cardTitle}」已通过三阶检验，存入跨日记忆库`);
    bannerTimerRef.current = window.setTimeout(() => {
      setMasteredBanner(null);
      bannerTimerRef.current = null;
    }, 2600);
  }, []);

  const finalizeGameOver = useCallback(
    (finalSession: SpacedSession, outcomeOverride?: 'victory' | 'defeat' | 'ended') => {
      stopVerifyTimer();
      const snap = buildRunSnapshot(finalSession, stats.bestScore, outcomeOverride);
      setSnapshot(snap);
      setGameState('gameover');
      setRecallSubState('waiting');
      setIsManuallyPeeked(false);

      setStats((prev) => {
        const updated: PlayerStats = {
          ...prev,
          bestScore: Math.max(prev.bestScore, finalSession.score),
          totalMastered: prev.totalMastered + finalSession.metrics.masteredCount,
          bestMaxLag: Math.max(
            prev.bestMaxLag,
            finalSession.metrics.maxLagRemembered
          ),
          bestStreak: Math.max(prev.bestStreak, finalSession.bestStreak),
        };
        savePlayerStats(updated);
        return updated;
      });

      if (snap.outcome === 'victory') {
        playVictory();
      } else if (snap.outcome === 'defeat') {
        playDefeat();
      } else {
        playRoundClear();
      }
    },
    [stats.bestScore, stopVerifyTimer]
  );

  const commitJudgment = useCallback(
    (remembered: boolean, wasHonestCorrection = false) => {
      stopVerifyTimer();
      const res = applyRecallJudgment(session, remembered, {
        latencyMs: capturedLatencyRef.current,
        wasHonestCorrection,
      });

      if (res.justMasteredCard) {
        setVault((prev) => {
          const nextVault = recordCardMasteredInVault(
            prev,
            session.deck,
            res.justMasteredCard!
          );
          saveVault(nextVault);
          return nextVault;
        });
        flashMasteredBanner(res.justMasteredCard.cueTitle);
        playRoundClear();
      } else if (remembered) {
        playCardDeal();
      }

      setRecallSubState('waiting');
      setIsManuallyPeeked(false);
      setPendingPoints(0);
      setSession(res.session);

      if (
        res.session.runOutcome === 'victory' ||
        res.session.runOutcome === 'defeat'
      ) {
        finalizeGameOver(res.session);
      }
    },
    [finalizeGameOver, flashMasteredBanner, session, stopVerifyTimer]
  );

  const handleStartGame = useCallback(
    (deckOverride?: DeckType, modeOverride?: GameMode) => {
      stopVerifyTimer();
      const deck = deckOverride ?? selectedDeck;
      const mode = modeOverride ?? selectedMode;
      const dueCards = getDueVaultCards(vault, deck);
      const fresh = createSpacedSession(deck, mode, {
        bufferClearEnabled,
        dueVaultCards: dueCards,
      });

      setStats((prev) => {
        const updated: PlayerStats = {
          ...prev,
          preferredDeck: deck,
          preferredMode: mode,
          bufferClearEnabled,
        };
        savePlayerStats(updated);
        return updated;
      });

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setShowScienceModal(false);
      setSession(fresh);
      setSnapshot(null);
      setRecallSubState('waiting');
      setIsManuallyPeeked(false);
      setPendingPoints(0);
      setMasteredBanner(null);
      setGameState('playing');
      document.body.dataset.state = 'playing';
      playCardDeal();
    },
    [bufferClearEnabled, selectedDeck, selectedMode, stopVerifyTimer, vault]
  );

  const handleCompleteEncode = useCallback(() => {
    if (gameState !== 'playing' || session.currentTurn.kind !== 'encode') return;
    setSession((prev) => completeEncodeTurn(prev));
    playCardDeal();
  }, [gameState, session.currentTurn.kind]);

  const handleCompleteBufferClear = useCallback(() => {
    if (gameState !== 'playing' || session.currentTurn.kind !== 'buffer_clear') {
      return;
    }
    setSession((prev) => completeBufferClearTurn(prev));
    playCardDeal();
  }, [gameState, session.currentTurn.kind]);

  // Step 1 of "我记得": Flip to verify real answer + start smooth 1.9s auto-confirm with 1-tap honesty override
  const handlePressRemember = useCallback(() => {
    if (gameState !== 'playing' || session.currentTurn.kind !== 'recall') return;

    // If already in verification state, confirm immediately!
    if (recallSubState === 'verifying_remembered') {
      commitJudgment(true, false);
      return;
    }
    if (recallSubState === 'reencoding_forgotten') {
      commitJudgment(false, false);
      return;
    }

    capturedLatencyRef.current = Math.max(
      250,
      performance.now() - turnShownAtRef.current
    );

    // If user already manually peeked at the answer before clicking, commit immediately
    if (isManuallyPeeked) {
      playRemember(session.streak + 1);
      commitJudgment(true, false);
      return;
    }

    // Preview points & flip card so user verifies their mental answer against reality
    const preview = applyRecallJudgment(session, true, {
      latencyMs: capturedLatencyRef.current,
    });
    setPendingPoints(preview.pointsAwarded);
    setRecallSubState('verifying_remembered');
    playRemember(session.streak + 1);

    const started = performance.now();
    stopVerifyTimer();
    verifyIntervalRef.current = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const pct = Math.min(100, (elapsed / VERIFY_AUTO_MS) * 100);
      setVerifyProgress(pct);
      if (elapsed >= VERIFY_AUTO_MS) {
        commitJudgment(true, false);
      }
    }, 50);
  }, [
    commitJudgment,
    gameState,
    isManuallyPeeked,
    recallSubState,
    session,
    stopVerifyTimer,
  ]);

  // Step 1 of "不记得" OR honesty override "其实记错了":
  // Keep card open for genuine corrective re-encoding instead of rushing away!
  const handlePressForget = useCallback(() => {
    if (gameState !== 'playing' || session.currentTurn.kind !== 'recall') return;

    if (recallSubState === 'reencoding_forgotten') {
      return;
    }

    const wasOverride = recallSubState === 'verifying_remembered';
    stopVerifyTimer();

    if (!wasOverride) {
      capturedLatencyRef.current = Math.max(
        250,
        performance.now() - turnShownAtRef.current
      );
    }

    playForget();
    setPendingPoints(0);
    setRecallSubState('reencoding_forgotten');
    // Tag whether this came from honest self-correction via data attribute / ref
    wasHonestOverrideRef.current = wasOverride;
  }, [gameState, recallSubState, session.currentTurn.kind, stopVerifyTimer]);

  const wasHonestOverrideRef = useRef(false);

  const handleFinishReencode = useCallback(() => {
    if (recallSubState !== 'reencoding_forgotten') return;
    const wasOverride = wasHonestOverrideRef.current;
    wasHonestOverrideRef.current = false;
    commitJudgment(false, wasOverride);
  }, [commitJudgment, recallSubState]);

  const handleTogglePeek = useCallback(() => {
    if (
      gameState !== 'playing' ||
      session.currentTurn.kind !== 'recall' ||
      recallSubState !== 'waiting'
    ) {
      return;
    }
    setIsManuallyPeeked((p) => !p);
    playCardFlip();
  }, [gameState, recallSubState, session.currentTurn.kind]);

  const handleToggleMute = useCallback(() => {
    setStats((prev) => {
      const nextMuted = !prev.muted;
      setAudioMuted(nextMuted);
      const updated = { ...prev, muted: nextMuted };
      savePlayerStats(updated);
      return updated;
    });
  }, []);

  const handleToggleBufferClear = useCallback(() => {
    setBufferClearEnabled((prev) => {
      const next = !prev;
      setStats((s) => {
        const updated = { ...s, bufferClearEnabled: next };
        savePlayerStats(updated);
        return updated;
      });
      return next;
    });
  }, []);

  const handleReturnTitle = useCallback(() => {
    stopVerifyTimer();
    setGameState('title');
    setSnapshot(null);
    setRecallSubState('waiting');
    setIsManuallyPeeked(false);
    setMasteredBanner(null);
  }, [stopVerifyTimer]);

  useEffect(() => {
    return () => {
      stopVerifyTimer();
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, [stopVerifyTimer]);

  // Unified edge-triggered keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key;

      if (showScienceModal) {
        if (key === 'Escape') {
          e.preventDefault();
          setShowScienceModal(false);
        }
        return;
      }

      if (key === 'm' || key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (gameState === 'title') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (gameState === 'paused') {
        if (key === 'Escape' || key === 'p' || key === 'P') {
          e.preventDefault();
          setGameState('playing');
        } else if (key === 'r' || key === 'R') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (gameState === 'gameover') {
        if (key === 'Enter' || key === 'r' || key === 'R') {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      // Active playing controls
      if (key === 'Escape' || key === 'p' || key === 'P') {
        e.preventDefault();
        stopVerifyTimer();
        setGameState('paused');
        return;
      }

      if (session.currentTurn.kind === 'encode') {
        if (key === ' ' || key === 'Enter' || key === 'ArrowRight') {
          e.preventDefault();
          handleCompleteEncode();
        }
        return;
      }

      if (session.currentTurn.kind === 'buffer_clear') {
        if (key === ' ' || key === 'Enter') {
          e.preventDefault();
          handleCompleteBufferClear();
        }
        return;
      }

      if (session.currentTurn.kind === 'recall') {
        if (recallSubState === 'reencoding_forgotten') {
          if (key === ' ' || key === 'Enter' || key === 'ArrowRight') {
            e.preventDefault();
            handleFinishReencode();
          }
          return;
        }

        if (
          key === 'ArrowLeft' ||
          key === 'f' ||
          key === 'F' ||
          key === 'a' ||
          key === 'A'
        ) {
          e.preventDefault();
          handlePressForget();
        } else if (
          key === 'ArrowRight' ||
          key === 'j' ||
          key === 'J' ||
          key === 'd' ||
          key === 'D'
        ) {
          e.preventDefault();
          handlePressRemember();
        } else if (key === ' ') {
          e.preventDefault();
          if (recallSubState === 'verifying_remembered') {
            commitJudgment(true, false);
          } else {
            handleTogglePeek();
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    commitJudgment,
    gameState,
    handleCompleteBufferClear,
    handleCompleteEncode,
    handleFinishReencode,
    handlePressForget,
    handlePressRemember,
    handleStartGame,
    handleToggleMute,
    handleTogglePeek,
    recallSubState,
    session.currentTurn.kind,
    showScienceModal,
    stopVerifyTimer,
  ]);

  const activeTrack = session.currentTurn.cardId
    ? session.tracks[session.currentTurn.cardId]
    : undefined;

  return (
    <main
      className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#0E211A]"
      data-phase={gameState === 'playing' ? session.currentTurn.kind : gameState}
      data-recall-substate={recallSubState}
    >
      {/* Bespoke pine-felt tabletop backdrop with graceful CSS fallback */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, #23473B 0%, #122921 48%, #091712 100%)',
        }}
      >
        <img
          src={TABLE_BG_URL}
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-85"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(10, 25, 19, 0.12) 0%, rgba(7, 17, 13, 0.56) 100%)',
          }}
        />
      </div>

      {/* Title Screen */}
      {gameState === 'title' && (
        <TitleScreen
          selectedDeck={selectedDeck}
          selectedMode={selectedMode}
          bufferClearEnabled={bufferClearEnabled}
          stats={stats}
          vaultSummary={vaultSummary}
          onSelectDeck={setSelectedDeck}
          onSelectMode={setSelectedMode}
          onToggleBufferClear={handleToggleBufferClear}
          onOpenScience={() => setShowScienceModal(true)}
          onStart={() => handleStartGame()}
        />
      )}

      {/* Active Playing Table Shell */}
      {gameState !== 'title' && (
        <div className="relative z-10 flex min-h-screen flex-col justify-between">
          <GameHud
            session={session}
            muted={stats.muted}
            onToggleMute={handleToggleMute}
            onPause={() => {
              stopVerifyTimer();
              setGameState('paused');
            }}
            onFinishReport={() => finalizeGameOver(session, 'ended')}
          />

          {/* Quiet mastery notification line */}
          {masteredBanner && (
            <div
              role="status"
              className="mx-auto mt-3 px-4 text-center text-xs font-medium text-[#8AE4BD]"
            >
              {masteredBanner}
            </div>
          )}

          {/* Center Interactive Card Table Zone */}
          <section className="flex flex-1 flex-col items-center justify-center px-4 py-6 sm:px-8">
            {/* Turn Type 1: Concept Encoding */}
            {session.currentTurn.kind === 'encode' && activeTrack && (
              <div className="w-full max-w-[520px] flex flex-col items-center">
                <MemoryCardView
                  card={activeTrack.card}
                  turnKind="encode"
                  stage={activeTrack.stage}
                  recallSubState="waiting"
                  isManuallyPeeked={false}
                />

                <div className="mt-6 w-full max-w-[520px]">
                  <button
                    type="button"
                    onClick={handleCompleteEncode}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[56px] px-6 py-3.5 rounded-xl bg-[#C8A96B] hover:bg-[#D6BA7E] active:scale-[0.99] text-[#13221C] text-base font-bold shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF7EE]"
                  >
                    <span>理解记牢了，继续</span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Turn Type 2: Brown-Peterson Working Memory Buffer Clear */}
            {session.currentTurn.kind === 'buffer_clear' &&
              session.currentTurn.bufferPrompt && (
                <BufferClearCard
                  prompt={session.currentTurn.bufferPrompt}
                  onComplete={handleCompleteBufferClear}
                />
              )}

            {/* Turn Type 3: Active Recall (ONLY "不记得" / "我记得" + Honesty Verification + Re-encoding) */}
            {session.currentTurn.kind === 'recall' && activeTrack && (
              <div className="w-full max-w-[520px] flex flex-col items-center">
                <MemoryCardView
                  card={activeTrack.card}
                  turnKind="recall"
                  stage={activeTrack.stage}
                  actualLag={session.currentTurn.actualLag}
                  isReverseCue={session.currentTurn.isReverseCue}
                  isCrossDayReview={session.currentTurn.isCrossDayReview}
                  recallSubState={recallSubState}
                  isManuallyPeeked={isManuallyPeeked}
                  pointsAwarded={pendingPoints}
                  onTogglePeek={handleTogglePeek}
                  onSwipeJudgment={(remembered) => {
                    if (remembered) {
                      handlePressRemember();
                    } else {
                      handlePressForget();
                    }
                  }}
                />

                {/* Sub-state A: Waiting for Recall Judgment */}
                {recallSubState === 'waiting' && (
                  <div className="mt-6 grid w-full max-w-[520px] grid-cols-2 gap-3.5 sm:gap-4">
                    <button
                      type="button"
                      onClick={handlePressForget}
                      className="flex flex-col items-center justify-center min-h-[68px] px-5 py-3 rounded-xl bg-[#9B3427] hover:bg-[#B23D2E] active:scale-[0.98] text-[#FBF7EE] shadow-[0_12px_26px_rgba(0,0,0,0.36)] border border-[#C75C4D]/40 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5A89C]"
                    >
                      <span className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-wide whitespace-nowrap">
                        <RotateCcw className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>不记得</span>
                      </span>
                      <span className="mt-0.5 font-data text-[11px] text-[#F4CFC9]/80">
                        ← / F
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePressRemember}
                      className="flex flex-col items-center justify-center min-h-[68px] px-5 py-3 rounded-xl bg-[#1C6B4E] hover:bg-[#237F5D] active:scale-[0.98] text-[#FBF7EE] shadow-[0_12px_26px_rgba(0,0,0,0.36)] border border-[#52B68E]/40 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#90E6BF]"
                    >
                      <span className="inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-wide whitespace-nowrap">
                        <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>我记得</span>
                      </span>
                      <span className="mt-0.5 font-data text-[11px] text-[#CBEFE0]/80">
                        → / J
                      </span>
                    </button>
                  </div>
                )}

                {/* Sub-state B: Post-Remember Verification Beat */}
                {recallSubState === 'verifying_remembered' && (
                  <div className="mt-6 w-full max-w-[520px]">
                    <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                      <button
                        type="button"
                        onClick={handlePressForget}
                        className="flex flex-col items-center justify-center min-h-[68px] px-4 py-3 rounded-xl bg-[#8F2E22] hover:bg-[#AA3729] text-[#FBF7EE] border border-[#E07A6D]/50 shadow-[0_12px_26px_rgba(0,0,0,0.36)] transition-all cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold whitespace-nowrap">
                          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>其实记错了</span>
                        </span>
                        <span className="mt-0.5 font-data text-[11px] text-[#F4CFC9]/85">
                          ← / F 诚实改判
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => commitJudgment(true, false)}
                        className="relative overflow-hidden flex flex-col items-center justify-center min-h-[68px] px-4 py-3 rounded-xl bg-[#1C6B4E] hover:bg-[#237F5D] text-[#FBF7EE] border border-[#6BD0A8]/55 shadow-[0_12px_26px_rgba(0,0,0,0.36)] transition-all cursor-pointer"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 bottom-0 h-1 bg-[#8AE4BD] origin-left transition-transform duration-75"
                          style={{ transform: `scaleX(${verifyProgress / 100})` }}
                        />
                        <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold whitespace-nowrap">
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>确实记对了</span>
                        </span>
                        <span className="mt-0.5 font-data text-[11px] text-[#CBEFE0]/85">
                          → / J 自动继续
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Sub-state C: Corrective Re-encoding Hold */}
                {recallSubState === 'reencoding_forgotten' && (
                  <div className="mt-6 w-full max-w-[520px]">
                    <button
                      type="button"
                      onClick={handleFinishReencode}
                      className="w-full inline-flex items-center justify-center gap-2 min-h-[60px] px-6 py-3.5 rounded-xl bg-[#C8A96B] hover:bg-[#D6BA7E] active:scale-[0.99] text-[#13221C] text-base font-bold shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-all whitespace-nowrap cursor-pointer"
                    >
                      <span>重新理顺了，继续</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Subtle bottom safe margin shortcut hint */}
          <div className="w-full px-4 pb-4 text-center">
            <p className="hidden sm:block text-xs text-[#8FA197]">
              {session.currentTurn.kind === 'encode'
                ? 'Space / Enter 记牢继续 · P 暂停'
                : session.currentTurn.kind === 'buffer_clear'
                  ? '4 秒后自动进入回忆 · Enter 可跳过'
                  : recallSubState === 'reencoding_forgotten'
                    ? '先重新理顺原理，再按 Enter / Space 继续（2 张牌后回炉）'
                    : '← / F 不记得或改判 · → / J 我记得 · Space 翻面核对 · P 暂停'}
            </p>
            <p className="sm:hidden text-xs text-[#8FA197]">
              {session.currentTurn.kind === 'encode'
                ? '心里复述一遍原理再继续'
                : session.currentTurn.kind === 'buffer_clear'
                  ? '轻声默念倒数，清空短期缓存'
                  : recallSubState === 'reencoding_forgotten'
                    ? '重新看清要点后点继续，稍后会回炉'
                    : '轻点按钮或左右滑动 · 记错可一键改判'}
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      {showScienceModal && (
        <ScienceModal onClose={() => setShowScienceModal(false)} />
      )}

      {gameState === 'paused' && (
        <PauseModal
          onResume={() => setGameState('playing')}
          onFinishReport={() => finalizeGameOver(session, 'ended')}
          onRestart={() => handleStartGame()}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {gameState === 'gameover' && snapshot && (
        <GameOverModal
          snapshot={snapshot}
          onRestart={() => handleStartGame()}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
