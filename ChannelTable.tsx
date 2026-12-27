import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  FilePlus2,
  GripVertical,
  Languages,
  Lock,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Unlock,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP } from '../data/presets';
import { CategoryId, Channel, FavoriteGroup, Satellite } from '../types';
import { hasArabicText } from '../utils/arabizer';

interface ChannelTableProps {
  channels: Channel[];
  satellites: Satellite[];
  favoriteGroups: FavoriteGroup[];
  onInlineUpdate: (id: string, patch: Partial<Channel>) => void;
  onMoveStep: (id: string, delta: -1 | 1) => void;
  onDragReorder: (fromId: string, toId: string) => void;
  onEditChannel: (channel: Channel) => void;
  onAddChannel: () => void;
  onMergeExternalFile?: (file: File) => void;
  onBulkArabize: (ids: Set<string>) => void;
  onBulkRestoreOriginal: (ids: Set<string>) => void;
  onBulkCategory: (ids: Set<string>, category: CategoryId) => void;
  onBulkFavorite: (ids: Set<string>, favId: number) => void;
  onBulkToggleLock: (ids: Set<string>, locked: boolean) => void;
  onBulkToggleSkip: (ids: Set<string>, skipped: boolean) => void;
  onBulkDelete: (ids: Set<string>) => void;
  onBulkMoveTo: (ids: Set<string>, targetNumber: number) => void;
  onQuickArabizeOne: (id: string) => void;
}

