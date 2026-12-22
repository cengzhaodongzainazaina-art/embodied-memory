import { X } from 'lucide-react';

interface ScienceModalProps {
  onClose: () => void;
}

const PRINCIPLES = [
  {
    index: '01',
    title: '渐进间隔检索（Lag 2 → 5 → 10 + 跨日记忆库）',
    body: '看一眼马上回忆只能测到 3 秒短期缓存。每张牌必须依次通过隔 2 张、隔 5 张、隔 10 张干扰牌的三阶提取，才算真正内化，并自动进入 1 天 → 3 天 → 7 天的跨日复习库。',
  },
  {
    index: '02',
    title: '短期缓存清空（Brown-Peterson 抗干扰）',
    body: '刚背完新牌时插入 4 秒默念倒数，打断语音回路复述，迫使大脑从海马体深层提取而非靠嘴边回声作弊，显著提升长期留存。',
  },
  {
    index: '03',
    title: '防「能力错觉」核对与遗忘重编码',
    body: '无需点选答案，但点「我记得」后牌面会立刻翻转供你核对；若发现其实记偏了，可一键改判「其实记错了」。凡遗忘的牌都会停留让你重新画面编码，而非一闪而过。',
  },
  {
    index: '04',
    title: '具身工程全链路、反向检索与排障实战',
    body: '内容紧扣具身智能数据工程师岗位：从 MCAP 录包、时间戳对齐、LeRobot/RLDS 格式转换，到手眼标定、SE(3)/Rot6D、ACT/VLA 训练与真机排障；第三阶自动翻转题面反向考术语，慢而吃力的薄弱点会自动缩短下次间隔。',
  },
];

export function ScienceModal({ onClose }: ScienceModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="science-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07120E]/84 px-4 py-6 overflow-y-auto"
    >
      <div className="animate-modal-reveal card-paper w-full max-w-[560px] rounded-2xl border border-[#DFD3BA] shadow-[0_28px_70px_rgba(0,0,0,0.65)] p-7 sm:p-8 text-[#1C2421]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#756E60]">认知科学训练机制</p>
            <h2
              id="science-modal-title"
              className="mt-1 font-display text-2xl font-bold text-[#1C2421]"
            >
              为什么这样练才真正长记性
            </h2>
          </div>
          <button
            type="button"
            aria-label="关闭训练原理说明"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DDD1B9] text-[#5C564A] hover:bg-[#EFE7D6] hover:text-[#1C2421] transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ol className="mt-5 divide-y divide-[#E4D9C2]">
          {PRINCIPLES.map((item) => (
            <li key={item.index} className="py-3.5 first:pt-1 last:pb-1">
              <div className="flex items-baseline gap-2.5">
                <span className="font-data text-xs font-bold text-[#9C6C24]">
                  {item.index}.
                </span>
                <h3 className="text-sm font-bold text-[#1C2421]">
                  {item.title}
                </h3>
              </div>
              <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#5C564A]">
                {item.body}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#184E3B] hover:bg-[#1F614A] text-[#FBF7EE] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            明白了，开始训练
          </button>
        </div>
      </div>
    </div>
  );
}
