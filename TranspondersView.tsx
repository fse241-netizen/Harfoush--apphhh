import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {
  exportTranspondersPackCsv,
  exportTranspondersPackSatellitesXml,
  exportTranspondersPackSdx,
  exportTranspondersPackTxt,
  LATEST_RELEASE_LABEL,
  LATEST_SATELLITES_LIST,
  LATEST_TRANSPONDER_PACKS,
  mergePackLists,
} from '../data/latestTransponders';
import {
  Channel,
  LatestTransponderPack,
  OnlineSearchSource,
  Satellite,
  Transponder,
} from '../types';
import {
  AutoOnlinePrefs,
  fetchOnlineTransponders,
  loadAutoOnlinePrefs,
  loadOnlineCache,
  saveAutoOnlinePrefs,
  saveOnlineCache,
} from '../utils/onlineTransponderSearch';
import { triggerDownload } from '../utils/sunplusFileEngine';

interface TranspondersViewProps {
  satellites: Satellite[];
  transponders: Transponder[];
  channels: Channel[];
  isOnline: boolean;
  onAddTransponder: (tp: Transponder) => void;
  onDeleteTransponder: (tpId: string) => void;
  onMergeLatestPacks: (
    packs: LatestTransponderPack[],
    useArabicNames: boolean,
    options?: { silentIfEmpty?: boolean; fromOnline?: boolean }
  ) => { addedTransponders: number; addedChannels: number };
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

type SectionTab = 'latest' | 'current';

const PACK_PAGE_SIZE = 40;
const TP_PAGE_SIZE = 50;

function formatSyncTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const TranspondersView: React.FC<TranspondersViewProps> = ({
  satellites,
  transponders,
  channels,
  isOnline,
  onAddTransponder,
  onDeleteTransponder,
  onMergeLatestPacks,
  onNotify,
}) => {
  const [sectionTab, setSectionTab] = useState<SectionTab>('latest');
  const [satFilter, setSatFilter] = useState<string>('all');

  // Manual add transponder state
  const [newSat, setNewSat] = useState(satellites[0]?.id ?? 'nilesat-7w');
  const [newFreq, setNewFreq] = useState('11747');
  const [newPol, setNewPol] = useState<'H' | 'V'>('V');
  const [newSr, setNewSr] = useState('27500');
  const [newSys, setNewSys] = useState<'DVB-S' | 'DVB-S2'>('DVB-S2');

  // Latest transponders downloader state
  const [updateSatFilter, setUpdateSatFilter] = useState<string>('all');
  const [updateSearch, setUpdateSearch] = useState('');
  const [useArabicNames, setUseArabicNames] = useState(true);
  const [selectedPackIds, setSelectedPackIds] = useState<Set<string>>(new Set());
  const [expandedPackId, setExpandedPackId] = useState<string | null>(
    LATEST_TRANSPONDER_PACKS[0]?.id ?? null
  );
  const [visiblePackCount, setVisiblePackCount] = useState(PACK_PAGE_SIZE);
  const [visibleTpCount, setVisibleTpCount] = useState(TP_PAGE_SIZE);

  // Live online transponder sync state
  const initialCache = useMemo(() => loadOnlineCache(), []);
  const [onlinePacks, setOnlinePacks] = useState<LatestTransponderPack[]>(initialCache.packs);
  const [onlineSources, setOnlineSources] = useState<OnlineSearchSource[]>(initialCache.sources);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(initialCache.lastSearchedAt);
  const [lastSummary, setLastSummary] = useState<string | undefined>(initialCache.lastSummary);
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<AutoOnlinePrefs>(() => loadAutoOnlinePrefs());
  const abortRef = useRef<AbortController | null>(null);
  const didInitialAutoSearchRef = useRef(false);
  const lastAutoQueryRef = useRef<string>('');
  const prefsRef = useRef(prefs);
  const useArabicRef = useRef(useArabicNames);
  const onlineSourcesRef = useRef(onlineSources);
  const onMergeRef = useRef(onMergeLatestPacks);
  const onNotifyRef = useRef(onNotify);

  useEffect(() => {
    prefsRef.current = prefs;
    saveAutoOnlinePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    useArabicRef.current = useArabicNames;
  }, [useArabicNames]);

  useEffect(() => {
    onlineSourcesRef.current = onlineSources;
  }, [onlineSources]);

  useEffect(() => {
    onMergeRef.current = onMergeLatestPacks;
  }, [onMergeLatestPacks]);

  useEffect(() => {
    onNotifyRef.current = onNotify;
  }, [onNotify]);

  // Cancel in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const allAvailablePacks = useMemo(
    () => mergePackLists(onlinePacks, LATEST_TRANSPONDER_PACKS),
    [onlinePacks]
  );

