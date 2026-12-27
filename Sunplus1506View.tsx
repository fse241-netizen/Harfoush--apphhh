import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Download,
  FileCode2,
  FileUp,
  Info,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  analyzeDumpBufferReadOnly,
  getSunplus1506Variant,
  SafeDumpAnalysis,
  sanitizeSafeFileStem,
  SUNPLUS_1506_VARIANTS,
} from '../data/sunplus1506';
import { CATEGORIES } from '../data/presets';
import { ProjectState } from '../types';
import {
  exportM3u,
  exportSdx,
  exportSunplusBin,
  exportXml,
  formatBytes,
  triggerDownload,
} from '../utils/sunplusFileEngine';
import { BootLogoStudio } from './BootLogoStudio';

interface Sunplus1506ViewProps {
  project: ProjectState;
  onApplyVariantSettings: (patch: {
    chipProfileId: string;
    encoding: 'utf-8' | 'windows-1256';
    maxLength: number;
    ownerName?: string;
  }) => void;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

export const Sunplus1506View: React.FC<Sunplus1506ViewProps> = ({
  project,
  onApplyVariantSettings,
  onNotify,
}) => {
  const [selectedId, setSelectedId] = useState<string>('1506hv');
  const [authorLabel, setAuthorLabel] = useState<string>(
    project.ownerName?.trim() || 'محمد وسام'
  );
  const [analysis, setAnalysis] = useState<SafeDumpAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedVariant = getSunplus1506Variant(selectedId);

  const categoryLabels = React.useMemo(() => {
    const map: Record<string, string> = {};
    CATEGORIES.forEach((c) => {
      map[c.id] = c.label;
    });
    return map;
  }, []);

  const handleApplyProfile = () => {
    onApplyVariantSettings({
      chipProfileId: selectedVariant.projectChipProfileId,
      encoding: selectedVariant.recommendedEncoding,
      maxLength: selectedVariant.recommendedMaxLen,
      ownerName: authorLabel.trim() || undefined,
    });
    onNotify(
      `تم تطبيق إعدادات ${selectedVariant.familyLabel} (طول الاسم: ${selectedVariant.recommendedMaxLen} حرف)`,
      'success'
    );
  };

  const handleExportChannelDb = (format: 'bin' | 'sdx' | 'xml' | 'm3u') => {
    const stem = `${sanitizeSafeFileStem(authorLabel, 'sunplus')}_${sanitizeSafeFileStem(selectedVariant.model)}`;
    if (format === 'bin') {
      const bytes = exportSunplusBin({
        ...project,
        ownerName: authorLabel.trim() || project.ownerName,
      });
      const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
      triggerDownload(buf, `${stem}_channels.bin`, 'application/octet-stream');
      onNotify(`تم تنزيل قاعدة قنوات ${selectedVariant.model} بصيغة BIN مع CRC32`, 'success');
      return;
    }
    if (format === 'sdx') {
      triggerDownload(exportSdx(project), `${stem}_channels.sdx`, 'text/plain;charset=utf-8');
      onNotify(`تم تنزيل ملف ${stem}_channels.sdx`, 'success');
      return;
    }
    if (format === 'xml') {
      triggerDownload(exportXml(project), `${stem}_channels.xml`, 'application/xml;charset=utf-8');
      onNotify(`تم تنزيل ملف ${stem}_channels.xml`, 'success');
      return;
    }
    triggerDownload(exportM3u(project, categoryLabels), `${stem}_playlist.m3u`, 'audio/x-mpegurl;charset=utf-8');
    onNotify(`تم تنزيل قائمة ${stem}_playlist.m3u (للقنوات الخاصة بك فقط)`, 'success');
  };

  const handleInspectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    try {
      const buffer = await file.arrayBuffer();
      const result = await analyzeDumpBufferReadOnly(file.name, buffer);
      setAnalysis(result);
      onNotify(`تم فحص ${file.name} محلياً (للقراءة فقط)`, 'success');
    } catch {
      onNotify('تعذّر قراءة الملف المحدد', 'error');
    } finally {
      setAnalyzing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Honest Legal & Technical Scope Notice */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#0F5AE5]/10 dark:bg-[#0F5AE5]/20 flex items-center justify-center shrink-0 mt-0.5">
            <Shield className="h-5 w-5 text-[#0F5AE5] dark:text-[#6AA2FF]" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              أدوات تجهيز وفحص رسيفرات صن بلس 1506
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
              هذه الأدوات تجهّز قواعد القنوات القانونية، وشاشات الإقلاع (Boot Logo)، وتفحص نسخ السوفت الاحتياطية محلياً للقراءة فقط. لا تولّد المنصة ملفات فلاش كاملة بديلة عن المصنع، ولا تتضمن أي بروتوكولات شيرنج أو ناشير أو قنوات IPTV غير مرخصة.
            </p>
          </div>
        </div>
      </section>

      {/* Variant Selector + Specs */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              1. اختر معالج صن بلس 1506
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              حدد الموديل لتظهر المواصفات الفنية وإرشادات التحديث الآمن عبر فلاشة USB
            </p>
          </div>
          <button
            type="button"
            onClick={handleApplyProfile}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>تطبيق إعدادات {selectedVariant.model} على المشروع</span>
          </button>
        </div>

        {/* Interactive variant segmented buttons */}
        <div
          className="flex items-center gap-1.5 overflow-x-auto studio-scroll pb-1"
          role="group"
          aria-label="اختيار معالج صن بلس 1506"
        >
          {SUNPLUS_1506_VARIANTS.map((variant) => {
            const active = variant.id === selectedId;
            return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedId(variant.id)}
                className={`min-h-[42px] px-4 py-1.5 rounded-lg text-sm font-mono font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F5AE5] text-white'
                    : 'bg-slate-100 dark:bg-[#0D131C] text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                }`}
              >
                {variant.model}
              </button>
            );
          })}
        </div>

        {/* Specs Grid — flat hairline dividers, zero nested cards */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">المعالج</div>
              <div className="mt-0.5 text-sm font-semibold font-mono text-slate-900 dark:text-slate-100">
                {selectedVariant.familyLabel}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">سعة الفلاشة (SPI)</div>
              <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {selectedVariant.flashSizes.join(' / ')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الذاكرة العشوائية</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {selectedVariant.ram}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الدقة والترميز</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {selectedVariant.maxResolution}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedVariant.videoCodec}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">شرائح الواي فاي المدعومة</div>
              <div className="mt-0.5 text-sm font-semibold font-mono text-slate-900 dark:text-slate-100">
                {selectedVariant.wifiChips.join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">طول اسم القناة الموصى به</div>
              <div className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {selectedVariant.recommendedMaxLen} حرف · {selectedVariant.recommendedEncoding.toUpperCase()}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 lg:border-r lg:border-slate-200 dark:lg:border-slate-800 lg:pr-5 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Info className="h-4 w-4 text-[#0F5AE5]" />
              <span>إرشادات التحديث الآمن عبر USB</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {selectedVariant.notes}
            </p>
            <ul className="space-y-1.5 pt-1 text-xs text-slate-600 dark:text-slate-300">
              {selectedVariant.usbTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Channel DB / Legal Export Package */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              2. تجهيز وتنزيل ملفات القنوات باسم الفني
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              تصدير مباشر من المشروع النشط (<span className="font-mono tabular-nums">{project.channels.length}</span> قناة · <span className="font-mono tabular-nums">{project.transponders.length}</span> تردد) — قاعدة قنوات فقط وليست سوفت فلاش كامل
            </p>
          </div>
          <label className="block w-full sm:w-64">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              اسم الفني / النسخة في اسم الملف
            </span>
            <input
              type="text"
              value={authorLabel}
              onChange={(e) => setAuthorLabel(e.target.value)}
              placeholder="محمد وسام"
              className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => handleExportChannelDb('bin')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-[#0F5AE5]/40 bg-[#0F5AE5]/[0.05] dark:bg-[#0F5AE5]/10 px-3.5 py-2.5 text-right hover:bg-[#0F5AE5]/10 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                قاعدة قنوات BIN
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 font-mono">
                SUNP · CRC32
              </div>
            </div>
            <Download className="h-4.5 w-4.5 text-[#0F5AE5] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handleExportChannelDb('sdx')}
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

          <button
            type="button"
            onClick={() => handleExportChannelDb('xml')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                ملف XML شامل
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                أقمار وترددات ومفضلات
              </div>
            </div>
            <FileCode2 className="h-4.5 w-4.5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => handleExportChannelDb('m3u')}
            className="min-h-[68px] flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                قالب M3U قياسي
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedVariant.supportsM3u ? 'مدعوم بقنواتك الخاصة' : 'اختياري للمشغلات'}
              </div>
            </div>
            <Download className="h-4.5 w-4.5 text-slate-500 shrink-0" />
          </button>
        </div>
      </section>

      {/* Boot Logo Studio */}
      <BootLogoStudio
        selectedVariant={selectedVariant}
        defaultTitle={authorLabel || 'محمد وسام'}
        onNotify={onNotify}
      />

      {/* Read-Only Firmware Dump Inspector */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              3. فاحص ملفات السوفت والنسخ الاحتياطية (قراءة فقط)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تحقق من حجم الفلاشة وبصمة SHA-256 وCRC32 ومؤشرات المعالج لأي ملف .bin محلياً دون رفعه أو تعديله
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".bin,.db,.udf,.chl,.abs"
            onChange={handleInspectFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={analyzing}
            onClick={() => fileRef.current?.click()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-4 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="h-4 w-4 text-[#0F5AE5]" />
            <span>{analyzing ? 'جارٍ الفحص...' : 'اختيار ملف BIN للفحص'}</span>
          </button>
        </div>

        {!analysis ? (
          <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D131C]/60 px-4 py-7 text-center space-y-1">
            <Cpu className="h-6 w-6 text-slate-400 mx-auto" />
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
              لم يتم فحص أي ملف بعد
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              اختر نسخة احتياطية (.bin أو .db) للتحقق من سلامة الحجم والتوقيع وبصمة SHA-256.
            </p>
          </div>
        ) : (
          <div
            data-testid="dump-analysis-report"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] p-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono">
                {analysis.fileName}
              </span>
              <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {formatBytes(analysis.fileSizeBytes)} · {analysis.fileSizeBytes.toLocaleString('en-US')} بايت
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">تصنيف الفلاشة</div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {analysis.flashTierLabel}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">التوقيع (Magic)</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {analysis.magicAscii}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">بصمة CRC32</div>
                <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {analysis.crc32Hex}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">موديلات 1506 المكتشفة</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {analysis.detectedVariants.length > 0
                    ? analysis.detectedVariants.join(' · ')
                    : 'غير محددة في الترويسة'}
                </div>
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                بصمة SHA-256 للتحقق من سلامة النسخة
              </div>
              <div
                dir="ltr"
                className="font-mono text-[11px] break-all rounded bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-700 dark:text-slate-300"
              >
                {analysis.sha256Hex}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                أول 16 بايت (HEX)
              </div>
              <div
                dir="ltr"
                className="font-mono text-[11px] overflow-x-auto whitespace-nowrap rounded bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 px-3 py-2 text-slate-700 dark:text-slate-300"
              >
                {analysis.magicHex}
              </div>
            </div>

            {analysis.hints.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  مؤشرات نصية مكتشفة داخل بداية الملف
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {analysis.hints.map((hint, idx) => (
                    <div
                      key={`${hint.label}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[11px] rounded bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 px-2.5 py-1.5"
                    >
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">
                        {hint.label}
                      </span>
                      <span dir="ltr" className="font-mono text-slate-900 dark:text-slate-100 truncate">
                        {hint.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              {analysis.safetyNotice}
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
