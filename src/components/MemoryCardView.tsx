import { useRef } from 'react';
import { Check, Eye, RotateCcw } from 'lucide-react';
import { INK_TONE_META } from '../game/decks';
import { getStageLabel } from '../game/scheduler';
import type { MemoryCard, MemoryStage } from '../game/types';

export type RecallSubState =
  | 'waiting'
  | 'verifying_remembered'
  | 'reencoding_forgotten';

interface MemoryCardViewProps {
  card: MemoryCard;
  turnKind: 'encode' | 'recall';
  stage: MemoryStage;
  actualLag?: number;
  isReverseCue?: boolean;
  isCrossDayReview?: boolean;
  recallSubState: RecallSubState;
  isManuallyPeeked: boolean;
  pointsAwarded?: number;
  onTogglePeek?: () => void;
  onSwipeJudgment?: (remembered: boolean) => void;
}

export function MemoryCardView({
  card,
  turnKind,
  stage,
  actualLag,
  isReverseCue = false,
  isCrossDayReview = false,
  recallSubState,
  isManuallyPeeked,
  pointsAwarded = 0,
  onTogglePeek,
  onSwipeJudgment,
}: MemoryCardViewProps) {
  const touchStartX = useRef<number | null>(null);
  const inkMeta = card.inkTone ? INK_TONE_META[card.inkTone] : null;

  const isFlipped =
    turnKind === 'recall' &&
    (recallSubState !== 'waiting' || isManuallyPeeked);

  const stageLabel = getStageLabel(stage, isReverseCue, isCrossDayReview);
  const lagText =
    turnKind === 'recall' && actualLag
      ? isCrossDayReview
        ? '跨日到期'
        : `隔 ${actualLag} 张`
      : '初学编码';

  // Active cue & answer respect Stage 3 Bidirectional Reverse Retrieval!
  const activeCueTitle =
    isReverseCue && card.reverseCueTitle ? card.reverseCueTitle : card.cueTitle;
  const activeCueHint =
    isReverseCue && card.reverseCueHint ? card.reverseCueHint : card.cueHint;
  const activeAnswerMain =
    isReverseCue && card.reverseAnswerMain
      ? card.reverseAnswerMain
      : card.answerMain;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (turnKind !== 'recall' || recallSubState !== 'waiting') return;
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      turnKind !== 'recall' ||
      recallSubState !== 'waiting' ||
      touchStartX.current === null ||
      !onSwipeJudgment
    ) {
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) >= 64) {
      onSwipeJudgment(dx > 0);
    }
  };

  const renderConsolidationTrack = () => (
    <div
      className="flex items-center gap-1.5"
      aria-label={`当前巩固进度：第 ${Math.min(3, stage)} 阶，共 3 阶`}
    >
      {[1, 2, 3].map((stepNum) => {
        const filled =
          stage > stepNum ||
          (turnKind === 'recall' &&
            stage === stepNum &&
            recallSubState === 'verifying_remembered');
        const active =
          turnKind === 'recall' &&
          stage === stepNum &&
          recallSubState === 'waiting';
        return (
          <span
            key={stepNum}
            className={`h-1.5 w-5 rounded-full transition-colors ${
              filled
                ? 'bg-[#1F7A59]'
                : active
                  ? 'bg-[#C8A96B]'
                  : 'bg-[#DED3BD]'
            }`}
          />
        );
      })}
    </div>
  );

  const metaLine = (
    <div className="flex w-full items-center justify-between gap-2 text-xs text-[#6B665A]">
      <div className="flex items-center gap-1.5 min-w-0 truncate">
        <span className="font-medium text-[#47433A] whitespace-nowrap">
          {card.categoryLabel}
        </span>
        <span aria-hidden="true">·</span>
        <span className="truncate text-[#6B665A]">{card.topicTag}</span>
        {turnKind === 'recall' && (
          <>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span
              className={`hidden sm:inline whitespace-nowrap ${
                isReverseCue
                  ? 'font-semibold text-[#7A3F67]'
                  : isCrossDayReview
                    ? 'font-semibold text-[#9C6C24]'
                    : 'text-[#6B665A]'
              }`}
            >
              {stageLabel}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span className="font-data text-[#746E61] whitespace-nowrap">
          {lagText}
        </span>
        {turnKind === 'recall' && renderConsolidationTrack()}
      </div>
    </div>
  );

  // ENCODE PHASE: Clear concept + core engineering takeaway + deeper mechanism
  if (turnKind === 'encode') {
    return (
      <div
        key={`enc-${card.id}`}
        className="animate-card-deal w-full max-w-[520px] mx-auto"
      >
        <div className="card-paper relative rounded-2xl border border-[#DFD3BA] shadow-[0_22px_50px_rgba(4,12,9,0.52)] px-6 py-6 sm:px-9 sm:py-8 min-h-[364px] sm:min-h-[396px] flex flex-col justify-between text-[#1C2421]">
          {metaLine}

          <div className="my-5 flex flex-col items-center text-center">
            <h2 className="font-display text-2xl sm:text-[28px] font-bold leading-snug text-[#1C2421] text-balance">
              {card.cueTitle}
            </h2>

            <div className="my-4 flex items-center gap-3 w-full max-w-[240px]">
              <span className="h-px flex-1 bg-[#D8CCB4]" />
              <span className="text-[11px] text-[#8E8573] tracking-widest whitespace-nowrap">
                核心要点
              </span>
              <span className="h-px flex-1 bg-[#D8CCB4]" />
            </div>

            <div
              className="text-lg sm:text-[22px] font-bold leading-snug text-balance max-w-[26ch]"
              style={{ color: inkMeta?.hex ?? '#184E3B' }}
            >
              {card.answerMain}
            </div>

            <p className="mt-4 max-w-[38ch] text-xs sm:text-sm leading-relaxed text-[#575247]">
              {card.answerDetail}
            </p>
          </div>

          <div className="pt-3 border-t border-[#E6DCC7] flex items-center justify-center text-xs text-[#7A7365]">
            <span>用自己的话在心里复述一遍原理，比死记文字更牢</span>
          </div>
        </div>
      </div>
    );
  }

  // RECALL PHASE: 3D flippable card (Front = Technical Cue, Back = Verification / Re-encoding)
  const feedbackRing =
    recallSubState === 'verifying_remembered'
      ? 'ring-2 ring-[#22956C]'
      : recallSubState === 'reencoding_forgotten'
        ? 'ring-2 ring-[#C74636]'
        : '';

  return (
    <div
      key={`rec-${card.id}-${stage}-${actualLag ?? 0}`}
      className="animate-card-deal card-scene w-full max-w-[520px] mx-auto relative"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {recallSubState === 'verifying_remembered' && pointsAwarded > 0 && (
        <div
          aria-hidden="true"
          className="animate-score-pop pointer-events-none absolute -top-4 right-5 z-20 font-data text-lg font-bold text-[#7CE0B7]"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}
        >
          +{pointsAwarded}
        </div>
      )}

      <div
        className={`card-flipper relative w-full min-h-[364px] sm:min-h-[396px] ${
          isFlipped ? 'is-flipped' : ''
        }`}
      >
        {/* Front Face: Technical Cue / Troubleshooting Scenario */}
        <button
          type="button"
          onClick={onTogglePeek}
          aria-label="翻面核对答案"
          aria-hidden={isFlipped}
          tabIndex={isFlipped ? -1 : 0}
          className={`card-face card-paper absolute inset-0 w-full h-full text-left rounded-2xl border border-[#DFD3BA] shadow-[0_22px_50px_rgba(4,12,9,0.52)] px-6 py-6 sm:px-9 sm:py-8 flex flex-col justify-between text-[#1C2421] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E2C585] ${
            isFlipped ? 'pointer-events-none' : ''
          } ${feedbackRing}`}
        >
          {metaLine}

          <div className="my-5 flex w-full flex-col items-center text-center">
            {isReverseCue && (
              <span className="mb-2.5 text-xs font-semibold text-[#7A3F67]">
                反向检索 · 由核心特征反推术语
              </span>
            )}

            <div
              className={`font-display font-bold leading-snug text-[#1C2421] text-balance ${
                isReverseCue
                  ? 'text-xl sm:text-2xl max-w-[26ch]'
                  : 'text-2xl sm:text-[30px] max-w-[22ch]'
              }`}
            >
              {activeCueTitle}
            </div>

            <p className="mt-4 text-xs sm:text-sm leading-relaxed text-[#6B665A] max-w-[34ch]">
              {activeCueHint}
            </p>

            <div
              aria-hidden="true"
              className="mt-5 flex items-center gap-2 text-[#B8AC95] font-data text-lg tracking-[0.35em]"
            >
              <span>·</span>
              <span>·</span>
              <span>·</span>
            </div>
          </div>

          <div className="w-full pt-3 border-t border-[#E6DCC7] flex items-center justify-center">
            <span className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium text-[#575247] whitespace-nowrap shrink-0">
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>在脑中答出要点后再点下方 · 或轻触翻面</span>
            </span>
          </div>
        </button>

        {/* Back Face: Honest Verification OR Re-encoding */}
        <div
          aria-hidden={!isFlipped}
          className={`card-face card-face-back card-paper absolute inset-0 w-full h-full rounded-2xl border border-[#DFD3BA] shadow-[0_22px_50px_rgba(4,12,9,0.52)] px-6 py-6 sm:px-9 sm:py-8 flex flex-col justify-between text-[#1C2421] ${
            !isFlipped ? 'pointer-events-none' : ''
          } ${feedbackRing}`}
        >
          <div className="flex w-full items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#5C564A] truncate">
              {card.topicTag} · 核对要点
            </span>

            {recallSubState === 'verifying_remembered' ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#18684B] whitespace-nowrap shrink-0">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>请核对是否一致</span>
              </span>
            ) : recallSubState === 'reencoding_forgotten' ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#B3392A] whitespace-nowrap shrink-0">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>重新理解 · 2 张后回炉</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={onTogglePeek}
                tabIndex={isFlipped ? 0 : -1}
                className="font-medium text-[#5C564A] hover:text-[#1C2421] whitespace-nowrap shrink-0 cursor-pointer"
              >
                翻回题面
              </button>
            )}
          </div>

          <div className="my-4 flex w-full flex-col items-center text-center">
            <div
              className="font-display text-xl sm:text-2xl font-bold leading-snug text-balance max-w-[26ch]"
              style={{ color: inkMeta?.hex ?? '#184E3B' }}
            >
              {activeAnswerMain}
            </div>

            <p className="mt-4 max-w-[38ch] text-xs sm:text-sm leading-relaxed text-[#575247]">
              {card.answerDetail}
            </p>
          </div>

          <div className="w-full pt-3 border-t border-[#E6DCC7] flex items-center justify-center text-xs text-[#6B665A]">
            {recallSubState === 'verifying_remembered' ? (
              <span>和你想的要点一致吗？若记漏了点左下角诚实改判</span>
            ) : recallSubState === 'reencoding_forgotten' ? (
              <span>不要匆忙跳过：默读一遍原理，理顺逻辑后再继续</span>
            ) : (
              <span>核对完要点后，请诚实选择「不记得」或「我记得」</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
