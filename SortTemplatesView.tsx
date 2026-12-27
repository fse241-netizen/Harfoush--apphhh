import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  GripVertical,
  Hash,
} from 'lucide-react';
import { CATEGORY_MAP, SORT_TEMPLATES } from '../data/presets';
import { CategoryId, Channel } from '../types';
import { ARABIC_ALPHABET, getArabicInitialLetter } from '../utils/arabicShaper';

interface SortTemplatesViewProps {
  channels: Channel[];
  categoryOrder: CategoryId[];
  onUpdateCategoryOrder: (order: CategoryId[]) => void;
  onApplyCategorySort: (order: CategoryId[], within: 'keep' | 'alpha' | 'hd_first') => void;
  onSortAlpha: (dir: 'asc' | 'desc', ignoreAlPrefix: boolean) => void;
  onSortByFreq: () => void;
  onSortHdFirst: () => void;
  onRenumber: (startAt: number) => void;
}

export const SortTemplatesView: React.FC<SortTemplatesViewProps> = ({
  channels,
  categoryOrder,
  onUpdateCategoryOrder,
  onApplyCategorySort,
  onSortAlpha,
  onSortByFreq,
  onSortHdFirst,
  onRenumber,
}) => {
  const [withinGroup, setWithinGroup] = useState<'keep' | 'alpha' | 'hd_first'>('hd_first');
  const [ignoreAl, setIgnoreAl] = useState(true);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [startNum, setStartNum] = useState(1);

  const countByCat = useMemo(() => {
    const map = new Map<CategoryId, number>();
    channels.forEach((ch) => map.set(ch.category, (map.get(ch.category) ?? 0) + 1));
    return map;
  }, [channels]);

  const letterCounts = useMemo(() => {
    const map = new Map<string, number>();
    channels.forEach((ch) => {
      const l = getArabicInitialLetter(ch.name, ignoreAl);
      map.set(l, (map.get(l) ?? 0) + 1);
    });
    return map;
  }, [channels, ignoreAl]);

  const moveCategory = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= categoryOrder.length) return;
    const next = [...categoryOrder];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onUpdateCategoryOrder(next);
  };

  const handleDropCat = (toIdx: number) => {
    if (dragIdx === null || dragIdx === toIdx) return;
    const next = [...categoryOrder];
    const [item] = next.splice(dragIdx, 1);
    next.splice(toIdx, 0, item);
    onUpdateCategoryOrder(next);
    setDragIdx(null);
  };

  return (
    <div className="space-y-5">
      {/* Ready templates */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          قوالب ترتيب جاهزة لريسفرات صن بلس
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SORT_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {tpl.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {tpl.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateCategoryOrder(tpl.order.slice());
                    onApplyCategorySort(tpl.order, withinGroup);
                  }}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5AE5] px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#0D4EC7] transition-colors cursor-pointer"
                >
                  <ArrowUpDown className="h-4 w-4" />
                  <span>تطبيق الترتيب</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateCategoryOrder(tpl.order.slice())}
                  className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  تحميل للمعاينة
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Quick sorts & Smart Arabic Alphabet Order */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            ترتيب الحروف العربية وإعادة الترقيم
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={ignoreAl}
              onChange={(e) => setIgnoreAl(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0F5AE5]"
            />
            <span>تجاهل «الـ» عند الترتيب (الجزيرة تحت حرف ج)</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSortAlpha('asc', ignoreAl)}
            className="min-h-[42px] rounded-lg bg-[#0F5AE5] px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#0D4EC7] cursor-pointer"
          >
            ترتيب عربي (أ ← ي)
          </button>
          <button
            type="button"
            onClick={() => onSortAlpha('desc', ignoreAl)}
            className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            ترتيب عربي (ي ← أ)
          </button>
          <button
            type="button"
            onClick={onSortHdFirst}
            className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            HD أولاً ثم SD
          </button>
          <button
            type="button"
            onClick={onSortByFreq}
            className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            حسب التردد
          </button>

          <div className="flex items-center gap-1.5 mr-auto">
            <span className="text-xs text-slate-500 dark:text-slate-400">بدء الترقيم من</span>
            <input
              type="number"
              min={1}
              value={startNum}
              onChange={(e) => setStartNum(Math.max(1, Number(e.target.value) || 1))}
              className="w-16 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => onRenumber(startNum)}
              className="min-h-[42px] inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 text-xs font-medium cursor-pointer"
            >
              <Hash className="h-3.5 w-3.5" />
              <span>ترقيم</span>
            </button>
          </div>
        </div>

        {/* Arabic alphabet distribution overview */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">
            توزيع القنوات حسب الحروف العربية:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ARABIC_ALPHABET.map((letter) => {
              const cnt = letterCounts.get(letter) ?? 0;
              if (cnt === 0) return null;
              return (
                <span
                  key={letter}
                  className="text-xs text-slate-700 dark:text-slate-300 font-medium px-1.5 py-0.5"
                >
                  {letter} <span className="font-mono tabular-nums text-slate-400">({cnt})</span>
                </span>
              );
            })}
            {(letterCounts.get('A-Z') ?? 0) > 0 && (
              <span className="text-xs text-slate-500 dark:text-slate-400 px-1.5 py-0.5">
                إنجليزي <span className="font-mono tabular-nums">({letterCounts.get('A-Z')})</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Custom drag-and-drop category order */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              ترتيب التصنيفات المخصص
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              رتّب الباقات بالسحب أو بالأسهم ثم اضغط تطبيق على قائمة القنوات.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={withinGroup}
              onChange={(e) => setWithinGroup(e.target.value as 'keep' | 'alpha' | 'hd_first')}
              className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs text-slate-800 dark:text-slate-200"
            >
              <option value="hd_first">داخل الباقة: HD أولاً</option>
              <option value="alpha">داخل الباقة: أبجدي</option>
              <option value="keep">داخل الباقة: الترتيب الحالي</option>
            </select>
            <button
              type="button"
              onClick={() => onApplyCategorySort(categoryOrder, withinGroup)}
              className="min-h-[40px] rounded-lg bg-[#0F5AE5] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
            >
              تطبيق الترتيب
            </button>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {categoryOrder.map((catId, idx) => {
            const meta = CATEGORY_MAP[catId];
            const count = countByCat.get(catId) ?? 0;
            return (
              <div
                key={catId}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropCat(idx)}
                onDragEnd={() => setDragIdx(null)}
                className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <GripVertical className="h-4 w-4 text-slate-400 cursor-grab shrink-0" />
                  <span className="font-mono tabular-nums text-xs text-slate-400 w-5">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                    {meta?.label ?? catId}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    · {count} قناة
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCategory(idx, -1)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    aria-label="لأعلى"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categoryOrder.length - 1}
                    onClick={() => moveCategory(idx, 1)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                    aria-label="لأسفل"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
