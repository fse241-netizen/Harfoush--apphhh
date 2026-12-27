import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Cpu,
  Download,
  FileCode2,
  FilePlus2,
  FileUp,
  Info,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  analyzeSoftGxDumpReadOnly,
  brandToLogoAdapter,
  buildSoftGxExportFilename,
  exportSoftGxPackage,
  getSoftGxBrand,
  SOFT_GX_BRANDS,
  SOFT_GX_DEFAULT_AUTHOR,
  SoftGxDumpReport,
} from '../data/softGx';
import { ProjectState } from '../types';
import {
  exportGxXml,
  exportSdx,
  formatBytes,
  triggerDownload,
} from '../utils/sunplusFileEngine';
import { BootLogoStudio } from './BootLogoStudio';

interface SoftGxViewProps {
  project: ProjectState;
  onApplyBrandSettings: (patch: {
    chipProfileId: string;
    encoding: 'utf-8' | 'windows-1256';
    maxLength: number;
    ownerName?: string;
  }) => void;
  onMergeExternalFile: (
    file: File,
    duplicatePolicy: 'keep_all' | 'skip_exact_duplicates'
  ) => void;
  onOpenGxPatchEditor: () => void;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

export const SoftGxView: React.FC<SoftGxViewProps> = ({
  project,
  onApplyBrandSettings,
  onMergeExternalFile,
  onOpenGxPatchEditor,
  onNotify,
}) => {
  const [brandId, setBrandId] = useState<string>('qmax');
  const [authorLabel, setAuthorLabel] = useState<string>(SOFT_GX_DEFAULT_AUTHOR);
  const [dumpReport, setDumpReport] = useState<SoftGxDumpReport | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);

  const inspectFileRef = useRef<HTMLInputElement | null>(null);
  const mergeFileRef = useRef<HTMLInputElement | null>(null);

  const selectedBrand = getSoftGxBrand(brandId);
  const logoAdapter = useMemo(() => brandToLogoAdapter(selectedBrand), [selectedBrand]);

  const handleApplyBrand = () => {
    onApplyBrandSettings({
      chipProfileId: selectedBrand.projectChipProfileId,
      encoding: selectedBrand.recommendedEncoding,
      maxLength: selectedBrand.recommendedMaxLen,
      ownerName: authorLabel.trim() || SOFT_GX_DEFAULT_AUTHOR,
    });
    onNotify(
      `تم تطبيق إعدادات Soft GX — ${selectedBrand.nameAr} (${selectedBrand.recommendedMaxLen} حرف)`,
      'success'
    );
  };

  const handleExport = (kind: 'bin' | 'gx_xml' | 'sdx') => {
    if (kind === 'bin') {
      const bytes = exportSoftGxPackage(project, selectedBrand, authorLabel);
      const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      const fileName = buildSoftGxExportFilename(authorLabel, selectedBrand, selectedBrand.primaryExt);
      triggerDownload(buf, fileName, 'application/octet-stream');
      onNotify(`تم تنزيل ${fileName} بتوقيع ${selectedBrand.magic} مع CRC32`, 'success');
      return;
    }
    if (kind === 'gx_xml') {
      const fileName = buildSoftGxExportFilename(authorLabel, selectedBrand, 'xml');
      triggerDownload(
        exportGxXml(project, selectedBrand.arabicMode),
        fileName,
        'application/xml;charset=utf-8'
      );
      onNotify(`تم تنزيل ${fileName}`, 'success');
      return;
    }
    const fileName = buildSoftGxExportFilename(authorLabel, selectedBrand, 'sdx');
    triggerDownload(exportSdx(project), fileName, 'text/plain;charset=utf-8');
    onNotify(`تم تنزيل ${fileName}`, 'success');
  };

