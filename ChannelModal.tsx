import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { CATEGORIES } from '../data/presets';
import { CategoryId, Channel, FavoriteGroup, Satellite } from '../types';

interface ChannelModalProps {
  open: boolean;
  channel: Channel | null; // null = create new
  satellites: Satellite[];
  favoriteGroups: FavoriteGroup[];
  nextNumber: number;
  onClose: () => void;
  onSave: (channel: Channel, isNew: boolean) => void;
  onDelete?: (id: string) => void;
}

export const ChannelModal: React.FC<ChannelModalProps> = ({
  open,
  channel,
  satellites,
  favoriteGroups,
  nextNumber,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [originalName, setOriginalName] = useState('');
  const [number, setNumber] = useState(1);
  const [satelliteId, setSatelliteId] = useState(satellites[0]?.id ?? 'nilesat-7w');
  const [frequency, setFrequency] = useState(11747);
  const [polarity, setPolarity] = useState<'H' | 'V'>('V');
  const [symbolRate, setSymbolRate] = useState(27500);
  const [quality, setQuality] = useState<Channel['quality']>('HD');
  const [serviceType, setServiceType] = useState<Channel['serviceType']>('TV');
  const [category, setCategory] = useState<CategoryId>('general');
  const [encrypted, setEncrypted] = useState(false);
  const [locked, setLocked] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [sid, setSid] = useState(101);
  const [vpid, setVpid] = useState(1001);
  const [apid, setApid] = useState(1002);
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    if (!open) return;
    if (channel) {
      setName(channel.name);
      setOriginalName(channel.originalName);
      setNumber(channel.number);
      setSatelliteId(channel.satelliteId);
      setFrequency(channel.frequency);
      setPolarity(channel.polarity);
      setSymbolRate(channel.symbolRate);
      setQuality(channel.quality);
      setServiceType(channel.serviceType);
      setCategory(channel.category);
      setEncrypted(channel.encrypted);
      setLocked(channel.locked);
      setSkipped(channel.skipped);
      setSid(channel.sid);
      setVpid(channel.vpid);
      setApid(channel.apid);
      setFavorites(channel.favorites);
    } else {
      setName('');
      setOriginalName('');
      setNumber(nextNumber);
      setSatelliteId(satellites[0]?.id ?? 'nilesat-7w');
      setFrequency(11747);
      setPolarity('V');
      setSymbolRate(27500);
      setQuality('HD');
      setServiceType('TV');
      setCategory('general');
      setEncrypted(false);
      setLocked(false);
      setSkipped(false);
      setSid(nextNumber * 10);
      setVpid(nextNumber * 10 + 100);
      setApid(nextNumber * 10 + 101);
      setFavorites([]);
    }
  }, [open, channel, nextNumber, satellites]);

  if (!open) return null;

  const toggleFav = (id: number) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || originalName.trim();
    if (!cleanName) return;
    const freqNum = Number(frequency) || 11747;
    const srNum = Number(symbolRate) || 27500;
    const id = channel?.id ?? `ch-${Date.now()}`;
    const saved: Channel = {
      id,
      number: Math.max(1, Number(number) || 1),
      name: cleanName,
      originalName: originalName.trim() || cleanName,
      satelliteId,
      transponderId: `${satelliteId}-${freqNum}-${polarity}-${srNum}`,
      frequency: freqNum,
      polarity,
      symbolRate: srNum,
      serviceType,
      quality,
      encrypted,
      locked,
      skipped,
      category,
      favorites,
      sid: Number(sid) || 1,
      vpid: serviceType === 'RADIO' ? 0 : Number(vpid) || 100,
      apid: Number(apid) || 101,
      pcrPid: serviceType === 'RADIO' ? Number(apid) || 101 : Number(vpid) || 100,
      binaryOffset: channel?.binaryOffset,
      binaryMaxBytes: channel?.binaryMaxBytes,
    };
    onSave(saved, !channel);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#131B26] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden shrink-0" />
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
            {channel ? 'تعديل بيانات القناة' : 'إضافة قناة جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto studio-scroll p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <label className="sm:col-span-3 block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                اسم القناة (عربي / الظاهر على الريسفر)
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="مثال: أون تايم سبورت 1"
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">الرقم</span>
              <input
                type="number"
                min={1}
                value={number}
                onChange={(e) => setNumber(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                الاسم الأصلي (الإنجليزي)
              </span>
              <input
                type="text"
                dir="ltr"
                value={originalName}
                onChange={(e) => setOriginalName(e.target.value)}
                placeholder="OnTime Sports 1 HD"
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-left text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">التصنيف</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryId)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="col-span-2 sm:col-span-2 block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">القمر</span>
              <select
                value={satelliteId}
                onChange={(e) => setSatelliteId(e.target.value)}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                {satellites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nameAr}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">التردد</span>
              <input
                type="number"
                value={frequency}
                onChange={(e) => setFrequency(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">الاستقطاب</span>
              <select
                value={polarity}
                onChange={(e) => setPolarity(e.target.value as 'H' | 'V')}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="V">عمودي (V)</option>
                <option value="H">أفقي (H)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                معدل الترميز (SR)
              </span>
              <input
                type="number"
                value={symbolRate}
                onChange={(e) => setSymbolRate(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">الجودة</span>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value as Channel['quality'])}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="HD">HD</option>
                <option value="SD">SD</option>
                <option value="FHD">FHD</option>
                <option value="4K">4K</option>
              </select>
            </label>
            <label className="col-span-2 sm:col-span-1 block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">النوع</span>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as Channel['serviceType'])}
                className="mt-1 w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="TV">تلفزيون (TV)</option>
                <option value="RADIO">راديو</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">SID</span>
              <input
                type="number"
                value={sid}
                onChange={(e) => setSid(Number(e.target.value))}
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">VPID</span>
              <input
                type="number"
                value={vpid}
                onChange={(e) => setVpid(Number(e.target.value))}
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">APID</span>
              <input
                type="number"
                value={apid}
                onChange={(e) => setApid(Number(e.target.value))}
                className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0D131C] px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={encrypted}
                onChange={(e) => setEncrypted(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F5AE5]"
              />
              <span>قناة مشفرة</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={locked}
                onChange={(e) => setLocked(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F5AE5]"
              />
              <span>مقفلة بكلمة سر</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={skipped}
                onChange={(e) => setSkipped(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F5AE5]"
              />
              <span>تخطي (Skip)</span>
            </label>
          </div>

          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              مجموعات المفضلة (8 مجموعات صن بلس)
            </span>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {favoriteGroups.map((fg) => {
                const active = favorites.includes(fg.id);
                return (
                  <button
                    key={fg.id}
                    type="button"
                    onClick={() => toggleFav(fg.id)}
                    className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors truncate cursor-pointer ${
                      active
                        ? 'border-[#0F5AE5] bg-[#0F5AE5]/10 text-[#0F5AE5] dark:text-[#6AA2FF]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {fg.id}. {fg.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            {channel && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(channel.id);
                  onClose();
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>حذف</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 px-4 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-lg bg-[#0F5AE5] px-5 text-sm font-semibold text-white hover:bg-[#0D4EC7] transition-colors cursor-pointer"
              >
                {channel ? 'حفظ التعديلات' : 'إضافة القناة'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
