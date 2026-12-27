import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Download,
  FileUp,
  Share2,
  Zap,
} from 'lucide-react';
import { GX_RECEIVER_PROFILES, QUICK_GX_TARGETS } from '../data/gxProfiles';
import { CATEGORIES } from '../data/presets';
import { GxOutputFormat, ProjectState } from '../types';
import { ArabicRenderMode, transformArabicForReceiver } from '../utils/arabicShaper';
import {
  exportCsv,
  exportEnigma2Bouquet,
  exportGxReceiverPackage,
  exportGxXml,
  exportM3u,
  exportSdx,
  exportTxtList,
  exportXml,
  shareOrDownloadFile,
  triggerDownload,
} from '../utils/sunplusFileEngine';

import { GxQmaxPatchPanel } from './GxQmaxPatchPanel';

interface ConverterViewProps {
  project: ProjectState;
  onUploadFile: (file: File) => void;
  onMergeExternalFile: (
    file: File,
    duplicatePolicy: 'keep_all' | 'skip_exact_duplicates'
  ) => void;
  onMergeParsedData: (
    incoming: Partial<ProjectState>,
    sourceLabel: string,
    duplicatePolicy: 'keep_all' | 'skip_exact_duplicates'
  ) => void;
  onLoadStructuredForEdit: (incoming: Partial<ProjectState>, fileName: string) => void;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

type GroupFilter = 'all' | 'gx' | 'sunplus_ali' | 'universal';

const ARABIC_MODES: Array<{ id: ArabicRenderMode; label: string; hint: string }> = [
  { id: 'normal', label: 'عادي (UTF-8 متصل)', hint: 'لريسفرات HD الحديثة ونوفا' },
  { id: 'shaped_reversed', label: 'مشبّك ومعكوس (كيوماكس/GX6605)', hint: 'لو العربي بيظهر مفصول ومعكوس' },
  { id: 'reversed', label: 'معكوس فقط', hint: 'لو الحروف مشبّكة لكن الترتيب معكوس' },
  { id: 'shaped', label: 'مشبّك فقط', hint: 'لو الترتيب سليم لكن الحروف مفصولة' },
];

export const ConverterView: React.FC<ConverterViewProps> = ({
  project,
  onUploadFile,
  onMergeExternalFile,
  onMergeParsedData,
  onLoadStructuredForEdit,
  onNotify,
}) => {
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('all');
  const [target, setTarget] = useState<GxOutputFormat>('qmax_bin');
  const [customExt, setCustomExt] = useState<string>('bin');
  const [arabicMode, setArabicMode] = useState<ArabicRenderMode>('shaped_reversed');
  const [maxLen, setMaxLen] = useState<number>(20);
  const fileRef = useRef<HTMLInputElement>(null);

  const categoryLabels = useMemo(() => {
    const map: Record<string, string> = {};
    CATEGORIES.forEach((c) => {
      map[c.id] = c.label;
    });
    return map;
  }, []);

  const filteredProfiles = useMemo(() => {
    if (groupFilter === 'all') return GX_RECEIVER_PROFILES;
    return GX_RECEIVER_PROFILES.filter((p) => p.group === groupFilter);
  }, [groupFilter]);

  const selectedMeta =
    GX_RECEIVER_PROFILES.find((f) => f.id === target) ?? GX_RECEIVER_PROFILES[0];

  const activeExt =
    selectedMeta.altExtensions && selectedMeta.altExtensions.includes(customExt)
      ? customExt
      : selectedMeta.ext;

  const handleSelectTarget = (formatId: GxOutputFormat) => {
    setTarget(formatId);
    const meta = GX_RECEIVER_PROFILES.find((p) => p.id === formatId);
    if (meta) {
      setCustomExt(meta.ext);
      if (meta.recommendedArabicMode) setArabicMode(meta.recommendedArabicMode);
      if (meta.recommendedMaxLen !== undefined) setMaxLen(meta.recommendedMaxLen);
    }
  };

  const sampleChannelName = project.channels[0]?.name || 'القرآن الكريم';
  const shapedSample = transformArabicForReceiver(sampleChannelName, arabicMode);

  const buildShapedProject = (
    overrideArabic: ArabicRenderMode = arabicMode,
    overrideMaxLen: number = maxLen
  ): ProjectState => ({
    ...project,
    channels: project.channels.map((ch) => {
      const transformed = transformArabicForReceiver(ch.name, overrideArabic);
      const clipped =
        overrideMaxLen > 0 && transformed.length > overrideMaxLen
          ? transformed.slice(0, overrideMaxLen).trim()
          : transformed;
      return { ...ch, name: clipped };
    }),
  });

  const buildPayload = (
    overrideFormat: GxOutputFormat = target,
    overrideExt?: string
  ): { data: BlobPart; fileName: string; mime: string } => {
    const meta =
      GX_RECEIVER_PROFILES.find((f) => f.id === overrideFormat) ?? GX_RECEIVER_PROFILES[0];
    const usedArabic =
      overrideFormat === target ? arabicMode : (meta.recommendedArabicMode ?? 'normal');
    const usedMaxLen =
      overrideFormat === target ? maxLen : (meta.recommendedMaxLen ?? 24);
    const ext = overrideExt ?? (overrideFormat === target ? activeExt : meta.ext);

    const base =
      (project.projectName || 'receiver_channels').replace(/[\\/:*?"<>|]/g, '_').trim() ||
      'receiver_channels';

    const toBuf = (bytes: Uint8Array) =>
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

    if (meta.magic) {
      const suffix = overrideFormat.replace(/_(bin|chl|udf|db)$/, '');
      return {
        data: toBuf(exportGxReceiverPackage(project, overrideFormat, usedArabic, usedMaxLen)),
        fileName: `${base}_${suffix}.${ext}`,
        mime: meta.mime,
      };
    }

    const shapedProj = buildShapedProject(usedArabic, usedMaxLen);
    if (overrideFormat === 'gx_xml') {
      return {
        data: exportGxXml(shapedProj, 'normal'),
        fileName: `${base}_gx.xml`,
        mime: meta.mime,
      };
    }
    if (overrideFormat === 'sdx') {
      return { data: exportSdx(shapedProj), fileName: `${base}.sdx`, mime: meta.mime };
    }
    if (overrideFormat === 'xml') {
      return { data: exportXml(shapedProj), fileName: `${base}.xml`, mime: meta.mime };
    }
    if (overrideFormat === 'm3u') {
      return {
        data: exportM3u(shapedProj, categoryLabels),
        fileName: `${base}.m3u`,
        mime: meta.mime,
      };
    }
    if (overrideFormat === 'bouquet') {
      return {
        data: exportEnigma2Bouquet(shapedProj),
        fileName: `userbouquet.${base}.tv`,
        mime: meta.mime,
      };
    }
    if (overrideFormat === 'txt') {
      return {
        data: exportTxtList(shapedProj, categoryLabels),
        fileName: `${base}.txt`,
        mime: meta.mime,
      };
    }
    if (overrideFormat === 'csv') {
      return { data: exportCsv(shapedProj), fileName: `${base}.csv`, mime: meta.mime };
    }
    return {
      data: JSON.stringify(shapedProj, null, 2),
      fileName: `${base}.json`,
      mime: meta.mime,
    };
  };

  const previewText = useMemo(() => {
    if (selectedMeta.magic) {
      const bytes = exportGxReceiverPackage(project, target, arabicMode, maxLen);
      const preview = Array.from(bytes.subarray(0, 64))
        .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
        .join(' ');
      return `الجهاز المستهدف: ${selectedMeta.label}\nتوقيع القاعدة: ${selectedMeta.magic} · الامتداد: .${activeExt} · الحجم: ${bytes.length} بايت\nوضع العربية: ${arabicMode} · أقصى طول: ${maxLen || 'بدون قص'}\nترويسة HEX:\n${preview}`;
    }

    const shapedProj = buildShapedProject();
    let full = '';
    if (target === 'gx_xml') full = exportGxXml(shapedProj, 'normal');
    else if (target === 'sdx') full = exportSdx(shapedProj);
    else if (target === 'xml') full = exportXml(shapedProj);
    else if (target === 'm3u') full = exportM3u(shapedProj, categoryLabels);
    else if (target === 'bouquet') full = exportEnigma2Bouquet(shapedProj);
    else if (target === 'txt') full = exportTxtList(shapedProj, categoryLabels);
    else if (target === 'csv') full = exportCsv(shapedProj).replace(/^\uFEFF/, '');
    else full = JSON.stringify(shapedProj, null, 2);

    const lines = full.split(/\r?\n/);
    return (
      lines.slice(0, 16).join('\n') +
      (lines.length > 16 ? `\n... (+${lines.length - 16} سطر)` : '')
    );
  }, [target, selectedMeta, activeExt, project, categoryLabels, arabicMode, maxLen]);

  const handleDownload = () => {
    const { data, fileName, mime } = buildPayload();
    triggerDownload(data, fileName, mime);
    onNotify(`تم التحويل وتنزيل ${fileName}`, 'success');
  };

  const handleQuickDownload = (formatId: GxOutputFormat) => {
    const { data, fileName, mime } = buildPayload(formatId);
    triggerDownload(data, fileName, mime);
    onNotify(`تحويل سريع: تم تنزيل ${fileName}`, 'success');
  };

  const handleShare = async () => {
    const { data, fileName, mime } = buildPayload();
    const res = await shareOrDownloadFile(data, fileName, mime);
    if (res === 'shared') {
      onNotify(`تم فتح قائمة المشاركة لإرسال ${fileName}`, 'success');
    } else {
      onNotify(`تم تنزيل ${fileName}`, 'info');
    }
  };

  return (
    <div className="space-y-4">
      {/* Step 1: Source */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            1. الملف المصدر (صن بلس ← جميع أجهزة GX)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            الحالي:{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {project.projectName}
            </strong>{' '}
            · <span className="font-mono tabular-nums">{project.channels.length}</span> قناة ·{' '}
            <span className="font-mono tabular-nums">{project.transponders.length}</span> تردد
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".bin,.db,.sdx,.udf,.chl,.xml,.m3u,.m3u8,.csv,.json"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUploadFile(f);
            e.target.value = '';
          }}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-4 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
        >
          <FileUp className="h-4 w-4 text-[#0F5AE5]" />
          <span>رفع ملف صن بلس / GX</span>
        </button>
      </section>

      {/* Quick one-click GX conversion strip */}
      <section className="rounded-xl border border-[#0F5AE5]/25 bg-[#0F5AE5]/[0.05] dark:bg-[#0F5AE5]/10 p-3.5 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F5AE5] dark:text-[#86B4FF]">
          <Zap className="h-4 w-4" />
          <span>تحويل وتنزيل سريع لأشهر أجهزة الجي إكس (GX)</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {QUICK_GX_TARGETS.map((id) => {
            const meta = GX_RECEIVER_PROFILES.find((p) => p.id === id);
            if (!meta) return null;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickDownload(id)}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131B26] px-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-[#0F5AE5] hover:text-[#0F5AE5] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#0F5AE5]" />
                <span className="truncate">
                  {id === 'qmax_bin'
                    ? 'كيوماكس Qmax 999'
                    : id === 'nova_bin'
                      ? 'نوفا Nova I-Mac'
                      : id === 'gx6605_bin'
                        ? 'جي إكس GX6605'
                        : 'سيناتور / تايجر GX'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* GX Qmax Direct File & Software Patch Editor */}
      <GxQmaxPatchPanel
        onMergeExternal={onMergeExternalFile}
        onMergeParsedData={onMergeParsedData}
        onLoadStructuredForEdit={onLoadStructuredForEdit}
        onNotify={onNotify}
      />

      {/* Step 2: Target Receiver Format */}
      <section className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-0.5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            2. اختر الرسيفر أو الصيغة المستهدفة
          </h2>
          <div className="flex items-center gap-1 overflow-x-auto studio-scroll">
            {(
              [
                ['all', 'الكل'],
                ['gx', 'كيوماكس ونوفا وGX'],
                ['sunplus_ali', 'صن بلس وألي'],
                ['universal', 'صيغ عامة'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGroupFilter(id)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  groupFilter === id
                    ? 'bg-[#0F5AE5] text-white'
                    : 'bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredProfiles.map((opt) => {
            const active = target === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectTarget(opt.id)}
                className={`min-h-[92px] rounded-xl border p-3.5 text-right transition-colors cursor-pointer flex flex-col justify-between ${
                  active
                    ? 'border-[#0F5AE5] bg-[#0F5AE5]/[0.08] dark:bg-[#0F5AE5]/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                      {opt.label}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      {opt.magic ? `${opt.magic} · ` : ''}.{opt.ext}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-[#0F5AE5] dark:text-[#6AA2FF]">
                    {opt.models}
                  </div>
                </div>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-0.5">
          ملاحظة فنية مهمة: يولّد المحوّل حزم قواعد قنوات منظمة مع توقيعات مخصصة لكل عائلة (<span className="font-mono">QM99</span> لكيوماكس، <span className="font-mono">NOVA</span> لنوفا، <span className="font-mono">GXDB</span> لـ GX6605/3235، <span className="font-mono">GXST</span> لسيناتور وستارسات، <span className="font-mono">SUNP</span> لصن بلس) مع CRC32 وضبط الحروف العربية تلقائياً. أما فلاشات السوفت الكاملة المشفرة بـ LZMA فتحتاج أداة المصنع الرسمية أو ملف القنوات SDX/XML.
        </p>
      </section>

      {/* Step 3: Arabic Letter Shaping / Extension / Length */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              3. ترتيب وتشبيك الحروف العربية
            </span>
            <select
              value={arabicMode}
              onChange={(e) => setArabicMode(e.target.value as ArabicRenderMode)}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {ARABIC_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} — {m.hint}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              الحد الأقصى لطول اسم القناة
            </span>
            <select
              value={maxLen}
              onChange={(e) => setMaxLen(Number(e.target.value))}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
            >
              <option value={16}>16 حرف (فلاشات قديمة)</option>
              <option value={20}>20 حرف (كيوماكس / GX6605)</option>
              <option value={22}>22 حرف (نوفا Nova)</option>
              <option value={24}>24 حرف (الافتراضي الحديث)</option>
              <option value={32}>32 حرف</option>
              <option value={0}>بدون قص</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              امتداد الملف الناتج
            </span>
            <select
              value={activeExt}
              disabled={!selectedMeta.altExtensions}
              onChange={(e) => setCustomExt(e.target.value)}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100 disabled:opacity-60"
            >
              {(selectedMeta.altExtensions ?? [selectedMeta.ext]).map((ext) => (
                <option key={ext} value={ext}>
                  .{ext}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-[#0D131C] border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-sm">
          <span className="text-xs text-slate-500 dark:text-slate-400">معاينة الاسم الناتج:</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {shapedSample}
          </span>
        </div>
      </section>

      {/* Step 4: Preview & Save */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-[#0F5AE5] shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              معاينة الناتج ({selectedMeta.label})
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-4 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
              <span>مشاركة الملف</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-5 text-sm font-semibold text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>تحويل وتنزيل .{activeExt}</span>
            </button>
          </div>
        </div>

        <pre
          dir="ltr"
          className="p-4 bg-slate-50 dark:bg-[#0D131C] text-xs font-mono text-slate-700 dark:text-slate-300 overflow-x-auto max-h-[260px] leading-relaxed whitespace-pre"
        >
          {previewText}
        </pre>
      </section>
    </div>
  );
};
