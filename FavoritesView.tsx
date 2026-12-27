import React, { useMemo, useState } from 'react';
import { Check, Search, Star, X } from 'lucide-react';
import { Channel, FavoriteGroup } from '../types';

interface FavoritesViewProps {
  channels: Channel[];
  favoriteGroups: FavoriteGroup[];
  onRenameGroup: (id: number, name: string) => void;
  onToggleFavorite: (channelId: string, favId: number) => void;
  onClearGroup: (favId: number) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  channels,
  favoriteGroups,
  onRenameGroup,
  onToggleFavorite,
  onClearGroup,
}) => {
  const [activeGroupId, setActiveGroupId] = useState<number>(1);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'assigned' | 'all'>('assigned');

  const activeGroup =
    favoriteGroups.find((g) => g.id === activeGroupId) ?? favoriteGroups[0];

  const counts = useMemo(() => {
    const map = new Map<number, number>();
    favoriteGroups.forEach((g) => map.set(g.id, 0));
    channels.forEach((ch) => {
      ch.favorites.forEach((fid) => map.set(fid, (map.get(fid) ?? 0) + 1));
    });
    return map;
  }, [channels, favoriteGroups]);

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return channels.filter((ch) => {
      if (viewMode === 'assigned' && !ch.favorites.includes(activeGroup.id)) return false;
      if (!q) return true;
      return (
        ch.name.toLowerCase().includes(q) ||
        ch.originalName.toLowerCase().includes(q) ||
        String(ch.frequency).includes(q)
      );
    });
  }, [channels, viewMode, activeGroup.id, search]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* 8 Favorite groups */}
      <div className="lg:col-span-4 space-y-2">
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 px-1">
          مجموعات المفضلة (8 مجموعات)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2">
          {favoriteGroups.map((g) => {
            const active = g.id === activeGroup.id;
            const c = counts.get(g.id) ?? 0;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveGroupId(g.id)}
                className={`min-h-[48px] flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F5AE5] bg-[#0F5AE5]/10 text-[#0F5AE5] dark:text-[#6AA2FF]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Star className="h-4 w-4 shrink-0" />
                  <span className="text-xs sm:text-sm font-medium truncate">
                    {g.id}. {g.name}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-xs text-slate-400 shrink-0">
                  {c}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active group editor */}
      <div className="lg:col-span-8 space-y-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex-1 block">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                اسم المجموعة رقم {activeGroup.id}
              </span>
              <input
                type="text"
                value={activeGroup.name}
                onChange={(e) => onRenameGroup(activeGroup.id, e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-semibold text-slate-900 dark:text-slate-100"
              />
            </label>
            <button
              type="button"
              onClick={() => onClearGroup(activeGroup.id)}
              disabled={(counts.get(activeGroup.id) ?? 0) === 0}
              className="min-h-[44px] rounded-lg border border-red-200 dark:border-red-900/60 px-3.5 text-xs sm:text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              إفراغ المجموعة
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث لإضافة أو إزالة قناة..."
                className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('assigned')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'assigned'
                    ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                داخل المجموعة ({counts.get(activeGroup.id) ?? 0})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('all')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  viewMode === 'all'
                    ? 'bg-white dark:bg-[#131B26] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                كل القنوات ({channels.length})
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[58vh] overflow-y-auto studio-scroll">
          {list.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {viewMode === 'assigned'
                  ? 'هذه المجموعة فارغة حالياً.'
                  : 'لا توجد قنوات مطابقة للبحث.'}
              </p>
              {viewMode === 'assigned' && (
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  className="min-h-[40px] rounded-lg bg-[#0F5AE5] px-4 text-xs font-medium text-white cursor-pointer"
                >
                  عرض كل القنوات للإضافة
                </button>
              )}
            </div>
          ) : (
            list.map((ch) => {
              const inGroup = ch.favorites.includes(activeGroup.id);
              return (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono tabular-nums text-xs text-slate-400">
                        {ch.number}
                      </span>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {ch.name}
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                      {ch.frequency} · {ch.polarity} · {ch.symbolRate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id, activeGroup.id)}
                    className={`min-h-[40px] inline-flex items-center gap-1 rounded-lg px-3 text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                      inGroup
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {inGroup ? (
                      <>
                        <X className="h-3.5 w-3.5" />
                        <span>إزالة</span>
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>إضافة</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
