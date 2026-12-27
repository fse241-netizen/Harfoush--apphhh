import React, { useMemo, useState } from 'react';
import { Check, Languages, Plus, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  ArabizeMode,
  ArabizeOptions,
  Channel,
  DictRule,
} from '../types';
import { generateArabizeSuggestions } from '../utils/arabizer';
import {
  DEFAULT_FORMAT_OPTIONS,
  FormatOptions,
  previewFormattedChannels,
} from '../utils/formatter';

interface ArabizerViewProps {
  channels: Channel[];
  customDictionary: DictRule[];
  options: ArabizeOptions;
  onUpdateOptions: (next: ArabizeOptions) => void;
  onAddRule: (rule: DictRule) => void;
  onDeleteRule: (id: string) => void;
  onApplyMappings: (updates: Array<{ channelId: string; name: string }>) => void;
  onRestoreAllEnglish: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  custom: 'قاعدتك المخصصة',
  dictionary: 'قاموس القنوات',
  smart: 'تحويل ذكي',
  phonetic: 'نطق صوتي',
  unchanged: 'بدون تغيير',
};

export const ArabizerView: React.FC<ArabizerViewProps> = ({
  channels,
  customDictionary,
  options,
  onUpdateOptions,
  onAddRule,
  onDeleteRule,
  onApplyMappings,
  onRestoreAllEnglish,
}) => {
  const [subTab, setSubTab] = useState<'preview' | 'format' | 'dictionary'>('preview');
  const [showChangedOnly, setShowChangedOnly] = useState(true);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [editedText, setEditedText] = useState<Record<string, string>>({});
  const [formatOpts, setFormatOpts] = useState<FormatOptions>(DEFAULT_FORMAT_OPTIONS);

  // Custom rule form state
  const [ruleFrom, setRuleFrom] = useState('');
  const [ruleTo, setRuleTo] = useState('');
  const [ruleExact, setRuleExact] = useState(false);

  const suggestions = useMemo(
    () => generateArabizeSuggestions(channels, customDictionary, options),
    [channels, customDictionary, options]
  );

  const rows = useMemo(() => {
    return suggestions.filter((s) => (showChangedOnly ? s.source !== 'unchanged' : true));
  }, [suggestions, showChangedOnly]);

  const changedCount = useMemo(
    () => suggestions.filter((s) => s.source !== 'unchanged').length,
    [suggestions]
  );

  const formatPreview = useMemo(
    () => previewFormattedChannels(channels, formatOpts),
    [channels, formatOpts]
  );

  const formatChangedRows = useMemo(
    () => formatPreview.filter((r) => r.changed),
    [formatPreview]
  );

  const handleApplyFormat = () => {
    if (formatChangedRows.length === 0) return;
    onApplyMappings(
      formatChangedRows.map((r) => ({ channelId: r.channelId, name: r.after }))
    );
  };

  const getChecked = (id: string, defaultVal: boolean) =>
    overrides[id] !== undefined ? overrides[id] : defaultVal;

  const selectedToApply = useMemo(() => {
    return suggestions
      .filter((s) => s.source !== 'unchanged' && getChecked(s.channelId, s.selected))
      .map((s) => ({
        channelId: s.channelId,
        name: (editedText[s.channelId] ?? s.suggestedName).trim(),
      }))
      .filter((u) => u.name.length > 0);
  }, [suggestions, overrides, editedText]);

  const handleApply = () => {
    if (selectedToApply.length === 0) return;
    onApplyMappings(selectedToApply);
    setOverrides({});
    setEditedText({});
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleFrom.trim() || !ruleTo.trim()) return;
    onAddRule({
      id: `rule-${Date.now()}`,
      from: ruleFrom.trim(),
      to: ruleTo.trim(),
      exact: ruleExact,
    });
    setRuleFrom('');
    setRuleTo('');
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation segmented bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
          <button
            type="button"
            onClick={() => setSubTab('preview')}
            className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === 'preview'
                ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            التعريب ({changedCount})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('format')}
            className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === 'format'
                ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            تنسيق الأسماء ({formatChangedRows.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('dictionary')}
            className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              subTab === 'dictionary'
                ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            القاموس ({customDictionary.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onRestoreAllEnglish}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-3 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" />
          <span>استعادة الأسماء الإنجليزية</span>
        </button>
      </div>

      {subTab === 'preview' ? (
        <>
          {/* Arabize Settings Card */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  طريقة التعريب
                </span>
                <select
                  value={options.mode}
                  onChange={(e) =>
                    onUpdateOptions({ ...options, mode: e.target.value as ArabizeMode })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="smart">تعريب ذكي كامل (قاموس + تحويل الكلمات)</option>
                  <option value="dictionary_only">القاموس فقط (الأسماء المؤكدة فقط)</option>
                  <option value="phonetic">تحويل لفظي صوتي</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  الحد الأقصى لطول الاسم (للريسفر)
                </span>
                <select
                  value={options.maxLength}
                  onChange={(e) =>
                    onUpdateOptions({ ...options, maxLength: Number(e.target.value) })
                  }
                  className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value={16}>16 حرف (فلاشات قديمة)</option>
                  <option value={20}>20 حرف (1506T / 4MB)</option>
                  <option value={24}>24 حرف (1506TV / 2507)</option>
                  <option value={32}>32 حرف (مفتوح)</option>
                </select>
              </label>

              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={handleApply}
                  disabled={selectedToApply.length === 0}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-sm font-semibold text-white hover:bg-[#0D4EC7] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Languages className="h-4 w-4" />
                  <span>
                    تطبيق التعريب ({selectedToApply.length} قناة)
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.keepQualityTag}
                  onChange={(e) =>
                    onUpdateOptions({ ...options, keepQualityTag: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>الاحتفاظ بكلمة HD / 4K</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.removeTvSuffix}
                  onChange={(e) =>
                    onUpdateOptions({ ...options, removeTvSuffix: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>إزالة كلمة TV الزائدة</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.skipAlreadyArabic}
                  onChange={(e) =>
                    onUpdateOptions({ ...options, skipAlreadyArabic: e.target.checked })
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>تخطي القنوات المعرّبة مسبقاً</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showChangedOnly}
                  onChange={(e) => setShowChangedOnly(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>إظهار المتغيّرة فقط</span>
              </label>
            </div>
          </div>

          {/* Preview List */}
          {rows.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-10 text-center">
              <Check className="h-8 w-8 mx-auto text-emerald-600 dark:text-emerald-400" />
              <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                جميع القنوات معرّبة بالفعل وفق الإعدادات الحالية.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                يمكنك إلغاء خيار "إظهار المتغيّرة فقط" أو إضافة قواعد جديدة في القاموس المخصص.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#0F1620] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>مراجعة قبل التطبيق (يمكنك تعديل أي اسم مقترح)</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      rows.forEach((r) => {
                        if (r.source !== 'unchanged') next[r.channelId] = true;
                      });
                      setOverrides(next);
                    }}
                    className="hover:text-[#0F5AE5] cursor-pointer"
                  >
                    تحديد الكل
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next: Record<string, boolean> = {};
                      rows.forEach((r) => {
                        next[r.channelId] = false;
                      });
                      setOverrides(next);
                    }}
                    className="hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    إلغاء الكل
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[60vh] overflow-y-auto studio-scroll">
                {rows.map((s) => {
                  const checked = getChecked(s.channelId, s.selected);
                  const val = editedText[s.channelId] ?? s.suggestedName;
                  return (
                    <div
                      key={s.channelId}
                      className="p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4"
                    >
                      <label className="flex items-center gap-3 min-w-0 sm:w-[40%] cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={s.source === 'unchanged'}
                          checked={s.source !== 'unchanged' && checked}
                          onChange={(e) =>
                            setOverrides((prev) => ({
                              ...prev,
                              [s.channelId]: e.target.checked,
                            }))
                          }
                          className="h-4.5 w-4.5 rounded accent-[#0F5AE5] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs text-slate-400 dark:text-slate-500">
                            {SOURCE_LABELS[s.source]}
                          </div>
                          <div
                            dir="ltr"
                            className="text-sm font-medium text-slate-800 dark:text-slate-200 text-right truncate"
                          >
                            {s.originalName}
                          </div>
                        </div>
                      </label>

                      <div className="flex-1 sm:max-w-[420px]">
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            setEditedText((prev) => ({
                              ...prev,
                              [s.channelId]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-medium text-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="hidden sm:block text-xs font-mono tabular-nums text-slate-400 shrink-0 w-16 text-left">
                        {val.length} حرف
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      ) : subTab === 'format' ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  معالجة كلمة HD / SD / 4K
                </span>
                <select
                  value={formatOpts.qualityAction}
                  onChange={(e) =>
                    setFormatOpts((p) => ({
                      ...p,
                      qualityAction: e.target.value as FormatOptions['qualityAction'],
                    }))
                  }
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="uppercase">توحيد بحروف كبيرة (HD)</option>
                  <option value="remove">حذفها من الاسم</option>
                  <option value="keep">تركها كما هي</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  قص الاسم حسب سعة الفلاشة
                </span>
                <select
                  value={formatOpts.maxLength}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, maxLength: Number(e.target.value) }))
                  }
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-sm font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value={16}>16 حرف</option>
                  <option value={20}>20 حرف</option>
                  <option value={24}>24 حرف</option>
                  <option value={32}>32 حرف</option>
                  <option value={0}>بدون قص</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  بادئة (اختياري)
                </span>
                <input
                  type="text"
                  value={formatOpts.prefix}
                  onChange={(e) => setFormatOpts((p) => ({ ...p, prefix: e.target.value }))}
                  placeholder="مثال: قناة"
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  لاحقة (اختياري)
                </span>
                <input
                  type="text"
                  value={formatOpts.suffix}
                  onChange={(e) => setFormatOpts((p) => ({ ...p, suffix: e.target.value }))}
                  placeholder="مثال: نايل"
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatOpts.cleanSymbols}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, cleanSymbols: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>إزالة الرموز (_ * # .)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatOpts.collapseSpaces}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, collapseSpaces: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>تنظيف المسافات الزائدة</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatOpts.stripJunkWords}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, stripJunkWords: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>حذف TEST / NEW / OLD / FEED</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatOpts.normalizeArabicAlef}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, normalizeArabicAlef: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>توحيد الألف (أ إ آ ← ا)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formatOpts.normalizeArabicYa}
                  onChange={(e) =>
                    setFormatOpts((p) => ({ ...p, normalizeArabicYa: e.target.checked }))
                  }
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>توحيد الياء (ى ← ي)</span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={formatChangedRows.length === 0}
                onClick={handleApplyFormat}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-5 text-sm font-semibold text-white hover:bg-[#0D4EC7] disabled:opacity-40 cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" />
                <span>تطبيق التنسيق ({formatChangedRows.length} قناة)</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
            {formatChangedRows.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                كل الأسماء منسّقة بالفعل حسب الخيارات المختارة.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[50vh] overflow-y-auto studio-scroll">
                {formatChangedRows.map((row) => (
                  <div
                    key={row.channelId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 px-4 py-2.5 text-sm"
                  >
                    <span className="text-slate-500 dark:text-slate-400 line-through truncate">
                      {row.before}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                      ← {row.after}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={handleAddRule}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              إضافة قاعدة استبدال مخصصة
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                dir="ltr"
                value={ruleFrom}
                onChange={(e) => setRuleFrom(e.target.value)}
                placeholder="الاسم الإنجليزي (مثال: Al Qahera)"
                required
                className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-left text-slate-900 dark:text-slate-100"
              />
              <input
                type="text"
                value={ruleTo}
                onChange={(e) => setRuleTo(e.target.value)}
                placeholder="البديل العربي (مثال: القاهرة)"
                required
                className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5AE5] px-4 text-sm font-medium text-white hover:bg-[#0D4EC7] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة للقاموس</span>
              </button>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={ruleExact}
                onChange={(e) => setRuleExact(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F5AE5]"
              />
              <span>مطابقة كاملة للاسم فقط (بدون استبدال جزئي)</span>
            </label>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
            {customDictionary.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                لا توجد قواعد مخصصة بعد.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {customDictionary.map((rule) => (
                  <div
                    key={rule.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm min-w-0">
                      <span dir="ltr" className="font-mono text-slate-700 dark:text-slate-300">
                        {rule.from}
                      </span>
                      <span className="text-slate-400">←</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {rule.to}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {rule.exact ? 'مطابقة كاملة' : 'استبدال جزئي'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteRule(rule.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      aria-label="حذف القاعدة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
