import { Flag, Pause, Volume2, VolumeX } from 'lucide-react';
import { computeAccuracy } from '../game/scheduler';
import type { SpacedSession } from '../game/types';
import { VitalitySocket } from './Emblems';

interface GameHudProps {
  session: SpacedSession;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onFinishReport: () => void;
}

export function GameHud({
  session,
  muted,
  onToggleMute,
  onPause,
  onFinishReport,
}: GameHudProps) {
  const { metrics } = session;
  const delayedRate =
    metrics.delayedRecalls > 0
      ? `${computeAccuracy(metrics.delayedRemembered, metrics.delayedRecalls)}%`
      : '—';

  const turnLabel =
    session.currentTurn.kind === 'encode'
      ? '编码'
      : session.currentTurn.kind === 'buffer_clear'
        ? '清缓存'
        : '回忆';

  return (
    <div className="relative z-20 w-full px-4 pt-4 sm:px-8 sm:pt-5">
      <div className="mx-auto flex w-full max-w-[960px] items-center justify-between gap-3 sm:gap-4 rounded-xl bg-[#0D1E18]/92 border border-[#2B483D] px-4 py-2.5 sm:px-5 shadow-[0_8px_24px_rgba(0,0,0,0.32)]">
        {/* Left: Mastery progress & phase */}
        <div className="flex items-baseline gap-3 min-w-0">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-[#A9B5AC]">已内化</span>
            <span
              className="font-data text-xl sm:text-2xl font-bold text-[#8AE4BD]"
              data-testid="hud-mastered"
            >
              {metrics.masteredCount}
            </span>
            <span className="font-data text-xs text-[#8FA096]">
              /{session.targetMasteryGoal}
            </span>
          </div>
          <span className="hidden sm:inline text-[#3D594E]" aria-hidden="true">
            |
          </span>
          <span className="hidden sm:inline text-xs font-medium text-[#D6CEBC] whitespace-nowrap">
            {turnLabel}
          </span>
        </div>

        {/* Center: Real Memory Metrics (Vitality or Delayed Retention + Max Lag + Score) */}
        <div className="flex items-center gap-4 sm:gap-6">
          {session.mode === 'challenge' && (
            <div
              className="flex items-center gap-1.5"
              aria-label={`专注印剩余 ${session.vitality} 枚，共 ${session.maxVitality} 枚`}
              data-testid="vitality-sockets"
              data-vitality={session.vitality}
            >
              {Array.from({ length: session.maxVitality }).map((_, i) => (
                <VitalitySocket
                  key={i}
                  state={i < session.vitality ? 'full' : 'empty'}
                />
              ))}
            </div>
          )}

          <div className="hidden md:flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-[#A9B5AC]">滞后保留</span>
            <span
              className="font-data text-base font-bold text-[#FBF7EE]"
              data-testid="hud-delayed-rate"
            >
              {delayedRate}
            </span>
          </div>

          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-[#A9B5AC]">得分</span>
            <span
              className="font-data text-xl sm:text-2xl font-bold text-[#FBF7EE]"
              data-testid="hud-score"
            >
              {Math.round(session.score)}
            </span>
          </div>
        </div>

        {/* Right: Finish Report (in Spaced mode) + Mute + Pause */}
        <div className="flex items-center gap-2 shrink-0">
          {session.mode === 'spaced' && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onFinishReport();
              }}
              className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-[#2C4B40] bg-[#132922] text-xs font-medium text-[#D4CCBA] hover:border-[#C8A96B]/60 hover:text-[#FBF7EE] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">结束复盘</span>
              <span className="sm:hidden">复盘</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? '开启音效' : '静音'}
            title={muted ? '开启音效 [M]' : '静音 [M]'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2C4B40] bg-[#132922] text-[#D4CCBA] hover:border-[#C8A96B]/60 hover:text-[#FBF7EE] transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="暂停训练"
            title="暂停 [P]"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2C4B40] bg-[#132922] text-[#D4CCBA] hover:border-[#C8A96B]/60 hover:text-[#FBF7EE] transition-colors cursor-pointer"
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
