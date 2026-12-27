import React, { useRef, useState } from 'react';
import {
  Download,
  FileCode2,
  FileSpreadsheet,
  FileUp,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import { CHIP_PROFILES, PRESETS } from '../data/presets';
import { BinaryInspection, ProjectState } from '../types';
import { formatBytes } from '../utils/sunplusFileEngine';
import { AndroidPlayCard } from './AndroidPlayCard';
import { PWAInstallButton } from './PWAInstallButton';

interface ImportExportViewProps {
  project: ProjectState;
  inspection: BinaryInspection | null;
  hasRawBinaryBuffer: boolean;
  onUpdateProjectMeta: (
    patch: Partial<
      Pick<ProjectState, 'projectName' | 'ownerName' | 'ownerNote' | 'chipProfileId' | 'encoding'>
    >
  ) => void;
  onUploadFile: (file: File) => void;
  onMergeExternalFile: (
    file: File,
    duplicatePolicy: 'keep_all' | 'skip_exact_duplicates'
  ) => void;
  lastMergeSummary?: string | null;
  onLoadPreset: (presetId: string) => void;
  onExportBin: () => void;
  onExportPatchedBin: (recalcCrc: boolean) => void;
  onExportSdx: () => void;
  onExportXml: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onResetWorkspace: () => void;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

export const ImportExportView: React.FC<ImportExportViewProps> = ({
  project,
  inspection,
  hasRawBinaryBuffer,
  onUpdateProjectMeta,
  onUploadFile,
  onMergeExternalFile,
  lastMergeSummary,
  onLoadPreset,
  onExportBin,
  onExportPatchedBin,
  onExportSdx,
  onExportXml,
  onExportCsv,
  onExportJson,
  onResetWorkspace,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [recalcCrc, setRecalcCrc] = useState(true);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [keepAllDuplicates, setKeepAllDuplicates] = useState(true);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (importMode === 'merge') {
        onMergeExternalFile(file, keepAllDuplicates ? 'keep_all' : 'skip_exact_duplicates');
      } else {
        onUploadFile(file);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Android Install Card */}
      <PWAInstallButton variant="card" />

      {/* Android APK / AAB & Google Play Publishing Packager */}
      <AndroidPlayCard
        defaultAppName={project.ownerName?.trim() || 'Harfoush Sat'}
        onNotify={onNotify}
      />

      {/* Personal App Branding */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            تخصيص تطبيقي (اسمك / ورشتك)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            يظهر اسمك في القائمة الجانبية وفي ترويسة الملفات النصية المحوّلة، ويعمل التطبيق على جميع هواتف الأندرويد (سامسونج، شاومي، أوبو، ريلمي، وغيرها) عبر المتصفح وبدون إنترنت بعد التثبيت.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              اسم الفني أو الورشة
            </span>
            <input
              type="text"
              value={project.ownerName ?? ''}
              onChange={(e) => onUpdateProjectMeta({ ownerName: e.target.value })}
              placeholder="مثال: مركز النور للدش والرسيفرات"
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              رقم تواصل أو ملاحظة (تُضاف في ملف TXT)
            </span>
            <input
              type="text"
              value={project.ownerNote ?? ''}
              onChange={(e) => onUpdateProjectMeta({ ownerNote: e.target.value })}
              placeholder="مثال: آخر تحديث — نايل سات مرتب"
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>
      </section>

      {/* Chip profile & file settings */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          إعدادات معالج ريسفر صن بلس
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              اسم المشروع / ملف القنوات
            </span>
            <input
              type="text"
              value={project.projectName}
              onChange={(e) => onUpdateProjectMeta({ projectName: e.target.value })}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              نوع المعالج / الفلاشة
            </span>
            <select
              value={project.chipProfileId}
              onChange={(e) => {
                const profile = CHIP_PROFILES.find((p) => p.id === e.target.value);
                onUpdateProjectMeta({
                  chipProfileId: e.target.value,
                  encoding: profile?.recommendedEncoding ?? project.encoding,
                });
              }}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              {CHIP_PROFILES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.flashSizeLabel}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              ترميز الحروف العربية
            </span>
            <select
              value={project.encoding}
              onChange={(e) =>
                onUpdateProjectMeta({
                  encoding: e.target.value as 'utf-8' | 'windows-1256',
                })
              }
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            >
              <option value="utf-8">UTF-8 (أغلب أجهزة HD الحديثة)</option>
              <option value="windows-1256">Windows-1256 (السوفتات القديمة)</option>
            </select>
          </label>
        </div>
      </section>

      {/* Import Section */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              إضافة أو استيراد ملف قنوات خارجي
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              يدعم ملفات <span className="font-mono">.bin · .db · .sdx · .udf · .chl · .xml · .m3u · .csv · .json</span> (ويحفظ جميع القنوات السابقة في وضع الدمج)
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".bin,.db,.sdx,.udf,.chl,.xml,.m3u,.m3u8,.csv,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-sm font-semibold text-white hover:bg-[#0D4EC7] whitespace-nowrap cursor-pointer"
          >
            <FileUp className="h-4 w-4" />
            <span>
              {importMode === 'merge' ? 'إضافة ملف بدون حذف' : 'استبدال بملف جديد'}
            </span>
          </button>
        </div>

        {/* Non-destructive merge vs replace control */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D131C] w-fit">
            <button
              type="button"
              aria-pressed={importMode === 'merge'}
              onClick={() => setImportMode('merge')}
              className={`min-h-[36px] px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                importMode === 'merge'
                  ? 'bg-white dark:bg-[#1A2433] text-[#0F5AE5] dark:text-[#86B4FF] shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              إضافة ودمج بدون حذف
            </button>
            <button
              type="button"
              aria-pressed={importMode === 'replace'}
              onClick={() => setImportMode('replace')}
              className={`min-h-[36px] px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                importMode === 'replace'
                  ? 'bg-white dark:bg-[#1A2433] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              استبدال القائمة الحالية
            </button>
          </div>

          {importMode === 'merge' && (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={keepAllDuplicates}
                onChange={(e) => setKeepAllDuplicates(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F5AE5]"
              />
              <span>الاحتفاظ بجميع القنوات حتى المكررة (بدون أي حذف)</span>
            </label>
          )}
        </div>

        {lastMergeSummary && (
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            {lastMergeSummary}
          </div>
        )}

        {/* Real binary inspection report */}
        {inspection && (
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] p-3.5 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                فحص الملف: {inspection.fileName}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {formatBytes(inspection.fileSizeBytes)} · CRC32: {inspection.crc32Hex}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-400">
              <span>{inspection.detectedFlashTier}</span>
              <span aria-hidden="true">·</span>
              <span>
                التوقيع: <span className="font-mono">{inspection.magicAscii}</span>
                {inspection.detectedFamilyLabel && (
                  <span className="text-[#0F5AE5] dark:text-[#6AA2FF] mr-1.5">
                    ({inspection.detectedFamilyLabel})
                  </span>
                )}
              </span>
              {inspection.compressionHint && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {inspection.compressionHint}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>
                قنوات مقروءة:{' '}
                <span className="font-mono tabular-nums">
                  {inspection.stringCandidatesCount}
                </span>
              </span>
            </div>
            <div
              dir="ltr"
              className="rounded bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 px-3 py-2 font-mono text-[11px] text-slate-600 dark:text-slate-300 overflow-x-auto whitespace-nowrap"
            >
              {inspection.headerHexPreview}
            </div>
            {inspection.formatKind === 'compressed_or_encrypted' && (
              <p className="text-amber-700 dark:text-amber-400 leading-relaxed">
                هذا الملف مضغوط أو مشفر ({inspection.compressionHint}). لقراءة وتعديل القنوات مباشرة داخل السوفت، يرجى استخراج ملف القنوات فقط (DB / UserDB) أو تصدير القائمة بصيغة SDX أو XML من الريسفر.
              </p>
            )}
            {hasRawBinaryBuffer && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                <label className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recalcCrc}
                    onChange={(e) => setRecalcCrc(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0F5AE5]"
                  />
                  <span>إعادة حساب CRC32 لآخر الملف عند التصدير</span>
                </label>
                <button
                  type="button"
                  onClick={() => onExportPatchedBin(recalcCrc)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>تنزيل السوفت المعدّل (Patch BIN)</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Export Section */}
      <section className="space-y-2.5">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
          تصدير وحفظ الملفات
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={onExportBin}
            className="min-h-[76px] flex items-center justify-between gap-3 rounded-xl border border-[#0F5AE5]/35 bg-white dark:bg-[#131B26] p-4 text-right hover:bg-[#0F5AE5]/[0.04] transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ملف BIN (قاعدة صن بلس)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                بتوقيع SUNP مع CRC32 حقيقي
              </div>
            </div>
            <Download className="h-5 w-5 text-[#0F5AE5] shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExportSdx}
            className="min-h-[76px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ملف SDX
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                متوافق مع محررات القنوات النصية
              </div>
            </div>
            <FileCode2 className="h-5 w-5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExportXml}
            className="min-h-[76px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                ملف XML
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                الأقمار والقنوات والترددات والمفضلات
              </div>
            </div>
            <FileCode2 className="h-5 w-5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="min-h-[76px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                جدول Excel (CSV)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                بترميز UTF-8 سليم للعربية
              </div>
            </div>
            <FileSpreadsheet className="h-5 w-5 text-slate-500 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[76px] flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 text-right hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                نسخة احتياطية JSON
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                لحفظ القاموس وكل الإعدادات
              </div>
            </div>
            <Download className="h-5 w-5 text-slate-500 shrink-0" />
          </button>
        </div>
      </section>

      {/* Starter Presets */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            ملفات قنوات جاهزة للبدء السريع
          </h2>
          <button
            type="button"
            onClick={onResetWorkspace}
            className="min-h-[38px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-600 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>إعادة ضبط</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {preset.name}
                  </div>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-[#0F5AE5] dark:text-[#6AA2FF] shrink-0">
                    {preset.channelCount} قناة
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {preset.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onLoadPreset(preset.id)}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                تحميل الملف
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
