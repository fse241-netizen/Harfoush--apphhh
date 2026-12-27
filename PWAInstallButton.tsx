import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card' | 'header';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-sm ${className}`}
        >
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <div>
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                التطبيق مثبّت على جهازك
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                يعمل الآن كتطبيق أندرويد مستقل وبدون إنترنت.
              </div>
            </div>
          </div>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'card' ? (
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-4 ${className}`}
        >
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F5AE5] text-white">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                تثبيت كتطبيق أندرويد على الهاتف
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                أضف صن بلس إيديتور إلى الشاشة الرئيسية للعمل بملء الشاشة وبدون إنترنت في أي وقت.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClick}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 py-2 text-sm font-medium text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{isInstallable ? 'تثبيت الآن' : 'طريقة التثبيت'}</span>
          </button>
        </div>
      ) : variant === 'header' ? (
        <button
          type="button"
          onClick={handleClick}
          className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
          title="تثبيت التطبيق على أندرويد"
        >
          <Smartphone className="h-3.5 w-3.5 text-[#0F5AE5]" />
          <span className="hidden sm:inline">تثبيت أندرويد</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className={`w-full min-h-[44px] flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-3 py-2 text-xs font-medium text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${className}`}
        >
          <Smartphone className="h-4 w-4" />
          <span>{isInstallable ? 'تثبيت تطبيق أندرويد' : 'إضافة إلى الهاتف'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تثبيت البرنامج على هاتفك
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>افتح البرنامج من متصفح <strong>Safari</strong>.</li>
                <li>اضغط على زر <strong>المشاركة (Share)</strong> أسفل الشاشة.</li>
                <li>اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</li>
                <li>اضغط <strong>إضافة</strong> ليظهر التطبيق بأيقونته الكاملة.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>
                  {isAndroid
                    ? 'افتح القائمة (⋮ أو ≡) في متصفح Chrome أو Samsung Internet أو Edge أو Firefox على هاتفك.'
                    : 'افتح البرنامج على متصفح Chrome أو Samsung Internet أو Edge في أي هاتف أندرويد.'}
                </li>
                <li>
                  اختر <strong>تثبيت التطبيق</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>
                  اضغط <strong>تثبيت</strong> ليعمل كبرنامج أندرويد مستقل بملء الشاشة وبدون إنترنت على جميع هواتف الأندرويد (سامسونج، شاومي، أوبو، ريلمي، هونر، وغيرها).
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              فهمت
            </button>
          </div>
        </div>
      )}
    </>
  );
};
