import { useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import type { BufferClearPrompt } from '../game/types';

interface BufferClearCardProps {
  prompt: BufferClearPrompt;
  onComplete: () => void;
}

const BUFFER_DURATION_MS = 4000;

export function BufferClearCard({ prompt, onComplete }: BufferClearCardProps) {
  const [remainingMs, setRemainingMs] = useState(BUFFER_DURATION_MS);

  useEffect(() => {
    const started = performance.now();
    const interval = window.setInterval(() => {
      const elapsed = performance.now() - started;
      const left = Math.max(0, BUFFER_DURATION_MS - elapsed);
      setRemainingMs(left);
      if (left <= 0) {
        window.clearInterval(interval);
        onComplete();
      }
    }, 60);
    return () => window.clearInterval(interval);
  }, [prompt.startNumber, onComplete]);

  const progressPct = Math.min(
    100,
    Math.max(0, ((BUFFER_DURATION_MS - remainingMs) / BUFFER_DURATION_MS) * 100)
  );
  const secondsLeft = Math.ceil(remainingMs / 1000);

  return (
    <div
      className="animate-modal-reveal w-full max-w-[440px] mx-auto"
      data-testid="buffer-clear-card"
    >
      <div className="rounded-2xl bg-[#10241D]/95 border border-[#C8A96B]/45 shadow-[0_24px_54px_rgba(4,12,9,0.55)] p-7 sm:p-9 text-[#FBF7EE]">
        <div className="flex items-center justify-between text-xs text-[#B8C4BC]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#E2C585]">
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>短期缓存清空 · Brown-Peterson 干扰</span>
          </span>
          <span className="font-data text-[#D6CEBC]">{secondsLeft}s</span>
        </div>

        <div className="my-7 text-center">
          <p className="text-xs text-[#A9B5AC] mb-3">
            请在心里轻声倒数以下数字（不用点击）
          </p>
          <div className="font-data text-2xl sm:text-3xl font-bold tracking-[0.06em] text-[#FBF7EE]">
            {prompt.sequenceText}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#B6C2BA]">
            {prompt.instruction}
          </p>
        </div>

        {/* Smooth 4-second progress bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C382E]">
          <div
            className="h-full bg-[#C8A96B] transition-transform duration-75 origin-left"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onComplete}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#345649] text-xs font-medium text-[#D6CEBC] hover:border-[#C8A96B]/70 hover:text-[#FBF7EE] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>已清空缓存，立即回忆</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