  const runOnlineSearch = useCallback(
    async (satId: string, query: string, options?: { autoTriggered?: boolean }) => {
      if (!isOnline) {
        if (!options?.autoTriggered) {
          onNotifyRef.current(
            `لا يوجد اتصال بالإنترنت حالياً — يمكنك استخدام قاعدة ${LATEST_RELEASE_LABEL} المدمجة`,
            'warning'
          );
        }
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsSearchingOnline(true);
      setOnlineError(null);

      try {
        const result = await fetchOnlineTransponders(
          { satelliteId: satId, query },
          controller.signal
        );

        if (controller.signal.aborted) return;

        setOnlinePacks((prev) => {
          const merged = mergePackLists(result.packs, prev);
          saveOnlineCache({
            packs: merged,
            sources: result.sources.length > 0 ? result.sources : onlineSourcesRef.current,
            lastSearchedAt: result.searchedAt,
            lastSummary: result.summary,
          });
          return merged;
        });

        if (result.sources.length > 0) {
          setOnlineSources(result.sources);
        }
        setLastSyncedAt(result.searchedAt);
        setLastSummary(result.summary);

        if (result.packs.length > 0) {
          if (prefsRef.current.autoMergeIntoFile) {
            const mergedCounts = onMergeRef.current(result.packs, useArabicRef.current, {
              silentIfEmpty: true,
              fromOnline: true,
            });
            if (mergedCounts.addedTransponders === 0 && mergedCounts.addedChannels === 0) {
              if (!options?.autoTriggered) {
                onNotifyRef.current(
                  `تم الاتصال بالنت (${result.packs.length} تردد) — جميع القنوات موجودة مسبقاً في الملف`,
                  'info'
                );
              }
            }
          } else if (!options?.autoTriggered) {
            onNotifyRef.current(
              `تم العثور على ${result.packs.length} تردد حديث من الإنترنت`,
              'success'
            );
          }
        } else if (!options?.autoTriggered) {
          onNotifyRef.current('لم يعثر البحث المباشر على ترددات إضافية مطابقة', 'info');
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'تعذّر الاتصال بخدمة البحث المباشر عن الترددات حالياً.';
        setOnlineError(message);
        if (!options?.autoTriggered) {
          onNotifyRef.current(message, 'error');
        }
      } finally {
        if (abortRef.current === controller) {
          setIsSearchingOnline(false);
        }
      }
    },
    [isOnline]
  );

  // Automatic online search when opening the tab while online
  useEffect(() => {
    if (
      sectionTab === 'latest' &&
      isOnline &&
      prefs.autoSearchOnOpen &&
      !didInitialAutoSearchRef.current
    ) {
      didInitialAutoSearchRef.current = true;
      lastAutoQueryRef.current = `${updateSatFilter}|`;
      void runOnlineSearch(updateSatFilter, '', { autoTriggered: true });
    }
  }, [sectionTab, isOnline, prefs.autoSearchOnOpen, updateSatFilter, runOnlineSearch]);

  // Automatic debounced online search when typing a query or changing satellite filter
  useEffect(() => {
    if (sectionTab !== 'latest' || !isOnline || !prefs.autoSearchOnOpen) return;
    if (!didInitialAutoSearchRef.current) return;
    const trimmed = updateSearch.trim();
    const signature = `${updateSatFilter}|${trimmed}`;
    if (trimmed.length > 0 && trimmed.length < 2) return;
    if (signature === lastAutoQueryRef.current) return;

    const timer = window.setTimeout(() => {
      lastAutoQueryRef.current = signature;
      void runOnlineSearch(updateSatFilter, trimmed, { autoTriggered: true });
    }, 900);

    return () => window.clearTimeout(timer);
  }, [sectionTab, isOnline, prefs.autoSearchOnOpen, updateSatFilter, updateSearch, runOnlineSearch]);

  const satMap = useMemo(
    () => new Map(satellites.map((s) => [s.id, s])),
    [satellites]
  );

  const channelCountByTp = useMemo(() => {
    const map = new Map<string, number>();
    channels.forEach((ch) => {
      map.set(ch.transponderId, (map.get(ch.transponderId) ?? 0) + 1);
    });
    return map;
  }, [channels]);

  const tpLookupSet = useMemo(() => {
    const idSet = new Set<string>();
    const keySet = new Set<string>();
    transponders.forEach((tp) => {
      idSet.add(tp.id);
      keySet.add(`${tp.satelliteId}|${tp.frequency}|${tp.polarity}|${tp.symbolRate}`);
    });
    return { idSet, keySet };
  }, [transponders]);

  const chSignalSet = useMemo(() => {
    const set = new Set<string>();
    channels.forEach((ch) => {
      set.add(`${ch.satelliteId}|${ch.frequency}|${ch.polarity}|${ch.sid}`);
    });
    return set;
  }, [channels]);

  const catalogCountBySat = useMemo(() => {
    const map = new Map<string, number>();
    allAvailablePacks.forEach((p) => {
      map.set(p.satellite.id, (map.get(p.satellite.id) ?? 0) + 1);
    });
    return map;
  }, [allAvailablePacks]);

  const visibleTps = useMemo(() => {
    return transponders
      .filter((tp) => (satFilter === 'all' ? true : tp.satelliteId === satFilter))
      .sort((a, b) => a.frequency - b.frequency);
  }, [transponders, satFilter]);

  const displayedTps = useMemo(
    () => visibleTps.slice(0, visibleTpCount),
    [visibleTps, visibleTpCount]
  );

  const visiblePacks = useMemo(() => {
    const q = updateSearch.trim().toLowerCase();
    return allAvailablePacks.filter((pack) => {
      if (updateSatFilter !== 'all' && pack.satellite.id !== updateSatFilter) return false;
      if (!q) return true;
      return (
        String(pack.frequency).includes(q) ||
        pack.updateTag.toLowerCase().includes(q) ||
        pack.note.toLowerCase().includes(q) ||
        pack.satellite.nameAr.toLowerCase().includes(q) ||
        pack.satellite.nameEn.toLowerCase().includes(q) ||
        pack.channels.some(
          (c) =>
            c.nameAr.toLowerCase().includes(q) ||
            c.originalName.toLowerCase().includes(q)
        )
      );
    });
  }, [allAvailablePacks, updateSatFilter, updateSearch]);

  const displayedPacks = useMemo(
    () => visiblePacks.slice(0, visiblePackCount),
    [visiblePacks, visiblePackCount]
  );

  useEffect(() => {
    setVisiblePackCount(PACK_PAGE_SIZE);
  }, [updateSatFilter, updateSearch]);

  useEffect(() => {
    setVisibleTpCount(TP_PAGE_SIZE);
  }, [satFilter]);

  const totalCatalogChannels = useMemo(
    () => allAvailablePacks.reduce((sum, p) => sum + p.channels.length, 0),
    [allAvailablePacks]
  );

  const newStats = useMemo(() => {
    let missingTps = 0;
    let missingChs = 0;
    for (const p of visiblePacks) {
      const idKey = `${p.satellite.id}-${p.frequency}-${p.polarity}-${p.symbolRate}`;
      const tpKey = `${p.satellite.id}|${p.frequency}|${p.polarity}|${p.symbolRate}`;
      if (!tpLookupSet.idSet.has(idKey) && !tpLookupSet.keySet.has(tpKey)) {
        missingTps++;
      }
      for (const ch of p.channels) {
        if (!chSignalSet.has(`${p.satellite.id}|${p.frequency}|${p.polarity}|${ch.sid}`)) {
          missingChs++;
        }
      }
    }
    return { missingTps, missingChs };
  }, [visiblePacks, tpLookupSet, chSignalSet]);

  const toggleSelectPack = (id: string) => {
    setSelectedPackIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const freq = Number(newFreq);
    const sr = Number(newSr);
    if (!freq || !sr) return;
    onAddTransponder({
      id: `${newSat}-${freq}-${newPol}-${sr}`,
      satelliteId: newSat,
      frequency: freq,
      polarity: newPol,
      symbolRate: sr,
      fec: newSys === 'DVB-S2' ? '2/3' : '5/6',
      system: newSys,
    });
  };

  const handleDownloadPack = (format: 'sdx' | 'satxml' | 'csv' | 'txt') => {
    const packsToExport =
      selectedPackIds.size > 0
        ? allAvailablePacks.filter((p) => selectedPackIds.has(p.id))
        : visiblePacks;
    if (packsToExport.length === 0) {
      onNotify('لا توجد ترددات محددة للتنزيل', 'warning');
      return;
    }
    const satSlug = updateSatFilter === 'all' ? 'all_sats' : updateSatFilter;
    if (format === 'sdx') {
      triggerDownload(
        exportTranspondersPackSdx(packsToExport),
        `latest_transponders_12_2026_${satSlug}.sdx`,
        'text/plain;charset=utf-8'
      );
      onNotify(`تم تنزيل ملف الترددات والقنوات (${packsToExport.length} تردد) بصيغة SDX`, 'success');
    } else if (format === 'satxml') {
      triggerDownload(
        exportTranspondersPackSatellitesXml(packsToExport),
        `satellites_12_2026_${satSlug}.xml`,
        'application/xml;charset=utf-8'
      );
      onNotify(`تم تنزيل ملف satellites.xml (${packsToExport.length} تردد)`, 'success');
    } else if (format === 'csv') {
      triggerDownload(
        exportTranspondersPackCsv(packsToExport),
        `latest_channels_12_2026_${satSlug}.csv`,
        'text/csv;charset=utf-8'
      );
      onNotify('تم تنزيل جدول الترددات والقنوات الجديدة CSV', 'success');
    } else {
      triggerDownload(
        exportTranspondersPackTxt(packsToExport),
        `latest_frequencies_12_2026_${satSlug}.txt`,
        'text/plain;charset=utf-8'
      );
      onNotify('تم تنزيل قائمة الترددات النصية TXT', 'success');
    }
  };

  const handleMergeSelected = () => {
    const targetPacks =
      selectedPackIds.size > 0
        ? allAvailablePacks.filter((p) => selectedPackIds.has(p.id))
        : visiblePacks;
    if (targetPacks.length === 0) return;
    onMergeLatestPacks(targetPacks, useArabicNames);
    setSelectedPackIds(new Set());
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      lastAutoQueryRef.current = `${updateSatFilter}|${updateSearch.trim()}`;
      void runOnlineSearch(updateSatFilter, updateSearch.trim());
    }
  };

  return (
    <div className="space-y-4">
      {/* Satellites overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {satellites.map((sat) => {
          const tpCount = transponders.filter((t) => t.satelliteId === sat.id).length;
          const chCount = channels.filter((c) => c.satelliteId === sat.id).length;
          return (
            <div
              key={sat.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4"
            >
              <div className="font-bold text-sm text-slate-900 dark:text-slate-100">
                {sat.nameAr}
              </div>
              <div dir="ltr" className="text-xs text-slate-400 text-right mt-0.5">
                {sat.nameEn}
              </div>
              <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                <span>{tpCount} تردد</span>
                <span aria-hidden="true">·</span>
                <span>{chCount} قناة</span>
                <span aria-hidden="true">·</span>
                <span>{sat.diseqc}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mode Switch */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
        <button
          type="button"
          onClick={() => setSectionTab('latest')}
          className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer ${
            sectionTab === 'latest'
              ? 'bg-[#0F5AE5] text-white'
              : 'bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Globe className="h-4 w-4" />
          <span>تحديثات {LATEST_RELEASE_LABEL} والبحث من النت</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('current')}
          className={`min-h-[42px] inline-flex items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors cursor-pointer ${
            sectionTab === 'current'
              ? 'bg-[#0F5AE5] text-white'
              : 'bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <span>ترددات الملف الحالي ({transponders.length})</span>
        </button>
      </div>

      {sectionTab === 'latest' ? (
        <div className="space-y-4">
          {/* Downloader & Online Sync Controls */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  حزمة أحدث الترددات والقنوات — إصدار {LATEST_RELEASE_LABEL}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  قاعدة موسّعة تضم{' '}
                  <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {allAvailablePacks.length}
                  </strong>{' '}
                  تردد و{' '}
                  <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                    {totalCatalogChannels}
                  </strong>{' '}
                  قناة على 6 أقمار · متاح للدمج الآن:{' '}
                  <strong className="font-mono tabular-nums text-[#0F5AE5] dark:text-[#6AA2FF]">
                    {newStats.missingTps}
                  </strong>{' '}
                  تردد و{' '}
                  <strong className="font-mono tabular-nums text-[#0F5AE5] dark:text-[#6AA2FF]">
                    {newStats.missingChs}
                  </strong>{' '}
                  قناة جديدة.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSearchingOnline || !isOnline}
                  onClick={() => {
                    lastAutoQueryRef.current = `${updateSatFilter}|${updateSearch.trim()}`;
                    void runOnlineSearch(updateSatFilter, updateSearch.trim());
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[#0F5AE5] bg-[#0F5AE5]/[0.06] dark:bg-[#0F5AE5]/15 px-4 text-sm font-semibold text-[#0F5AE5] dark:text-[#6AA2FF] hover:bg-[#0F5AE5]/15 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  {isSearchingOnline ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  <span>{isSearchingOnline ? 'جارٍ البحث في النت...' : 'بحث في النت الآن'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleMergeSelected}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-sm font-semibold text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {selectedPackIds.size > 0
                      ? `دمج المحدد للملف (${selectedPackIds.size})`
                      : 'إضافة كل الجديد للملف'}
                  </span>
                </button>
              </div>
            </div>

            {/* Auto-Online Search & Auto-Merge Options */}
            <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D131C] px-3.5 py-2.5 space-y-2">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.autoSearchOnOpen}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, autoSearchOnOpen: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[#0F5AE5]"
                  />
                  <span>الاتصال بالنت تلقائياً عند البحث أو فتح القسم</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.autoMergeIntoFile}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, autoMergeIntoFile: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[#0F5AE5]"
                  />
                  <span>تنزيل القنوات الجديدة أوتوماتيكي على الملف</span>
                </label>
              </div>

              {!isOnline && (
                <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
                  <WifiOff className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    لا يوجد اتصال بالإنترنت حالياً — يتم عرض قاعدة {LATEST_RELEASE_LABEL} المحفوظة محلياً.
                  </span>
                </div>
              )}

              {isSearchingOnline && (
                <div className="flex items-center gap-2 text-xs text-[#0F5AE5] dark:text-[#6AA2FF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
                  <span>
                    جارٍ الاتصال بالإنترنت للبحث عن أحدث ترددات وقنوات {LATEST_RELEASE_LABEL}{' '}
                    {prefs.autoMergeIntoFile ? 'وتنزيلها تلقائياً على الملف...' : '...'}
                  </span>
                </div>
              )}

              {!isSearchingOnline && onlineError && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-700 dark:text-amber-400">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{onlineError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void runOnlineSearch(updateSatFilter, updateSearch.trim())}
                    className="font-semibold underline hover:text-amber-900 dark:hover:text-amber-200 cursor-pointer shrink-0"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              )}

              {!isSearchingOnline && lastSyncedAt && (
                <div className="space-y-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Globe className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      آخر جلب مباشر من النت: <strong className="font-mono">{formatSyncTime(lastSyncedAt)}</strong>
                      {onlinePacks.length > 0 ? ` · تم حفظ ${onlinePacks.length} تردد مباشر` : ''}
                    </span>
                  </div>
                  {lastSummary && (
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      {lastSummary}
                    </p>
                  )}
                  {onlineSources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>المصادر:</span>
                      {onlineSources.slice(0, 4).map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#0F5AE5] dark:text-[#6AA2FF] hover:underline max-w-[200px] truncate"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate">{src.title || src.url}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={updateSearch}
                  onChange={(e) => setUpdateSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="ابحث بالتردد أو اسم القناة أو القمر (يبحث تلقائياً من النت عند التفعيل)..."
                  className="w-full min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
              <select
                value={updateSatFilter}
                onChange={(e) => setUpdateSatFilter(e.target.value)}
                aria-label="تصفية التحديثات حسب القمر"
                className="min-h-[42px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="all">
                  كل الأقمار ({allAvailablePacks.length} تردد)
                </option>
                {LATEST_SATELLITES_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr} ({catalogCountBySat.get(s.id) ?? 0} تردد)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useArabicNames}
                  onChange={(e) => setUseArabicNames(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#0F5AE5]"
                />
                <span>إضافة القنوات الجديدة بأسمائها العربية تلقائياً</span>
              </label>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">تنزيل كملف:</span>
                <button
                  type="button"
                  onClick={() => handleDownloadPack('sdx')}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#0F5AE5]" />
                  <span>SDX</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPack('satxml')}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#0F5AE5]" />
                  <span>satellites.xml</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPack('csv')}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#0F5AE5]" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPack('txt')}
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-[#0F5AE5]" />
                  <span>TXT</span>
                </button>
              </div>
            </div>
          </section>

          {/* Packs List */}
          <div className="space-y-2.5">
            {visiblePacks.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-8 text-center space-y-2">
                <div className="text-sm text-slate-500">
                  لا توجد ترددات محلية مطابقة لـ «{updateSearch}».
                </div>
                {isOnline && (
                  <button
                    type="button"
                    disabled={isSearchingOnline}
                    onClick={() => void runOnlineSearch(updateSatFilter, updateSearch.trim())}
                    className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-xs font-semibold text-white hover:bg-[#0D4EC7] cursor-pointer"
                  >
                    <Globe className="h-4 w-4" />
                    <span>ابحث عنها الآن في النت</span>
                  </button>
                )}
              </div>
            ) : (
              displayedPacks.map((pack) => {
                const selected = selectedPackIds.has(pack.id);
                const expanded = expandedPackId === pack.id;
                const idKey = `${pack.satellite.id}-${pack.frequency}-${pack.polarity}-${pack.symbolRate}`;
                const tpKey = `${pack.satellite.id}|${pack.frequency}|${pack.polarity}|${pack.symbolRate}`;
                const tpExists =
                  tpLookupSet.idSet.has(idKey) || tpLookupSet.keySet.has(tpKey);
                const missingChCount = pack.channels.filter(
                  (c) =>
                    !chSignalSet.has(
                      `${pack.satellite.id}|${pack.frequency}|${pack.polarity}|${c.sid}`
                    )
                ).length;

                return (
                  <div
                    key={pack.id}
                    className={`rounded-xl border transition-colors overflow-hidden bg-white dark:bg-[#131B26] ${
                      selected
                        ? 'border-[#0F5AE5] ring-1 ring-[#0F5AE5]/30'
                        : pack.source === 'online'
                          ? 'border-emerald-500/40'
                          : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelectPack(pack.id)}
                          aria-label={`تحديد تردد ${pack.frequency} ${pack.polarity}`}
                          className="mt-1 h-4.5 w-4.5 rounded accent-[#0F5AE5] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              dir="ltr"
                              className="font-mono tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100"
                            >
                              {pack.frequency} · {pack.polarity} · {pack.symbolRate}
                            </span>
                            <span
                              className={`text-[11px] font-medium ${
                                pack.source === 'online'
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-[#0F5AE5] dark:text-[#6AA2FF]'
                              }`}
                            >
                              {pack.source === 'online' ? 'مباشر من النت' : pack.updateTag}
                            </span>
                            <span dir="ltr" className="text-[11px] font-mono text-slate-400">
                              {pack.system} · {pack.fec}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {pack.satellite.nameAr} · {pack.note}
                          </div>
                          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {pack.channels.length} قناة · تحديث {pack.updatedAt}
                            {missingChCount === 0 && tpExists ? (
                              <span className="font-sans text-emerald-600 dark:text-emerald-400 mr-2">
                                ✓ مضافة بالكامل
                              </span>
                            ) : (
                              <span className="font-sans text-amber-600 dark:text-amber-400 mr-2">
                                ({missingChCount} قناة جديدة غير مضافة)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 justify-end">
                        <button
                          type="button"
                          onClick={() => setExpandedPackId(expanded ? null : pack.id)}
                          className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span>عرض القنوات</span>
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={missingChCount === 0 && tpExists}
                          onClick={() => onMergeLatestPacks([pack], useArabicNames)}
                          className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-[#0F5AE5] px-3.5 text-xs font-semibold text-white hover:bg-[#0D4EC7] disabled:bg-emerald-600 disabled:opacity-90 disabled:cursor-default cursor-pointer whitespace-nowrap"
                        >
                          {missingChCount === 0 && tpExists ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>مضافة</span>
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              <span>إضافة للملف</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0D131C] px-4 py-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {pack.channels.map((ch) => {
                            const exists = chSignalSet.has(
                              `${pack.satellite.id}|${pack.frequency}|${pack.polarity}|${ch.sid}`
                            );
                            return (
                              <div
                                key={ch.id}
                                className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#131B26] px-3 py-2 text-xs"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                    {useArabicNames ? ch.nameAr : ch.originalName}
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500 shrink-0">
                                    {ch.quality}
                                  </span>
                                </div>
                                <div className="mt-0.5 flex items-center justify-between gap-1 text-[11px] text-slate-400">
                                  <span dir="ltr" className="truncate">
                                    {ch.originalName}
                                  </span>
                                  {exists ? (
                                    <span className="text-emerald-600 dark:text-emerald-400 shrink-0">
                                      موجودة
                                    </span>
                                  ) : (
                                    <span className="text-[#0F5AE5] dark:text-[#6AA2FF] shrink-0">
                                      جديدة
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {visiblePacks.length > displayedPacks.length && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  يُعرض{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {displayedPacks.length}
                  </strong>{' '}
                  من أصل{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {visiblePacks.length}
                  </strong>{' '}
                  تردد
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisiblePackCount((c) => c + PACK_PAGE_SIZE)}
                    className="min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    عرض {Math.min(PACK_PAGE_SIZE, visiblePacks.length - displayedPacks.length)} تردد إضافي
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisiblePackCount(visiblePacks.length)}
                    className="min-h-[38px] rounded-lg bg-[#0F5AE5] px-3 font-semibold text-white hover:bg-[#0D4EC7] cursor-pointer"
                  >
                    عرض الكل ({visiblePacks.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Add Transponder Form */}
          <form
            onSubmit={handleAdd}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              إضافة تردد يدوياً
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              <select
                value={newSat}
                onChange={(e) => setNewSat(e.target.value)}
                className="col-span-2 sm:col-span-2 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-sm text-slate-900 dark:text-slate-100"
              >
                {satellites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value)}
                placeholder="التردد"
                required
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
              <select
                value={newPol}
                onChange={(e) => setNewPol(e.target.value as 'H' | 'V')}
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="V">عمودي (V)</option>
                <option value="H">أفقي (H)</option>
              </select>
              <input
                type="number"
                value={newSr}
                onChange={(e) => setNewSr(e.target.value)}
                placeholder="27500"
                required
                className="min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="min-h-[42px] inline-flex items-center justify-center gap-1 rounded-lg bg-[#0F5AE5] px-3 text-sm font-medium text-white hover:bg-[#0D4EC7] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة</span>
              </button>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="tp-sys"
                  checked={newSys === 'DVB-S2'}
                  onChange={() => setNewSys('DVB-S2')}
                  className="accent-[#0F5AE5]"
                />
                <span>DVB-S2 (HD)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="tp-sys"
                  checked={newSys === 'DVB-S'}
                  onChange={() => setNewSys('DVB-S')}
                  className="accent-[#0F5AE5]"
                />
                <span>DVB-S (SD)</span>
              </label>
            </div>
          </form>

          {/* Filter & List */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                قائمة الترددات ({visibleTps.length})
              </h2>
              <select
                value={satFilter}
                onChange={(e) => setSatFilter(e.target.value)}
                className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-2.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">كل الأقمار</option>
                {satellites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {displayedTps.map((tp) => {
                const count = channelCountByTp.get(tp.id) ?? 0;
                const sat = satMap.get(tp.satelliteId);
                return (
                  <div
                    key={tp.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div
                        dir="ltr"
                        className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 text-right"
                      >
                        {tp.frequency} · {tp.polarity} · {tp.symbolRate}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {sat?.nameAr ?? tp.satelliteId} · {tp.system} · {tp.fec} ·{' '}
                        <span className="font-mono tabular-nums">{count}</span> قناة
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTransponder(tp.id)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      aria-label={`حذف التردد ${tp.frequency} ${tp.polarity}`}
                      title="حذف التردد"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            {visibleTps.length > displayedTps.length && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  يُعرض{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {displayedTps.length}
                  </strong>{' '}
                  من أصل{' '}
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {visibleTps.length}
                  </strong>{' '}
                  تردد
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleTpCount((c) => c + TP_PAGE_SIZE)}
                    className="min-h-[36px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    عرض {Math.min(TP_PAGE_SIZE, visibleTps.length - displayedTps.length)} تردد إضافي
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleTpCount(visibleTps.length)}
                    className="min-h-[36px] rounded-lg bg-[#0F5AE5] px-3 font-semibold text-white hover:bg-[#0D4EC7] cursor-pointer"
                  >
                    عرض الكل ({visibleTps.length})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
