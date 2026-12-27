import React, { useMemo, useState } from 'react';
import { Check, Languages, Trash2 } from 'lucide-react';
import { Channel } from '../types';
import { hasArabicText } from '../utils/arabizer';
import { findDuplicateChannels } from '../utils/sorting';

interface AuditViewProps {
  channels: Channel[];
  onRemoveDuplicates: (mode: 'signal' | 'name') => void;
  onRemoveRadio: () => void;
  onRemoveEncrypted: () => void;
  onRemoveSkipped: () => void;
  onGoToArabize: () => void;
}

export const AuditView: React.FC<AuditViewProps> = ({
  channels,
  onRemoveDuplicates,
  onRemoveRadio,
  onRemoveEncrypted,
  onRemoveSkipped,
  onGoToArabize,
}) => {
  const [dupMode, setDupMode] = useState<'signal' | 'name'>('signal');

  const signalDups = useMemo(
    () => findDuplicateChannels(channels, 'signal'),
    [channels]
  );
  const nameDups = useMemo(
    () => findDuplicateChannels(channels, 'name'),
    [channels]
  );
  const activeDups = dupMode === 'signal' ? signalDups : nameDups;

  const unArabized = useMemo(
    () => channels.filter((c) => !hasArabicText(c.name)).length,
    [channels]
  );
  const radioCount = useMemo(
    () => channels.filter((c) => c.serviceType === 'RADIO').length,
    [channels]
  );
  const encryptedCount = useMemo(
    () => channels.filter((c) => c.encrypted).length,
    [channels]
  );
  const skippedCount = useMemo(
    () => channels.filter((c) => c.skipped).length,
    [channels]
  );

  return (
    <div className="space-y-4">
      {/* Quick cleanup cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">قنوات غير معرّبة</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
              {unArabized}
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToArabize}
            disabled={unArabized === 0}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5AE5] px-3 text-xs font-medium text-white disabled:opacity-35 cursor-pointer"
          >
            <Languages className="h-3.5 w-3.5" />
            <span>فتح التعريب</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">قنوات الراديو</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
              {radioCount}
            </div>
          </div>
          <button
            type="button"
            onClick={onRemoveRadio}
            disabled={radioCount === 0}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>حذف الراديو</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">قنوات مشفرة</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
              {encryptedCount}
            </div>
          </div>
          <button
            type="button"
            onClick={onRemoveEncrypted}
            disabled={encryptedCount === 0}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>حذف المشفر</span>
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">قنوات متخطاة (Skip)</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
              {skippedCount}
            </div>
          </div>
          <button
            type="button"
            onClick={onRemoveSkipped}
            disabled={skippedCount === 0}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 disabled:opacity-35 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>حذف المتخطى</span>
          </button>
        </div>
      </div>

      {/* Duplicate finder */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              فحص القنوات المكررة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              مقارنة حسب الإشارة (التردد + الاستقطاب + SID) أو حسب اسم القناة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setDupMode('signal')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  dupMode === 'signal'
                    ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                بالإشارة ({signalDups.length})
              </button>
              <button
                type="button"
                onClick={() => setDupMode('name')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  dupMode === 'name'
                    ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                بالاسم ({nameDups.length})
              </button>
            </div>
            <button
              type="button"
              disabled={activeDups.length === 0}
              onClick={() => onRemoveDuplicates(dupMode)}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-35 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>حذف المكرر</span>
            </button>
          </div>
        </div>

        {activeDups.length === 0 ? (
          <div className="p-8 text-center">
            <Check className="h-7 w-7 mx-auto text-emerald-600 dark:text-emerald-400" />
            <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              ممتاز — لا توجد قنوات مكررة في الملف الحالي.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {activeDups.map((g) => (
              <div key={g.key} className="p-4 space-y-1.5">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {g.label} · {g.channels.length} نسخ
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  {g.channels.map((ch) => (
                    <span key={ch.id} className="font-mono tabular-nums">
                      #{ch.number} {ch.name} ({ch.frequency} {ch.polarity})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
