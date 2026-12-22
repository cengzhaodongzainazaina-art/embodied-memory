import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import {
  ADVANCED_DECK_IDS,
  CORE_DECK_IDS,
  DECK_METADATA,
  INK_TONE_META,
  TOTAL_CARD_COUNT,
} from '../game/decks';
import type { DeckType, GameMode, PlayerStats } from '../game/types';
import { TitleCrest } from './Emblems';

interface TitleScreenProps {
  selectedDeck: DeckType;
  selectedMode: GameMode;
  bufferClearEnabled: boolean;
  stats: PlayerStats;
  vaultSummary: { totalVaulted: number; dueNow: number };
  onSelectDeck: (deck: DeckType) => void;
  onSelectMode: (mode: GameMode) => void;
  onToggleBufferClear: () => void;
  onOpenScience: () => void;
  onStart: () => void;
}

export function TitleScreen({
  selectedDeck,
  selectedMode,
  bufferClearEnabled,
  stats,
  vaultSummary,
  onSelectDeck,
  onSelectMode,
  onToggleBufferClear,
  onOpenScience,
  onStart,
}: TitleScreenProps) {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const deckInfo = DECK_METADATA[selectedDeck];
  const preview = deckInfo.previewCard;
  const inkMeta = preview.inkTone ? INK_TONE_META[preview.inkTone] : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: ny * -8, y: nx * 10 });
  };

  return (
    <div className="relative z-10 flex min-h-screen w-full flex-col justify-between px-6 py-8 sm:px-12 lg:px-24 lg:py-12">
      {/* Main asymmetric two-column focal stage */}
      <div className="mx-auto my-auto grid w-full max-w-[1140px] grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12 pt-6 lg:pt-8">
        {/* Left Zone: Title Lockup, Embodied Curriculum Decks & Mode Controls */}
        <div className="lg:col-span-7 flex flex-col items-start lg:pl-10">
          <TitleCrest />

          <p className="mt-4 max-w-[40ch] text-base leading-relaxed text-[#E2DBC9]">
            {TOTAL_CARD_COUNT} 张具身数据实战牌，从入门管线到二面架构与手写题。脑中答出要点后点
            <span className="font-semibold text-[#8AE4BD]">「我记得」</span>
            或
            <span className="font-semibold text-[#F4A599]">「不记得」</span>
            ，渐进间隔真内化。
          </p>

          {/* Embodied AI Curriculum Deck Selector (2 Tiers × 4 Modules = 128 Cards) */}
          <div className="mt-5 w-full max-w-[580px]">
            <div className="flex items-center justify-between gap-3 mb-2">
              <span className="text-xs font-medium tracking-wider text-[#B6AD97]">
                第一阶 · 核心基础与实务
              </span>
              <span className="text-[11px] text-[#9EA99F] whitespace-nowrap shrink-0">
                4 模块 · 64 题
              </span>
            </div>
            <div
              role="group"
              aria-label="核心基础与实务模块"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {CORE_DECK_IDS.map((deckKey) => {
                const active = selectedDeck === deckKey;
                return (
                  <button
                    key={deckKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectDeck(deckKey)}
                    className={`min-h-[42px] px-2 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2C585] ${
                      active
                        ? 'bg-[#FBF7EE] text-[#152821] shadow-[0_6px_18px_rgba(0,0,0,0.28)] font-semibold'
                        : 'bg-[#12261F]/90 text-[#D6CEBC] border border-[#2C4A3F] hover:border-[#C8A96B]/60 hover:text-[#FBF7EE]'
                    }`}
                  >
                    {DECK_METADATA[deckKey].name}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-3 mt-3 mb-2">
              <span className="text-xs font-medium tracking-wider text-[#E2C585]">
                第二阶 · 工程深水与面试实战
              </span>
              <span className="text-[11px] text-[#9EA99F] whitespace-nowrap shrink-0">
                高阶 4 模块 · 64 题
              </span>
            </div>
            <div
              role="group"
              aria-label="工程深水与面试实战模块"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {ADVANCED_DECK_IDS.map((deckKey) => {
                const active = selectedDeck === deckKey;
                return (
                  <button
                    key={deckKey}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectDeck(deckKey)}
                    className={`min-h-[42px] px-2 py-2 rounded-xl text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2C585] ${
                      active
                        ? 'bg-[#FBF7EE] text-[#152821] shadow-[0_6px_18px_rgba(0,0,0,0.28)] font-semibold'
                        : 'bg-[#12261F]/90 text-[#D6CEBC] border border-[#2C4A3F] hover:border-[#C8A96B]/60 hover:text-[#FBF7EE]'
                    }`}
                  >
                    {DECK_METADATA[deckKey].name}
                  </button>
                );
              })}
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#AFA794]">
              <span className="text-[#D6CEBC] font-medium">{deckInfo.methodTag}</span>
              <span aria-hidden="true"> · </span>
              <span>{deckInfo.shortDesc}</span>
            </p>
          </div>

          {/* Mode Selector + Buffer Clear Toggle */}
          <div className="mt-5 w-full max-w-[580px]">
            <span className="block text-xs font-medium tracking-wider text-[#B6AD97] mb-2">
              训练方案
            </span>
            <div
              role="group"
              aria-label="训练方案"
              className="grid grid-cols-2 gap-2.5"
            >
              <button
                type="button"
                aria-pressed={selectedMode === 'spaced'}
                onClick={() => onSelectMode('spaced')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2C585] ${
                  selectedMode === 'spaced'
                    ? 'bg-[#1B3A2E] text-[#FBF7EE] border border-[#C8A96B]'
                    : 'bg-[#12261F]/90 text-[#C8C0AE] border border-[#2C4A3F] hover:border-[#C8A96B]/50'
                }`}
              >
                <span className="block text-sm font-semibold whitespace-nowrap">
                  科学巩固流
                </span>
                <span className="block text-xs text-[#B3AA96] mt-0.5">
                  三阶间隔巩固 · 跨日记忆库
                </span>
              </button>

              <button
                type="button"
                aria-pressed={selectedMode === 'challenge'}
                onClick={() => onSelectMode('challenge')}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl text-left transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E2C585] ${
                  selectedMode === 'challenge'
                    ? 'bg-[#1B3A2E] text-[#FBF7EE] border border-[#C8A96B]'
                    : 'bg-[#12261F]/90 text-[#C8C0AE] border border-[#2C4A3F] hover:border-[#C8A96B]/50'
                }`}
              >
                <span className="block text-sm font-semibold whitespace-nowrap">
                  面试模拟挑战
                </span>
                <span className="block text-xs text-[#B3AA96] mt-0.5">
                  3 枚专注印 · 内化 8 题通关
                </span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={bufferClearEnabled}
                onClick={onToggleBufferClear}
                className="inline-flex items-center gap-2.5 py-1.5 text-xs text-[#D4CCBA] hover:text-[#FBF7EE] transition-colors cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    bufferClearEnabled ? 'bg-[#C8A96B]' : 'bg-[#284439]'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-[#11231C] transition-transform ${
                      bufferClearEnabled ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </span>
                <span>开启 4 秒短期缓存清空（防短期复述作弊）</span>
              </button>

              <button
                type="button"
                onClick={onOpenScience}
                className="inline-flex items-center gap-1.5 py-1.5 text-xs font-medium text-[#E2C585] hover:text-[#F5DFAC] underline underline-offset-4 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>训练原理</span>
              </button>
            </div>
          </div>

          {/* Primary Start Action & Quiet Personal Stats */}
          <div className="mt-7 flex flex-wrap items-center gap-6">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-8 py-3.5 rounded-xl bg-[#C8A96B] hover:bg-[#D6BA7E] active:scale-[0.99] text-[#14231D] text-base font-bold tracking-wide shadow-[0_12px_28px_rgba(0,0,0,0.35)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FBF7EE]"
            >
              <span>
                {vaultSummary.dueNow > 0
                  ? `开始复习（${vaultSummary.dueNow} 题到期）`
                  : '开始学习训练'}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            {(stats.totalMastered > 0 || vaultSummary.totalVaulted > 0) && (
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#C4BBA6] tabular-nums">
                <span>
                  累计内化{' '}
                  <strong className="font-data text-[#FBF7EE]">
                    {stats.totalMastered}
                  </strong>{' '}
                  题
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  最长抗干扰跨度{' '}
                  <strong className="font-data text-[#FBF7EE]">
                    {stats.bestMaxLag}
                  </strong>{' '}
                  张
                </span>
                {vaultSummary.totalVaulted > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      记忆库{' '}
                      <strong className="font-data text-[#E2C585]">
                        {vaultSummary.totalVaulted}
                      </strong>{' '}
                      题
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Interactive Tactile Sample Concept Card */}
        <div
          className="hidden lg:flex lg:col-span-5 items-center justify-center py-6"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTilt({ x: 0, y: 0 })}
        >
          <div
            className="relative w-[356px] h-[412px] transition-transform duration-200 ease-out"
            style={{
              transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl bg-[#EAE1CD] border border-[#C9BEA6] shadow-xl"
              style={{ transform: 'rotate(-6deg) translate(-14px, 8px)' }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-2xl bg-[#F3ECDC] border border-[#D4C9B2] shadow-xl"
              style={{ transform: 'rotate(4.5deg) translate(12px, 4px)' }}
            />

            <div className="card-paper relative h-full w-full rounded-2xl border border-[#DFD3BA] shadow-[0_26px_60px_rgba(4,12,9,0.58)] p-7 flex flex-col justify-between text-[#1C2421]">
              <div className="flex items-center justify-between gap-2 text-xs text-[#6B665A]">
                <span className="font-medium text-[#47433A] truncate">
                  {preview.categoryLabel} · {preview.topicTag}
                </span>
                <span className="font-data whitespace-nowrap shrink-0">
                  Lag 2·5·10
                </span>
              </div>

              <div className="flex flex-col items-center text-center my-3">
                <div className="font-display text-2xl font-bold leading-snug text-[#1C2421] text-balance">
                  {preview.cueTitle}
                </div>

                <div className="my-4 h-px w-20 bg-[#D8CCB4]" />

                <div
                  className="text-lg font-bold leading-snug text-balance"
                  style={{ color: inkMeta?.hex ?? '#184E3B' }}
                >
                  {preview.answerMain}
                </div>

                <p className="mt-3.5 text-xs leading-relaxed text-[#5E584B]">
                  {preview.answerDetail}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E6DCC7] flex items-center justify-between text-xs">
                <span className="text-[#9E3326] font-medium">← 不记得</span>
                <span className="text-[#8C8371]">核对后确认</span>
                <span className="text-[#18684B] font-medium">我记得 →</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Safe Margin */}
      <div className="mx-auto mt-8 w-full max-w-[1140px] lg:pl-10 text-center lg:text-left">
        <p className="hidden sm:block text-xs text-[#9EA99F] tracking-wide">
          Enter 开始 · ← / F 不记得或改判 · → / J 我记得 · Space 翻面核对 · P 暂停
        </p>
        <p className="sm:hidden text-xs text-[#9EA99F] tracking-wide">
          轻点按钮或左右滑动判定 · 记错可一键改判
        </p>
      </div>
    </div>
  );
}
