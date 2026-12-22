import { Play, RotateCcw, Trophy } from 'lucide-react';
import { DECK_METADATA, INK_TONE_META } from '../game/decks';
import type { RunSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onFinishReport: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  onResume,
  onFinishReport,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#07120E]/82 px-4"
    >
      <div className="animate-modal-reveal card-paper w-full max-w-[380px] rounded-2xl border border-[#DFD3BA] shadow-[0_28px_70px_rgba(0,0,0,0.6)] p-7 text-[#1C2421]">
        <p className="text-xs font-medium text-[#756E60]">训练已暂停</p>
        <h2
          id="pause-modal-title"
          className="mt-1.5 font-display text-2xl font-bold text-[#1C2421]"
        >
          稍作歇息
        </h2>
        <p className="mt-2 text-sm text-[#6B665A]">
          当前间隔调度与内化进度已保留，随时可继续或查看记忆报告。
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-[#184E3B] hover:bg-[#1F614A] text-[#FBF7EE] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>继续训练</span>
          </button>

          <button
            type="button"
            onClick={onFinishReport}
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#D4C7AC] text-[#33302A] hover:bg-[#EFE7D6] text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            结束并查看记忆报告
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl text-[#575247] hover:text-[#1C2421] hover:bg-[#EFE7D6]/70 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>重新开始</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[40px] px-5 py-2 rounded-xl text-[#756E60] hover:text-[#1C2421] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            返回主界面
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverModalProps {
  snapshot: RunSnapshot;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  snapshot,
  onRestart,
  onReturnTitle,
}: GameOverModalProps) {
  const isVictory = snapshot.outcome === 'victory';
  const isEnded = snapshot.outcome === 'ended';

  const heading = isVictory
    ? '挑战通关 · 记忆内化达成'
    : isEnded
      ? '本次记忆训练报告'
      : '专注印已耗尽';

  const subline =
    snapshot.masteredCount > 0
      ? `已有 ${snapshot.masteredCount} 张通过三阶抗干扰检验的卡片存入跨日记忆库，明日将自动推送巩固。`
      : '每一次努力回想都在重塑神经连接，浏览下方薄弱卡片可大幅提升下次保留率。';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#07120E]/84 px-4 py-6 overflow-y-auto"
    >
      <div className="animate-modal-reveal card-paper w-full max-w-[540px] rounded-2xl border border-[#DFD3BA] shadow-[0_28px_70px_rgba(0,0,0,0.65)] p-7 sm:p-8 text-[#1C2421]">
        <div className="flex items-center justify-between text-xs text-[#6B665A]">
          <span>
            {DECK_METADATA[snapshot.deck].name} ·{' '}
            {snapshot.mode === 'spaced' ? '科学巩固流' : '面试模拟挑战'}
          </span>
          {snapshot.isNewBest && snapshot.score > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#9C6C24]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>刷新最高分</span>
            </span>
          )}
        </div>

        <h2
          id="gameover-modal-title"
          className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#1C2421]"
        >
          {heading}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#6B665A]">
          {subline}
        </p>

        {/* Scientific 3-column memory metrics */}
        <div className="mt-5 grid grid-cols-3 border-y border-[#E2D6BE] py-4 text-center">
          <div>
            <div className="text-xs text-[#736C5F]">真实滞后保留率</div>
            <div className="mt-1 font-data text-xl sm:text-2xl font-bold text-[#184E3B]">
              {snapshot.delayedAccuracy !== null
                ? `${snapshot.delayedAccuracy}%`
                : `${snapshot.overallAccuracy}%`}
            </div>
            <div className="font-data text-[11px] text-[#7D7669]">
              {snapshot.delayedRecalls > 0
                ? `隔4+张共 ${snapshot.delayedRecalls} 次`
                : `总计 ${snapshot.totalRecalls} 次回忆`}
            </div>
          </div>

          <div className="border-x border-[#E2D6BE]">
            <div className="text-xs text-[#736C5F]">已内化 / 跨度</div>
            <div className="mt-1 font-data text-xl sm:text-2xl font-bold text-[#1C2421]">
              {snapshot.masteredCount} 题
            </div>
            <div className="font-data text-[11px] text-[#7D7669]">
              最大隔 {snapshot.maxLagRemembered} 张
            </div>
          </div>

          <div>
            <div className="text-xs text-[#736C5F]">平均回忆耗时</div>
            <div className="mt-1 font-data text-xl sm:text-2xl font-bold text-[#1C2421]">
              {snapshot.avgLatencySec !== null ? `${snapshot.avgLatencySec}s` : '—'}
            </div>
            <div className="font-data text-[11px] text-[#7D7669]">
              得分 {snapshot.score}
            </div>
          </div>
        </div>

        {snapshot.honestCorrections > 0 && (
          <p className="mt-3 text-xs text-[#5A5448]">
            本次诚实纠错 <strong className="font-data text-[#184E3B]">{snapshot.honestCorrections}</strong> 次——及时戳破「以为懂了」的错觉，面试才能真正讲得清楚。
          </p>
        )}

        {/* Weak Cards Review Sheet with Technical Takeaways */}
        {snapshot.weakCards.length > 0 && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-medium text-[#5A5448] mb-2">
              <span>薄弱知识点复盘（共 {snapshot.weakCards.length} 题）</span>
              <span className="text-[#877F70]">过一遍要点加深印象</span>
            </div>
            <ul className="max-h-[210px] overflow-y-auto divide-y divide-[#E7DEC9] rounded-xl border border-[#E2D6BE] bg-[#F5EFE0]/70 px-4">
              {snapshot.weakCards.map((card) => {
                const ink = card.inkTone ? INK_TONE_META[card.inkTone] : null;
                return (
                  <li key={card.id} className="py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-bold text-[#1C2421]">
                        {card.cueTitle}
                      </span>
                      <span className="text-[11px] text-[#7D7669] whitespace-nowrap shrink-0">
                        {card.topicTag}
                      </span>
                    </div>
                    <div
                      className="mt-1 text-xs font-semibold"
                      style={{ color: ink?.hex ?? '#184E3B' }}
                    >
                      {card.answerMain}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#6E675A]">
                      {card.answerDetail}
                    </p>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="flex-1 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#184E3B] hover:bg-[#1F614A] text-[#FBF7EE] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>再来一轮</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="min-h-[48px] px-5 py-3 rounded-xl border border-[#D4C7AC] text-[#4C473C] hover:bg-[#EFE7D6] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            返回主界面
          </button>
        </div>
      </div>
    </div>
  );
}
