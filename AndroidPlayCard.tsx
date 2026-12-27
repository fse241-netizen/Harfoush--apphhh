import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import {
  AndroidBuildConfig,
  buildApkShellScript,
  buildAssetLinksJson,
  buildCapacitorConfigJson,
  buildGooglePlayChecklist,
  buildTwaManifestJson,
  isValidPackageId,
  normalizeHost,
} from '../utils/androidExport';
import { triggerDownload } from '../utils/sunplusFileEngine';

interface AndroidPlayCardProps {
  defaultAppName?: string;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

export const AndroidPlayCard: React.FC<AndroidPlayCardProps> = ({
  defaultAppName = 'Harfoush Sat',
  onNotify,
}) => {
  const defaultOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://example.com';

  const [config, setConfig] = useState<AndroidBuildConfig>({
    appName: defaultAppName,
    shortName: 'حرفوش سات',
    packageId: 'com.harfoush.sat',
    versionName: '1.0.0',
    versionCode: 1,
    hostUrl: defaultOrigin,
    themeColor: '#0F5AE5',
    backgroundColor: '#F4F6F9',
    sha256Fingerprint: '',
  });
  const [copiedUrl, setCopiedUrl] = useState(false);

  const packageValid = useMemo(
    () => isValidPackageId(config.packageId),
    [config.packageId]
  );
  const hostInfo = useMemo(() => normalizeHost(config.hostUrl), [config.hostUrl]);

  const guardValid = () => {
    if (!config.appName.trim()) {
      onNotify('يرجى إدخال اسم التطبيق أولاً', 'warning');
      return false;
    }
    if (!packageValid) {
      onNotify('اسم الحزمة غير صحيح — مثال: com.harfoush.sat', 'error');
      return false;
    }
    return true;
  };

  const handleDownloadFile = (
    kind: 'twa' | 'capacitor' | 'assetlinks' | 'script' | 'checklist'
  ) => {
    if (!guardValid()) return;
    if (kind === 'twa') {
      triggerDownload(
        buildTwaManifestJson(config),
        'twa-manifest.json',
        'application/json;charset=utf-8'
      );
      onNotify('تم تنزيل twa-manifest.json لبناء APK و AAB', 'success');
    } else if (kind === 'capacitor') {
      triggerDownload(
        buildCapacitorConfigJson(config),
        'capacitor.config.json',
        'application/json;charset=utf-8'
      );
      onNotify('تم تنزيل capacitor.config.json لمشروع Android Studio', 'success');
    } else if (kind === 'assetlinks') {
      triggerDownload(
        buildAssetLinksJson(config),
        'assetlinks.json',
        'application/json;charset=utf-8'
      );
      onNotify('تم تنزيل assetlinks.json لربط النطاق بمتجر Google Play', 'success');
    } else if (kind === 'script') {
      triggerDownload(
        buildApkShellScript(config),
        'build-apk.sh',
        'text/x-shellscript;charset=utf-8'
      );
      onNotify('تم تنزيل سكريبت البناء build-apk.sh', 'success');
    } else {
      triggerDownload(
        buildGooglePlayChecklist(config),
        'google-play-checklist.txt',
        'text/plain;charset=utf-8'
      );
      onNotify('تم تنزيل دليل وخطوات الرفع إلى Google Play', 'success');
    }
  };

  const handleCopyHost = async () => {
    try {
      await navigator.clipboard.writeText(hostInfo.origin);
      setCopiedUrl(true);
      onNotify('تم نسخ رابط التطبيق — الصقه في PWABuilder', 'success');
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onNotify('تعذّر النسخ التلقائي — يمكنك نسخ الرابط يدوياً', 'warning');
    }
  };

  return (
    <section className="rounded-xl border border-[#0F5AE5]/30 bg-white dark:bg-[#131B26] p-4 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#0F5AE5] shrink-0" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              تحويل البرنامج إلى APK / AAB والرفع على Google Play
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            جهّز بيانات التطبيق وحمّل ملفات التغليف الرسمية لتوليد ملف{' '}
            <strong className="font-mono text-slate-700 dark:text-slate-300">.apk</strong>{' '}
            للتثبيت المباشر وملف{' '}
            <strong className="font-mono text-slate-700 dark:text-slate-300">.aab</strong>{' '}
            الموقّع للرفع على Google Play Console.
          </p>
        </div>
      </div>

      {/* Config Fields */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            اسم التطبيق في المتجر
          </span>
          <input
            type="text"
            value={config.appName}
            onChange={(e) => setConfig({ ...config, appName: e.target.value })}
            placeholder="Harfoush Sat"
            className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
          />
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            اسم الحزمة (Package ID)
          </span>
          <input
            type="text"
            dir="ltr"
            value={config.packageId}
            onChange={(e) => setConfig({ ...config, packageId: e.target.value.trim() })}
            placeholder="com.harfoush.sat"
            className={`mt-1 w-full min-h-[42px] rounded-lg border bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100 ${
              packageValid
                ? 'border-slate-300 dark:border-slate-700'
                : 'border-red-500 dark:border-red-500'
            }`}
          />
          {!packageValid && (
            <span className="text-[11px] text-red-600 dark:text-red-400 mt-0.5 block">
              استخدم صيغة مثل: com.harfoush.sat (أحرف إنجليزية صغيرة)
            </span>
          )}
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              الإصدار
            </span>
            <input
              type="text"
              dir="ltr"
              value={config.versionName}
              onChange={(e) => setConfig({ ...config, versionName: e.target.value })}
              placeholder="1.0.0"
              className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              رقم البناء
            </span>
            <input
              type="number"
              min={1}
              value={config.versionCode}
              onChange={(e) =>
                setConfig({ ...config, versionCode: Math.max(1, Number(e.target.value) || 1) })
              }
              className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <label className="block sm:col-span-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            رابط التطبيق بعد النشر (HTTPS Host URL)
          </span>
          <div className="mt-1 flex gap-2">
            <input
              type="url"
              dir="ltr"
              value={config.hostUrl}
              onChange={(e) => setConfig({ ...config, hostUrl: e.target.value })}
              placeholder="https://your-app.com"
              className="flex-1 min-w-0 min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm font-mono text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleCopyHost}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>نسخ الرابط</span>
            </button>
          </div>
        </label>

        <label className="block">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            بصمة SHA-256 (اختياري لـ assetlinks)
          </span>
          <input
            type="text"
            dir="ltr"
            value={config.sha256Fingerprint}
            onChange={(e) => setConfig({ ...config, sha256Fingerprint: e.target.value })}
            placeholder="AA:BB:CC:..."
            className="mt-1 w-full min-h-[42px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-xs font-mono text-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      {/* Real Downloadable Packaging Files */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => handleDownloadFile('twa')}
          className="min-h-[60px] flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:border-[#0F5AE5] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
              twa-manifest.json
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              إعدادات Bubblewrap الرسمية لـ APK/AAB
            </div>
          </div>
          <FileCode2 className="h-4 w-4 text-[#0F5AE5] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => handleDownloadFile('script')}
          className="min-h-[60px] flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:border-[#0F5AE5] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
              build-apk.sh
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              سكريبت بناء APK + Google Play AAB
            </div>
          </div>
          <Terminal className="h-4 w-4 text-[#0F5AE5] shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => handleDownloadFile('capacitor')}
          className="min-h-[60px] flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:border-[#0F5AE5] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
              capacitor.config.json
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              لتغليف Android Studio أوفلاين كامل
            </div>
          </div>
          <Download className="h-4 w-4 text-slate-500 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => handleDownloadFile('assetlinks')}
          className="min-h-[60px] flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131C] px-3.5 py-2.5 text-right hover:border-[#0F5AE5] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 font-mono">
              assetlinks.json
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              إخفاء شريط المتصفح داخل تطبيق Google Play
            </div>
          </div>
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => handleDownloadFile('checklist')}
          className="sm:col-span-2 min-h-[60px] flex items-center justify-between gap-2 rounded-lg bg-[#0F5AE5] px-4 py-2.5 text-right text-white hover:bg-[#0D4EC7] transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold">
              تنزيل دليل خطوات الرفع إلى Google Play (TXT)
            </div>
            <div className="text-[11px] text-white/85">
              يشمل PWABuilder وBubblewrap ومتطلبات حساب المطوّر ومراجعة المتجر
            </div>
          </div>
          <Download className="h-4 w-4 shrink-0" />
        </button>
      </div>

      {/* Clear, honest instructions */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D131C] p-3.5 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <div className="font-bold text-slate-900 dark:text-slate-100">
          كيف تحصل على ملف APK / AAB فعلي وترفعه على Google Play؟
        </div>
        <ol className="list-decimal list-inside space-y-1">
          <li>
            المتصفح لا يمكنه توقيع ملف <span className="font-mono">.apk</span> أو الرفع المباشر للمتجر دون مفتاح توقيع وحساب Google Play Developer (رسوم 25$ مرة واحدة).
          </li>
          <li>
            <strong>الأسرع بدون برمجة:</strong> انشر التطبيق، انسخ رابطه من الأعلى، وافتح <span className="font-mono">pwabuilder.com</span> لتوليد حزمة Android (<span className="font-mono">.apk</span> + <span className="font-mono">.aab</span>) جاهزة خلال دقيقتين.
          </li>
          <li>
            <strong>للرفع على المتجر:</strong> ارفع ملف <span className="font-mono">app-release-bundle.aab</span> داخل Google Play Console، وأضف ملف <span className="font-mono">assetlinks.json</span> في مسار <span className="font-mono">/.well-known/</span>.
          </li>
        </ol>
      </div>
    </section>
  );
};
