import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, RotateCcw } from 'lucide-react';
import {
  BOOT_LOGO_THEMES,
  getLogoSizeStatus,
  sanitizeSafeFileStem,
  Sunplus1506Variant,
} from '../data/sunplus1506';

interface BootLogoStudioProps {
  selectedVariant: Sunplus1506Variant;
  defaultTitle: string;
  onNotify: (msg: string, tone: 'success' | 'info' | 'warning' | 'error') => void;
}

type LogoResolution = '1280x720' | '720x576';

export const BootLogoStudio: React.FC<BootLogoStudioProps> = ({
  selectedVariant,
  defaultTitle,
  onNotify,
}) => {
  const [title, setTitle] = useState<string>(defaultTitle || 'محمد وسام');
  const [subtitle, setSubtitle] = useState<string>(
    `دعم أجهزة ${selectedVariant.familyLabel}`
  );
  const [footerLine, setFooterLine] = useState<string>('قائمة قنوات مرتبة ومحدثة');
  const [themeId, setThemeId] = useState<string>(BOOT_LOGO_THEMES[0].id);
  const [resolution, setResolution] = useState<LogoResolution>('1280x720');
  const [quality, setQuality] = useState<number>(0.8);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [bgImageName, setBgImageName] = useState<string>('');
  const [jpegSizeBytes, setJpegSizeBytes] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const theme = BOOT_LOGO_THEMES.find((t) => t.id === themeId) ?? BOOT_LOGO_THEMES[0];

  const [width, height] = resolution === '1280x720' ? [1280, 720] : [720, 576];

  useEffect(() => {
    setSubtitle(`دعم أجهزة ${selectedVariant.familyLabel}`);
  }, [selectedVariant.familyLabel]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = width;
    canvas.height = height;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Optional uploaded image with cover fit + contrast scrim
    if (bgImage) {
      const imgRatio = bgImage.width / Math.max(1, bgImage.height);
      const canvasRatio = width / height;
      let drawW = width;
      let drawH = height;
      let offsetX = 0;
      let offsetY = 0;
      if (imgRatio > canvasRatio) {
        drawW = height * imgRatio;
        offsetX = (width - drawW) / 2;
      } else {
        drawH = width / imgRatio;
        offsetY = (height - drawH) / 2;
      }
      ctx.drawImage(bgImage, offsetX, offsetY, drawW, drawH);

      const scrim = ctx.createLinearGradient(0, 0, 0, height);
      scrim.addColorStop(0, 'rgba(9, 14, 26, 0.45)');
      scrim.addColorStop(0.5, 'rgba(9, 14, 26, 0.62)');
      scrim.addColorStop(1, 'rgba(9, 14, 26, 0.80)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, width, height);
    } else {
      // Subtle geometric broadcast lines
      ctx.save();
      ctx.strokeStyle = theme.gridColor;
      ctx.lineWidth = Math.max(1, Math.round(width / 900));
      const cx = width / 2;
      const cy = height / 2;
      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (height * 0.16) * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle hairline inner frame
    const pad = Math.round(Math.min(width, height) * 0.055);
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(1.5, width / 640);
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
    ctx.restore();

    // Accent divider line
    const centerX = width / 2;
    const centerY = height / 2;
    const barW = Math.round(width * 0.14);
    const barH = Math.max(3, Math.round(height * 0.006));
    ctx.fillStyle = theme.accent;
    ctx.fillRect(centerX - barW / 2, centerY - Math.round(height * 0.16), barW, barH);

    // Typography (RTL Arabic centered)
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const titleSize = Math.round(height * 0.125);
    ctx.font = `700 ${titleSize}px "Cairo", "IBM Plex Sans Arabic", sans-serif`;
    ctx.fillStyle = theme.textPrimary;
    ctx.fillText(title.trim() || 'محمد وسام', centerX, centerY - Math.round(height * 0.025), width * 0.8);

    const subSize = Math.round(height * 0.048);
    ctx.font = `600 ${subSize}px "IBM Plex Sans Arabic", "Cairo", sans-serif`;
    ctx.fillStyle = theme.textSecondary;
    ctx.fillText(subtitle.trim(), centerX, centerY + Math.round(height * 0.115), width * 0.82);

    const footSize = Math.round(height * 0.033);
    ctx.font = `500 ${footSize}px "IBM Plex Sans Arabic", sans-serif`;
    ctx.fillStyle = theme.accent;
    ctx.fillText(
      [footerLine.trim(), selectedVariant.model].filter(Boolean).join('  ·  '),
      centerX,
      height - pad - Math.round(height * 0.065),
      width * 0.82
    );

    // Measure actual JPEG output size
    canvas.toBlob(
      (blob) => {
        if (blob) setJpegSizeBytes(blob.size);
      },
      'image/jpeg',
      quality
    );
  }, [width, height, theme, bgImage, title, subtitle, footerLine, selectedVariant.model, quality]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      let active = true;
      document.fonts.ready.then(() => {
        if (active) drawCanvas();
      });
      return () => {
        active = false;
      };
    }
    return undefined;
  }, [drawCanvas]);

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('يرجى اختيار ملف صورة صالح (JPG أو PNG أو WebP)', 'error');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        setBgImage(img);
        setBgImageName(file.name);
        onNotify(`تم تحميل صورة الخلفية: ${file.name}`, 'success');
      };
      img.onerror = () => {
        onNotify('تعذّر قراءة الصورة المرفوعة', 'error');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDownloadJpeg = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          onNotify('تعذّر تصدير الصورة حالياً', 'error');
          return;
        }
        const fileName = `logo_${sanitizeSafeFileStem(selectedVariant.model)}_${sanitizeSafeFileStem(title, 'sunplus')}.jpg`;
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        onNotify(`تم تنزيل شاشة الإقلاع ${fileName} (${(blob.size / 1024).toFixed(1)} KB)`, 'success');
      },
      'image/jpeg',
      quality
    );
  };

  const sizeStatus = getLogoSizeStatus(jpegSizeBytes, selectedVariant.defaultFlashMb);

  return (
    <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B26] overflow-hidden">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            استوديو شاشة الإقلاع (Boot Logo)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            صمّم صورة بداية باسمك أو ورشتك بصيغة JPG قياسية متوافقة مع أدوات تغيير اللوجو الرسمية
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadJpeg}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5AE5] px-4 text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>تنزيل اللوجو (JPG)</span>
        </button>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-3.5">
          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              الاسم الرئيسي على الشاشة
            </span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="محمد وسام"
              maxLength={40}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              السطر التعريفي
            </span>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={60}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              ملاحظة سفلية أو رقم تواصل
            </span>
            <input
              type="text"
              value={footerLine}
              onChange={(e) => setFooterLine(e.target.value)}
              maxLength={50}
              className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              نسق الألوان
            </span>
            <div className="grid grid-cols-2 gap-2">
              {BOOT_LOGO_THEMES.map((t) => {
                const active = t.id === themeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setThemeId(t.id)}
                    className={`min-h-[40px] flex items-center gap-2 rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-[#0F5AE5] bg-[#0F5AE5]/10 text-[#0F5AE5] dark:text-[#86B4FF]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-sm border border-black/15 shrink-0"
                      style={{ background: `linear-gradient(135deg, ${t.bgStart}, ${t.bgEnd})` }}
                    />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                الدقة القياسية
              </span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0D131C]">
                {(['1280x720', '720x576'] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    aria-pressed={resolution === res}
                    onClick={() => setResolution(res)}
                    className={`flex-1 min-h-[36px] rounded-md text-xs font-mono tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                      resolution === res
                        ? 'bg-white dark:bg-[#1A2433] text-slate-900 dark:text-slate-100 shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {res === '1280x720' ? 'HD' : 'SD'}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                <span>جودة JPEG</span>
                <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.35}
                max={0.95}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full h-10 accent-[#0F5AE5] cursor-pointer"
                aria-label="جودة ضغط صورة الإقلاع"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleUploadBg}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D131C] px-3.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <ImageIcon className="h-4 w-4 text-[#0F5AE5]" />
              <span>{bgImage ? 'تغيير صورة الخلفية' : 'إرفاق صورة خلفية (اختياري)'}</span>
            </button>
            {bgImage && (
              <button
                type="button"
                onClick={() => {
                  setBgImage(null);
                  setBgImageName('');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إزالة ({bgImageName || 'الصورة'})</span>
              </button>
            )}
          </div>
        </div>

        {/* Live Canvas Preview */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-[#0B1017]">
            <canvas
              ref={canvasRef}
              data-testid="boot-logo-canvas"
              className="w-full h-auto block"
              aria-label={`معاينة شاشة الإقلاع لـ ${title}`}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span dir="ltr" className="font-mono tabular-nums">
              {width} × {height} px · JPG · {(jpegSizeBytes / 1024).toFixed(1)} KB
            </span>
            <span
              className={
                sizeStatus.tone === 'ok'
                  ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                  : 'text-amber-700 dark:text-amber-400 font-medium'
              }
            >
              {sizeStatus.label}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
