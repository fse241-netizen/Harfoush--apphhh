import React, { useMemo, useRef, useState } from 'react';
import {
  FileUp,
  HardDrive,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { BinaryInspection, BinaryStringCandidate, Channel, ProjectState } from '../types';
import { ArabicRenderMode, transformArabicForReceiver } from '../utils/arabicShaper';
import {
  encodeTextBytes,
  formatBytes,
  inspectBinaryBuffer,
  parseGxXmlText,
  parseSdxImport,
  patchOriginalBinaryBuffer,
  triggerDownload,
} from '../utils/sunplusFileEngine';

interface GxQmaxPatchPanelProps {
  onMergeExternal: (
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

interface EditableSlot extends BinaryStringCandidate {
  editedText: string;
}

export const GxQmaxPatchPanel: React.FC<GxQmaxPatchPanelProps> = ({
  onMergeExternal,
  onMergeParsedData,
  onLoadStructuredForEdit,
  onNotify,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const rawBufRef = useRef<ArrayBuffer | null>(null);

  const [inspection, setInspection] = useState<BinaryInspection | null>(null);
  const [structuredData, setStructuredData] = useState<Partial<ProjectState> | null>(null);
  const [slots, setSlots] = useState<EditableSlot[]>([]);
  const [search, setSearch] = useState<string>('');
  const [encoding, setEncoding] = useState<'utf-8' | 'windows-1256'>('utf-8');
  const [arabicMode, setArabicMode] = useState<ArabicRenderMode>('shaped_reversed');
  const [recalcCrc, setRecalcCrc] = useState<boolean>(true);
  const [duplicatePolicy, setDuplicatePolicy] = useState<'keep_all' | 'skip_exact_duplicates'>(
    'keep_all'
  );

  const handlePickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    try {
      if (ext === 'bin' || ext === 'chl' || ext === 'db' || ext === 'udf' || ext === 'abs') {
        const buffer = await file.arrayBuffer();
        const result = inspectBinaryBuffer(file.name, buffer);
        setInspection(result.inspection);

        if (result.inspection.formatKind === 'sunplus_structured' && result.structuredProject) {
          rawBufRef.current = null;
          setStructuredData(result.structuredProject);
          setSlots([]);
          onNotify(
            `تم فتح ملف ${result.inspection.detectedFamilyLabel || 'GX Qmax'} (${result.structuredProject.channels?.length ?? 0} قناة)`,
            'success'
          );
          return;
        }

        if (result.candidates.length > 0) {
          rawBufRef.current = buffer;
          setStructuredData(null);
          setSlots(result.candidates.map((c) => ({ ...c, editedText: c.rawText })));
          onNotify(
            `تم اكتشاف ${result.candidates.length} خانة قناة قابلة للتعديل داخل ${file.name}`,
            'success'
          );
        } else {
          rawBufRef.current = null;
          setStructuredData(null);
          setSlots([]);
          onNotify(
            'تم فحص الملف — القسم الأساسي مضغوط أو لا يحتوي خانات قنوات نصية ظاهرة',
            'warning'
          );
        }
      } else if (ext === 'xml') {
        const text = await file.text();
        const parsed = parseGxXmlText(text);
        if (!parsed.channels?.length) {
          onMergeExternal(file, duplicatePolicy);
          return;
        }
        rawBufRef.current = null;
        setSlots([]);
        setStructuredData(parsed);
        setInspection({
          fileName: file.name,
          fileSizeBytes: new TextEncoder().encode(text).length,
          crc32Hex: 'XML',
          magicAscii: 'GXDB',
          magicHex: 'XML',
          detectedFlashTier: 'GX Qmax XML Database',
          detectedFamilyLabel: 'ملف XML لأجهزة GX Qmax',
          formatKind: 'sunplus_structured',
          headerHexPreview: text.slice(0, 80).replace(/\s+/g, ' '),
          stringCandidatesCount: parsed.channels.length,
        });
        onNotify(`تمت قراءة ${parsed.channels.length} قناة من ملف GX XML`, 'success');
      } else if (ext === 'sdx') {
        const text = await file.text();
        const parsed = parseSdxImport(text);
        if (!parsed.channels?.length) throw new Error('empty sdx');
        rawBufRef.current = null;
        setSlots([]);
        setStructuredData(parsed);
        setInspection({
          fileName: file.name,
          fileSizeBytes: new TextEncoder().encode(text).length,
          crc32Hex: 'SDX',
          magicAscii: 'SDX',
          magicHex: 'SDX',
          detectedFlashTier: 'SDX Channel File',
          detectedFamilyLabel: 'ملف تبادل قنوات SDX',
          formatKind: 'sunplus_structured',
          headerHexPreview: text.slice(0, 80).replace(/\s+/g, ' '),
          stringCandidatesCount: parsed.channels.length,
        });
        onNotify(`تمت قراءة ${parsed.channels.length} قناة من ملف SDX`, 'success');
      } else {
        onMergeExternal(file, duplicatePolicy);
      }
    } catch {
      onNotify('تعذّر قراءة الملف — تأكد من سلامة الصيغة', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const filteredSlots = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return slots;
    return slots.filter(
      (s) =>
        s.rawText.toLowerCase().includes(q) ||
        s.editedText.toLowerCase().includes(q) ||
        `0x${s.offset.toString(16)}`.includes(q)
    );
  }, [slots, search]);

  const modifiedCount = useMemo(
    () => slots.filter((s) => s.editedText !== s.rawText).length,
    [slots]
  );

  const handleResetSlot = (offset: number) => {
    setSlots((prev) =>
      prev.map((s) => (s.offset === offset ? { ...s, editedText: s.rawText } : s))
    );
  };

  const handleResetAll = () => {
    setSlots((prev) => prev.map((s) => ({ ...s, editedText: s.rawText })));
    onNotify('تمت استعادة جميع أسماء القنوات الأصلية داخل الملف', 'info');
  };

  const handlePatchDownload = () => {
    if (!rawBufRef.current || !inspection) return;
    const mappedChannels: Channel[] = slots.map((s, idx) => {
      const transformed = transformArabicForReceiver(s.editedText, arabicMode);
      return {
        id: `patch-${s.offset}`,
        number: idx + 1,
        name: transformed,
        originalName: s.rawText,
        satelliteId: 'nilesat-7w',
        transponderId: `bin-${s.offset}`,
        frequency: 0,
        polarity: 'V',
        symbolRate: 27500,
        serviceType: 'TV',
        quality: s.rawText.toUpperCase().includes('HD') ? 'HD' : 'SD',
        encrypted: false,
        locked: false,
        skipped: false,
        category: 'general',
        favorites: [],
        sid: idx + 1,
        vpid: 0,
        apid: 0,
        pcrPid: 0,
        binaryOffset: s.offset,
        binaryMaxBytes: s.maxBytes,
      };
    });

    const { patchedBytes, patchedCount, newCrcHex } = patchOriginalBinaryBuffer(
      rawBufRef.current,
      mappedChannels,
      encoding,
      recalcCrc
    );

    const outBuf = patchedBytes.buffer.slice(
      patchedBytes.byteOffset,
      patchedBytes.byteOffset + patchedBytes.byteLength
    ) as ArrayBuffer;

    triggerDownload(outBuf, `patched_gx_${inspection.fileName}`, 'application/octet-stream');
    onNotify(
      `تم تعديل ${patchedCount} خانة داخل ${inspection.fileName} · CRC32: ${newCrcHex}`,
      'success'
    );
  };

  const handleMergeSlots = () => {
    if (slots.length === 0 || !inspection) return;
    const incomingChannels: Channel[] = slots.map((s, idx) => ({
      id: `gx-dump-${s.offset}-${idx}`,
      number: idx + 1,
      name: s.editedText.trim() || s.rawText,
      originalName: s.rawText,
      satelliteId: 'nilesat-7w',
      transponderId: `gx-dump-${s.offset}`,
      frequency: 0,
      polarity: 'V',
      symbolRate: 27500,
      serviceType: 'TV',
      quality: s.rawText.toUpperCase().includes('HD') ? 'HD' : 'SD',
      encrypted: false,
      locked: false,
      skipped: false,
      category: 'general',
      favorites: [],
      sid: idx + 1,
      vpid: 0,
      apid: 0,
      pcrPid: 0,
      binaryOffset: s.offset,
      binaryMaxBytes: s.maxBytes,
    }));
    onMergeParsedData({ channels: incomingChannels }, inspection.fileName, duplicatePolicy);
  };

  return (
    <section
      data-testid="gx-qmax-patch-panel"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden"
    >
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            تعديل ملفات وسوفت GX Qmax (فحص وتعديل آمن)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ارفع ملف كيوماكس أو GX (<span dir="ltr" className="inline-block font-mono">.bin · .chl · .db · .udf · .xml · .sdx</span>) لتعديل أسماء القنوات داخل الملف مباشرة أو دمجها بدون أي حذف
          </p>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".bin,.chl,.db,.udf,.abs,.xml,.sdx,.m3u,.m3u8,.csv,.json"
          onChange={handlePickFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileUp className="h-4 w-4" />
          <span>فتح ملف GX Qmax</span>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Safe scope note */}
        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>
            يقوم التعديل المباشر بتحديث خانات أسماء القنوات الظاهرة في نفس موقعها وحجمها مع إعادة حساب CRC32 دون المساس بقطاع الإقلاع أو التشفير. أما أقسام النظام المضغوطة بـ LZMA فتتطلب أداة المصنع الرسمية.
          </span>
        </div>

        {!inspection && (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131C]/60 px-4 py-6 text-center space-y-1">
            <HardDrive className="h-6 w-6 text-slate-400 mx-auto" />
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
              اختر ملف GX Qmax لبدء التعديل أو الدمج
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              يدعم قواعد القنوات QM99 وGXDB وNOVA وGXST وملفات GX XML وملفات السوفت الخام القابلة للقراءة.
            </p>
          </div>
        )}

        {inspection && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] p-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-900 dark:text-slate-100 font-mono">
                {inspection.fileName}
              </span>
              <span dir="ltr" className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(inspection.fileSizeBytes)} · CRC32: {inspection.crc32Hex}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
              <span>{inspection.detectedFlashTier}</span>
              <span aria-hidden="true">·</span>
              <span>
                التوقيع: <span className="font-mono font-semibold">{inspection.magicAscii}</span>
                {inspection.detectedFamilyLabel ? ` (${inspection.detectedFamilyLabel})` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                قنوات مكتشفة:{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {inspection.stringCandidatesCount}
                </span>
              </span>
              {inspection.compressionHint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 dark:text-amber-400 font-medium">
                    {inspection.compressionHint}
                  </span>
                </>
              )}
            </div>

            {inspection.formatKind === 'compressed_or_encrypted' && (
              <p className="text-amber-700 dark:text-amber-400 leading-relaxed pt-1">
                هذا الملف مضغوط ({inspection.compressionHint}) ولا يحتوي على خانات قنوات نصية غير مضغوطة. لتعديل القنوات، صدّر قائمة القنوات بصيغة UserDB أو XML أو SDX من الجهاز ثم افتحها هنا.
              </p>
            )}

            {/* Structured GX Qmax Actions */}
            {structuredData && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duplicatePolicy === 'keep_all'}
                    onChange={(e) =>
                      setDuplicatePolicy(e.target.checked ? 'keep_all' : 'skip_exact_duplicates')
                    }
                    className="h-4 w-4 rounded accent-[#0F5AE5]"
                  />
                  <span>الاحتفاظ بجميع القنوات عند الدمج (بدون أي حذف)</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onMergeParsedData(structuredData, inspection.fileName, duplicatePolicy)
                    }
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F5AE5] px-3.5 text-xs font-semibold text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
                  >
                    <PlusCircle className="h-4 w-4" />
                    <span>إضافة ودمج بدون حذف</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadStructuredForEdit(structuredData, inspection.fileName)}
                    className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131B26] px-3.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    <span>فتح الملف للتعديل الكامل</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Raw Binary Channel Slot Patch Editor */}
        {slots.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  البحث داخل خانات السوفت
                </span>
                <div className="relative mt-1">
                  <Search className="h-4 w-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث باسم قناة أو عنوان 0x..."
                    className="w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] pr-9 pl-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  معالجة العربي عند الكتابة
                </span>
                <select
                  value={arabicMode}
                  onChange={(e) => setArabicMode(e.target.value as ArabicRenderMode)}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="shaped_reversed">مشبّك ومعكوس (كيوماكس / GX)</option>
                  <option value="normal">عادي (UTF-8 متصل)</option>
                  <option value="reversed">معكوس فقط</option>
                  <option value="shaped">مشبّك فقط</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  الترميز
                </span>
                <select
                  value={encoding}
                  onChange={(e) => setEncoding(e.target.value as 'utf-8' | 'windows-1256')}
                  className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
                >
                  <option value="utf-8">UTF-8</option>
                  <option value="windows-1256">Windows-1256</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recalcCrc}
                    onChange={(e) => setRecalcCrc(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0F5AE5]"
                  />
                  <span>إعادة حساب CRC32 عند الحفظ</span>
                </label>
                <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  معدّل: {modifiedCount} / {slots.length}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {modifiedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>تراجع الكل</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleMergeSlots}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-[#0F5AE5]/40 bg-[#0F5AE5]/[0.06] px-3.5 text-xs font-semibold text-[#0F5AE5] dark:text-[#86B4FF] hover:bg-[#0F5AE5]/15 whitespace-nowrap cursor-pointer"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>دمج في القائمة بدون حذف</span>
                </button>
                <button
                  type="button"
                  onClick={handlePatchDownload}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                >
                  <HardDrive className="h-4 w-4" />
                  <span>تنزيل السوفت المعدّل (Patch BIN)</span>
                </button>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-x-auto max-h-[340px] studio-scroll">
              <table className="w-full text-right text-xs">
                <thead className="sticky top-0 bg-slate-100 dark:bg-[#0D131C] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">الموقع (Offset)</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">الاسم الأصلي</th>
                    <th className="py-2.5 px-3 font-semibold min-w-[200px]">الاسم بعد التعديل</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">الحجم بالبايت</th>
                    <th className="py-2.5 px-3 font-semibold whitespace-nowrap">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredSlots.map((slot) => {
                    const shapedPreview = transformArabicForReceiver(slot.editedText, arabicMode);
                    const usedBytes = encodeTextBytes(shapedPreview, encoding).length;
                    const overLimit = usedBytes > slot.maxBytes;
                    const changed = slot.editedText !== slot.rawText;
                    return (
                      <tr
                        key={slot.offset}
                        className={
                          changed
                            ? 'bg-[#0F5AE5]/[0.04] dark:bg-[#0F5AE5]/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td
                          dir="ltr"
                          className="py-2 px-3 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap"
                        >
                          0x{slot.offset.toString(16).toUpperCase().padStart(6, '0')}
                        </td>
                        <td
                          dir="ltr"
                          className="py-2 px-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap"
                        >
                          {slot.rawText}
                        </td>
                        <td className="py-1.5 px-3">
                          <input
                            type="text"
                            aria-label={`تعديل قناة ${slot.rawText}`}
                            value={slot.editedText}
                            onChange={(e) =>
                              setSlots((prev) =>
                                prev.map((s) =>
                                  s.offset === slot.offset ? { ...s, editedText: e.target.value } : s
                                )
                              )
                            }
                            className={`w-full min-h-[36px] rounded-md border px-2.5 text-xs bg-white dark:bg-[#0D131C] text-slate-900 dark:text-slate-100 ${
                              overLimit
                                ? 'border-red-500 focus:outline-red-500'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          />
                        </td>
                        <td
                          dir="ltr"
                          className={`py-2 px-3 font-mono tabular-nums whitespace-nowrap ${
                            overLimit
                              ? 'text-red-600 dark:text-red-400 font-semibold'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {usedBytes} / {slot.maxBytes} B
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={!changed}
                            onClick={() => handleResetSlot(slot.offset)}
                            className="text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#0F5AE5] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            استعادة
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