  const handleInspectDump = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    try {
      const buffer = await file.arrayBuffer();
      const report = await analyzeSoftGxDumpReadOnly(file.name, buffer);
      setDumpReport(report);
      onNotify(`تم فحص ${file.name} محلياً (قراءة فقط)`, 'success');
    } catch {
      onNotify('تعذّر قراءة الملف المحدد', 'error');
    } finally {
      setAnalyzing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Honest Legal Scope Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#0F5AE5]/10 dark:bg-[#0F5AE5]/20 flex items-center justify-center shrink-0 mt-0.5">
            <Shield className="h-5 w-5 text-[#0F5AE5] dark:text-[#6AA2FF]" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Soft GX — كيوماكس · نوفا ستار · نت · سيناتور (Dadilsoft)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
              مجموعة أدوات آمنة لتجهيز قواعد القنوات وتخصيص شاشة الإقلاع وفحص ملفات السوفت الاحتياطية لأجهزة GX. لا تولّد المنصة ملفات فلاش مصنعية كاملة، ولا تتضمن أي بروتوكولات شيرنج أو ناشير.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenGxPatchEditor}
          className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3.5 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeftRight className="h-4 w-4 text-[#0F5AE5]" />
          <span>محرّر ملفات GX Qmax</span>
        </button>
      </section>