export const ChannelTable: React.FC<ChannelTableProps> = ({
  channels,
  satellites,
  favoriteGroups,
  onInlineUpdate,
  onMoveStep,
  onDragReorder,
  onEditChannel,
  onAddChannel,
  onMergeExternalFile,
  onBulkArabize,
  onBulkRestoreOriginal,
  onBulkCategory,
  onBulkFavorite,
  onBulkToggleLock,
  onBulkToggleSkip,
  onBulkDelete,
  onBulkMoveTo,
  onQuickArabizeOne,
}) => {
  const mergeFileRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const [satFilter, setSatFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'TV' | 'RADIO' | 'HD' | 'FTA' | 'ENC' | 'EN_ONLY'>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [moveTargetNum, setMoveTargetNum] = useState('1');
  const [bulkCat, setBulkCat] = useState<CategoryId>('sports');
  const [bulkFav, setBulkFav] = useState<number>(1);
  const [visibleLimit, setVisibleLimit] = useState<number>(100);

  const satNameMap = useMemo(
    () => new Map(satellites.map((s) => [s.id, s.nameAr])),
    [satellites]
  );

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return channels.filter((ch) => {
      if (satFilter !== 'all' && ch.satelliteId !== satFilter) return false;
      if (catFilter !== 'all' && ch.category !== catFilter) return false;
      if (typeFilter === 'TV' && ch.serviceType !== 'TV') return false;
      if (typeFilter === 'RADIO' && ch.serviceType !== 'RADIO') return false;
      if (typeFilter === 'HD' && ch.quality === 'SD') return false;
      if (typeFilter === 'FTA' && ch.encrypted) return false;
      if (typeFilter === 'ENC' && !ch.encrypted) return false;
      if (typeFilter === 'EN_ONLY' && hasArabicText(ch.name)) return false;

      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.originalName.toLowerCase().includes(q) ||
        String(ch.frequency).includes(q) ||
        String(ch.number).includes(q)
      );
    });
  }, [channels, satFilter, catFilter, typeFilter, search]);

  const displayedChannels = useMemo(
    () => filteredChannels.slice(0, visibleLimit),
    [filteredChannels, visibleLimit]
  );

  const stats = useMemo(() => {
    const arabized = channels.filter((c) => hasArabicText(c.name)).length;
    const hd = channels.filter((c) => c.quality !== 'SD').length;
    const radio = channels.filter((c) => c.serviceType === 'RADIO').length;
    return { total: channels.length, arabized, hd, radio };
  }, [channels]);

  const allFilteredSelected =
    filteredChannels.length > 0 && filteredChannels.every((c) => selectedIds.has(c.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredChannels.map((c) => c.id)));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startInlineEdit = (ch: Channel) => {
    setEditingId(ch.id);
    setEditingValue(ch.name);
  };

  const commitInlineEdit = () => {
    if (!editingId) return;
    const trimmed = editingValue.trim();
    if (trimmed) {
      onInlineUpdate(editingId, { name: trimmed });
    }
    setEditingId(null);
  };

  const handleBulkDone = (action: () => void) => {
    action();
    setSelectedIds(new Set());
  };

  return (
    <div className="space-y-4">
      {/* Compact unboxed summary line */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          <span>
            إجمالي القنوات:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {stats.total}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            معرّبة:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {stats.arabized}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            جودة HD:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {stats.hd}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            راديو:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {stats.radio}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onMergeExternalFile && (
            <>
              <input
                ref={mergeFileRef}
                type="file"
                accept=".bin,.db,.sdx,.udf,.chl,.xml,.m3u,.m3u8,.csv,.json"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onMergeExternalFile(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => mergeFileRef.current?.click()}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F5AE5] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>إضافة ملف بدون حذف</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onAddChannel}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4 text-[#0F5AE5]" />
            <span>إضافة قناة</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم القناة أو التردد أو الرقم..."
              className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-2 sm:flex gap-2">
            <select
              value={satFilter}
              onChange={(e) => setSatFilter(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200"
              aria-label="تصفية حسب القمر"
            >
              <option value="all">كل الأقمار</option>
              {satellites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nameAr}
                </option>
              ))}
            </select>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200"
              aria-label="تصفية حسب التصنيف"
            >
              <option value="all">كل التصنيفات</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive segmented filter tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 studio-scroll">
          {(
            [
              ['all', 'الكل'],
              ['EN_ONLY', 'غير معرّبة'],
              ['TV', 'تلفزيون'],
              ['RADIO', 'راديو'],
              ['HD', 'HD فقط'],
              ['FTA', 'مفتوحة'],
              ['ENC', 'مشفرة'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                typeFilter === id
                  ? 'bg-[#0F5AE5] text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="rounded-xl border border-[#0F5AE5]/30 bg-[#0F5AE5]/[0.06] dark:bg-[#0F5AE5]/15 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-semibold text-[#0F5AE5] dark:text-[#86B4FF]">
              تم تحديد <span className="font-mono tabular-nums">{selectedIds.size}</span> قناة
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="text-xs text-slate-600 dark:text-slate-300 underline cursor-pointer"
            >
              إلغاء التحديد
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkArabize(selectedIds))}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F5AE5] px-3 text-xs font-medium text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
            >
              <Languages className="h-3.5 w-3.5" />
              تعريب المحدد
            </button>
            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkRestoreOriginal(selectedIds))}
              className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-3 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              استعادة الإنجليزي
            </button>
            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkToggleLock(selectedIds, true))}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              قفل
            </button>
            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkToggleLock(selectedIds, false))}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Unlock className="h-3.5 w-3.5" />
              فك
            </button>
            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkToggleSkip(selectedIds, true))}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <EyeOff className="h-3.5 w-3.5" />
              تخطي
            </button>

            <div className="flex items-center gap-1">
              <select
                value={bulkCat}
                onChange={(e) => setBulkCat(e.target.value as CategoryId)}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2 text-xs text-slate-700 dark:text-slate-200"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleBulkDone(() => onBulkCategory(selectedIds, bulkCat))}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                نقل تصنيف
              </button>
            </div>

            <div className="flex items-center gap-1">
              <select
                value={bulkFav}
                onChange={(e) => setBulkFav(Number(e.target.value))}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2 text-xs text-slate-700 dark:text-slate-200"
              >
                {favoriteGroups.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id}. {f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleBulkDone(() => onBulkFavorite(selectedIds, bulkFav))}
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                + مفضلة
              </button>
            </div>

            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                value={moveTargetNum}
                onChange={(e) => setMoveTargetNum(e.target.value)}
                className="w-16 min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                aria-label="رقم النقل"
              />
              <button
                type="button"
                onClick={() =>
                  handleBulkDone(() => onBulkMoveTo(selectedIds, Number(moveTargetNum) || 1))
                }
                className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
              >
                نقل لرقم
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleBulkDone(() => onBulkDelete(selectedIds))}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              حذف
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredChannels.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            لا توجد قنوات مطابقة لبحثك أو التصفية الحالية.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSatFilter('all');
                setCatFilter('all');
                setTypeFilter('all');
              }}
              className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              عرض كل القنوات
            </button>
            <button
              type="button"
              onClick={onAddChannel}
              className="min-h-[42px] rounded-lg bg-[#0F5AE5] px-4 text-sm font-medium text-white cursor-pointer"
            >
              إضافة قناة جديدة
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile Android Touch Card List */}
          <div className="lg:hidden space-y-2">
            <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
              <label className="inline-flex items-center gap-2 min-h-[36px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  onChange={toggleSelectAll}
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>تحديد الكل ({filteredChannels.length})</span>
              </label>
              <span>اسحب أو استخدم الأسهم للترتيب</span>
            </div>

            {displayedChannels.map((ch) => {
              const checked = selectedIds.has(ch.id);
              const catLabel = CATEGORY_MAP[ch.category]?.shortLabel ?? ch.category;
              const isArabic = hasArabicText(ch.name);
              return (
                <div
                  key={ch.id}
                  className={`rounded-xl border transition-colors p-3 ${
                    checked
                      ? 'border-[#0F5AE5] bg-[#0F5AE5]/[0.05] dark:bg-[#0F5AE5]/15'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <label className="min-h-[44px] min-w-[28px] flex items-center justify-center shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleOne(ch.id)}
                        className="h-4.5 w-4.5 rounded accent-[#0F5AE5]"
                      />
                    </label>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <span className="font-mono tabular-nums text-xs font-medium text-slate-400 dark:text-slate-500 shrink-0">
                            {ch.number}
                          </span>
                          <span
                            className={`text-[15px] font-semibold truncate ${
                              ch.skipped
                                ? 'line-through text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {ch.name}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                          {ch.quality}
                        </span>
                      </div>

                      {ch.originalName && ch.originalName !== ch.name && (
                        <div
                          dir="ltr"
                          className="mt-0.5 text-xs text-slate-400 dark:text-slate-500 text-right truncate"
                        >
                          {ch.originalName}
                        </div>
                      )}

                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">
                          {ch.frequency} {ch.polarity} {ch.symbolRate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{catLabel}</span>
                        {ch.encrypted && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-600 dark:text-amber-400">مشفرة</span>
                          </>
                        )}
                        {ch.locked && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>مقفلة</span>
                          </>
                        )}
                        {ch.favorites.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              مفضلة {ch.favorites.join(',')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Mobile quick action strip */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onMoveStep(ch.id, -1)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="تحريك لأعلى"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveStep(ch.id, 1)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        aria-label="تحريك لأسفل"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {!isArabic && (
                        <button
                          type="button"
                          onClick={() => onQuickArabizeOne(ch.id)}
                          className="min-h-[40px] inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#0F5AE5] dark:text-[#6AA2FF] hover:bg-[#0F5AE5]/10 cursor-pointer"
                        >
                          <Languages className="h-3.5 w-3.5" />
                          <span>تعريب</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditChannel(ch)}
                        className="min-h-[40px] inline-flex items-center gap-1 rounded-lg px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>تعديل</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop High-Density Spreadsheet Grid */}
          <div className="hidden lg:block rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
            <div className="overflow-x-auto studio-scroll">
              <table className="w-full text-sm border-collapse">
                <thead className="bg-slate-50 dark:bg-[#0F1620] border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="w-10 px-2 py-2.5 text-center">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded accent-[#0F5AE5] cursor-pointer"
                        aria-label="تحديد الكل"
                      />
                    </th>
                    <th className="w-8 px-1 py-2.5" aria-label="سحب" />
                    <th className="w-14 px-2 py-2.5 text-right font-mono">رقم</th>
                    <th className="px-3 py-2.5 text-right min-w-[200px]">اسم القناة (انقر للتعديل)</th>
                    <th className="px-3 py-2.5 text-right min-w-[160px]">الاسم الأصلي</th>
                    <th className="px-3 py-2.5 text-right w-40">التصنيف</th>
                    <th className="px-3 py-2.5 text-right w-44">التردد · الاستقطاب</th>
                    <th className="px-2 py-2.5 text-right w-24">الحالة</th>
                    <th className="px-3 py-2.5 text-left w-36">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {displayedChannels.map((ch) => {
                    const checked = selectedIds.has(ch.id);
                    const isOver = dragOverId === ch.id && dragId !== ch.id;
                    const isArabic = hasArabicText(ch.name);
                    return (
                      <tr
                        key={ch.id}
                        draggable
                        onDragStart={() => setDragId(ch.id)}
                        onDragOver={(e) => {
                          e.preventDefault();
                          if (dragOverId !== ch.id) setDragOverId(ch.id);
                        }}
                        onDragLeave={() => setDragOverId(null)}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (dragId && dragId !== ch.id) {
                            onDragReorder(dragId, ch.id);
                          }
                          setDragId(null);
                          setDragOverId(null);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setDragOverId(null);
                        }}
                        className={`h-[42px] transition-colors ${
                          isOver ? 'border-t-2 border-t-[#0F5AE5]' : ''
                        } ${
                          checked
                            ? 'bg-[#0F5AE5]/[0.06] dark:bg-[#0F5AE5]/15'
                            : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="px-2 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(ch.id)}
                            className="h-4 w-4 rounded accent-[#0F5AE5] cursor-pointer"
                            aria-label={`تحديد ${ch.name}`}
                          />
                        </td>
                        <td className="px-1 text-slate-400 cursor-grab active:cursor-grabbing">
                          <GripVertical className="h-4 w-4 mx-auto" />
                        </td>
                        <td className="px-2 font-mono tabular-nums text-xs font-medium text-slate-500 dark:text-slate-400">
                          {ch.number}
                        </td>
                        <td className="px-3">
                          {editingId === ch.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingValue}
                              onChange={(e) => setEditingValue(e.target.value)}
                              onBlur={commitInlineEdit}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitInlineEdit();
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              className="w-full h-8 rounded border border-[#0F5AE5] bg-white dark:bg-[#0D131C] px-2 text-sm text-slate-900 dark:text-slate-100"
                            />
                          ) : (
                            <button
                              type="button"
                              onClick={() => startInlineEdit(ch)}
                              className={`w-full text-right font-medium truncate hover:text-[#0F5AE5] cursor-text ${
                                ch.skipped
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                              title="انقر لتعديل الاسم مباشرة"
                            >
                              {ch.name}
                            </button>
                          )}
                        </td>
                        <td
                          dir="ltr"
                          className="px-3 text-xs text-slate-500 dark:text-slate-400 text-right truncate max-w-[180px]"
                        >
                          {ch.originalName}
                        </td>
                        <td className="px-3">
                          <select
                            value={ch.category}
                            onChange={(e) =>
                              onInlineUpdate(ch.id, { category: e.target.value as CategoryId })
                            }
                            className="w-full h-8 rounded border border-transparent hover:border-slate-200 dark:hover:border-slate-700 bg-transparent px-1 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                            aria-label={`تصنيف ${ch.name}`}
                          >
                            {CATEGORIES.map((c) => (
                              <option
                                key={c.id}
                                value={c.id}
                                className="bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100"
                              >
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {ch.frequency} · {ch.polarity} · {ch.symbolRate}
                          <div className="font-sans text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[160px]">
                            {satNameMap.get(ch.satelliteId) ?? ch.satelliteId}
                          </div>
                        </td>
                        <td className="px-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          <span>{ch.quality}</span>
                          {ch.encrypted && <span className="text-amber-600 dark:text-amber-400"> · مشفر</span>}
                          {ch.locked && <span> · قفل</span>}
                          {ch.favorites.length > 0 && (
                            <span title={`مفضلة: ${ch.favorites.join(', ')}`}>
                              {' '}
                              · <Star className="inline h-3 w-3 text-amber-500 -mt-0.5" />
                            </span>
                          )}
                        </td>
                        <td className="px-3">
                          <div className="flex items-center justify-end gap-0.5">
                            {!isArabic && (
                              <button
                                type="button"
                                onClick={() => onQuickArabizeOne(ch.id)}
                                className="h-8 w-8 flex items-center justify-center rounded-md text-[#0F5AE5] hover:bg-[#0F5AE5]/10 cursor-pointer"
                                title="تعريب هذه القناة"
                              >
                                <Languages className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onMoveStep(ch.id, -1)}
                              className="h-8 w-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="تحريك لأعلى"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMoveStep(ch.id, 1)}
                              className="h-8 w-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="تحريك لأسفل"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditChannel(ch)}
                              className="h-8 w-8 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              title="تعديل كامل"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Load More / Show All bar for large channel lists */}
          {filteredChannels.length > visibleLimit && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-400">
                يُعرض <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{displayedChannels.length}</strong> من أصل{' '}
                <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">{filteredChannels.length}</strong> قناة
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 100)}
                  className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 px-3 font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  عرض 100 قناة إضافية
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredChannels.length)}
                  className="min-h-[38px] rounded-lg bg-[#0F5AE5] px-3 font-semibold text-white hover:bg-[#0D4EC7] cursor-pointer"
                >
                  عرض الكل ({filteredChannels.length})
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