      {/* 1. Brand Selector + Specs */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              1. اختر عائلة Soft GX
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              اختر الجهاز لعرض التوقيع المناسب وطريقة تشبيك الحروف العربية وإرشادات التحديث الآمن
            </p>
          </div>
          <button
            type="button"
            onClick={handleApplyBrand}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>تطبيق إعدادات {selectedBrand.nameAr}</span>
          </button>
        </div>

        <div
          className="grid grid-cols-2 lg:grid-cols-4 gap-2"
          role="group"
          aria-label="اختيار عائلة Soft GX"
        >
          {SOFT_GX_BRANDS.map((brand) => {
            const active = brand.id === brandId;
            return (
              <button
                key={brand.id}
                type="button"
                aria-pressed={active}
                onClick={() => setBrandId(brand.id)}
                className={`min-h-[60px] rounded-lg border px-3.5 py-2.5 text-right transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0F5AE5] bg-[#0F5AE5]/[0.08] dark:bg-[#0F5AE5]/20'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-[#0D131C] hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {brand.nameAr}
                  </span>
                  <span className="font-mono text-[11px] text-[#0F5AE5] dark:text-[#86B4FF] shrink-0">
                    {brand.magic}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {brand.nameEn}
                </div>
              </button>
            );
          })}
        </div>

        {/* Specs Grid */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
            <div className="col-span-2 sm:col-span-3">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الموديلات المدعومة</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.models}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">المعالجات الشائعة</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold font-mono text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.chipsets}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">سعة الفلاشة (SPI)</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.flashSizes.join(' / ')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الذاكرة العشوائية</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.ram}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">شرائح الواي فاي</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold font-mono text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.wifiChips.join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">طول اسم القناة الموصى به</div>
              <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {selectedBrand.recommendedMaxLen} حرف
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">توقيع قاعدة القنوات</div>
              <div dir="ltr" className="mt-0.5 text-sm font-semibold font-mono text-slate-900 dark:text-slate-100 text-right">
                {selectedBrand.magic} · .{selectedBrand.primaryExt}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Info className="h-4 w-4 text-[#0F5AE5]" />
              <span>إرشادات {selectedBrand.nameAr} الآمنة عبر USB</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {selectedBrand.notes}
            </p>
            <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
              {selectedBrand.usbTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2. Export + Non-Destructive Merge */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              2. تصدير ملف {selectedBrand.nameAr} أو دمج ملف خارجي بدون حذف
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              المشروع النشط يحتوي{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {project.channels.length}
              </span>{' '}
              قناة ·{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                {project.transponders.length}
              </span>{' '}
              تردد
            </p>
          </div>
          <label className="block w-full sm:w-60">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              اسم النسخة / الفني
            </span>
            <input
              type="text"
              value={authorLabel}
              onChange={(e) => setAuthorLabel(e.target.value)}
              placeholder="Dadilsoft"
              className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleExport('bin')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-[#0F5AE5]/40 bg-[#0F5AE5]/[0.05] dark:bg-[#0F5AE5]/10 px-3.5 py-2.5 text-right hover:bg-[#0F5AE5]/10 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                تصدير {selectedBrand.nameAr}
              </div>
              <div dir="ltr" className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 font-mono text-right">
                {selectedBrand.magic} · .{selectedBrand.primaryExt}
              </div>
            </div>
            <Download className="h-4.5 w-4.5 text-[#0F5AE5] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handleExport('gx_xml')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                ملف GX XML
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                sat / tp / prog قياسي
              </div>
            </div>
            <FileCode2 className="h-4.5 w-4.5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handleExport('sdx')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                تبادل SDX
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                متوافق مع المحررات
              </div>
            </div>
            <FileCode2 className="h-4.5 w-4.5 text-slate-500 shrink-0" />
          </button>

          <div>
            <input
              ref={mergeFileRef}
              type="file"
              accept=".bin,.db,.sdx,.udf,.chl,.xml,.m3u,.m3u8,.csv,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onMergeExternalFile(f, 'keep_all');
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => mergeFileRef.current?.click()}
              className="w-full h-full min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 px-3.5 py-2.5 text-right hover:bg-emerald-50 dark:hover:bg-emerald-950/35 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-emerald-900 dark:text-emerald-200 truncate">
                  دمج ملف بدون حذف
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                  يحفظ جميع القنوات كاملة
                </div>
              </div>
              <FilePlus2 className="h-4.5 w-4.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Boot Logo Studio */}
      <BootLogoStudio
        selectedVariant={logoAdapter}
        defaultTitle={authorLabel || SOFT_GX_DEFAULT_AUTHOR}
        onNotify={onNotify}
      />

      {/* 3. Read-Only Soft GX Dump Inspector */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              3. فاحص ملفات Soft GX (قراءة فقط)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تعرّف على عائلة الجهاز (كيوماكس / نوفا ستار / نت / سيناتور) وحجم الفلاشة وبصمة SHA-256 محلياً
            </p>
          </div>
          <input
            ref={inspectFileRef}
            type="file"
            accept=".bin,.db,.udf,.chl,.abs"
            onChange={handleInspectDump}
            className="hidden"
          />
          <button
            type="button"
            disabled={analyzing}
            onClick={() => inspectFileRef.current?.click()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-4 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="h-4 w-4 text-[#0F5AE5]" />
            <span>{analyzing ? 'جارٍ الفحص...' : 'اختيار ملف GX للفحص'}</span>
          </button>
        </div>

        {!dumpReport ? (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131C]/60 px-4 py-6 text-center space-y-1">
            <Cpu className="h-6 w-6 text-slate-400 mx-auto" />
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
              لم يتم فحص أي ملف بعد
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اختر نسخة احتياطية (.bin أو .db أو .chl) للتحقق من سلامة الحجم والتوقيع.
            </p>
          </div>
        ) : (
          <div
            data-testid="softgx-dump-report"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] p-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                {dumpReport.fileName}
              </span>
              <span dir="ltr" className="text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {formatBytes(dumpReport.fileSizeBytes)} · CRC32: {dumpReport.crc32Hex}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">حجم الفلاشة</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {dumpReport.flashTierLabel}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">التوقيع (Magic)</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {dumpReport.magicAscii}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">العائلة المكتشفة</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {dumpReport.detectedBrands.length > 0
                    ? dumpReport.detectedBrands.join(' · ')
                    : 'غير محددة'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">المعالجات المكتشفة</div>
                <div dir="ltr" className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 text-right">
                  {dumpReport.detectedChips.length > 0
                    ? dumpReport.detectedChips.join(' · ')
                    : 'غير محددة'}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                بصمة SHA-256
              </div>
              <div
                dir="ltr"
                className="font-mono text-[11px] break-all rounded bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-700 dark:text-slate-300"
              >
                {dumpReport.sha256Hex}
              </div>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {dumpReport.safetyNotice}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
