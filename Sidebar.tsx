import React from 'react';
import {
  ArrowLeftRight,
  ArrowUpDown,
  Cpu,
  FolderOutput,
  Languages,
  Layers,
  ListVideo,
  Radio,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { AppTab } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  channelCount: number;
  unArabizedCount: number;
  duplicateCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  projectName: string;
  ownerName?: string;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'channels', label: 'قائمة القنوات', icon: ListVideo },
  { id: 'sunplus1506', label: 'سوفت 1506', icon: Cpu },
  { id: 'softgx', label: 'Soft GX', icon: Layers },
  { id: 'arabize', label: 'التعريب والتنسيق', icon: Languages },
  { id: 'converter', label: 'محوّل الصيغ', icon: ArrowLeftRight },
  { id: 'sort', label: 'الترتيب والتصنيف', icon: ArrowUpDown },
  { id: 'favorites', label: 'المفضلات', icon: Star },
  { id: 'transponders', label: 'الترددات والأقمار', icon: Radio },
  { id: 'audit', label: 'فحص وتنظيف', icon: ShieldCheck },
  { id: 'files', label: 'الملفات والتطبيق', icon: FolderOutput },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  channelCount,
  unArabizedCount,
  duplicateCount,
  mobileOpen,
  onCloseMobile,
  projectName,
  ownerName,
}) => {
  const getCountHint = (id: AppTab): string | null => {
    if (id === 'channels') return String(channelCount);
    if (id === 'arabize' && unArabizedCount > 0) return String(unArabizedCount);
    if (id === 'audit' && duplicateCount > 0) return String(duplicateCount);
    return null;
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white dark:bg-[#101722] border-l border-slate-200 dark:border-slate-800/90">
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800/90 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="صن بلس إيديتور"
            className="h-8 w-8 rounded-lg shrink-0"
          />
          <span className="font-display text-base font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
            صن بلس إيديتور
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          aria-label="إغلاق القائمة"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800/70">
        <div className="text-[11px] text-slate-500 dark:text-slate-400">
          {ownerName?.trim() ? ownerName.trim() : 'الملف النشط'}
        </div>
        <div className="mt-0.5 text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
          {projectName}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto studio-scroll p-2.5 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const hint = getCountHint(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full min-h-[44px] flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#0F5AE5]/10 dark:bg-[#0F5AE5]/20 text-[#0F5AE5] dark:text-[#6AA2FF] font-semibold'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {hint && (
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive
                      ? 'text-[#0F5AE5] dark:text-[#86B4FF]'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {hint}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800/90 space-y-2 shrink-0">
        <PWAInstallButton variant="compact" />
        <p className="text-[11px] text-center text-slate-400 dark:text-slate-500">
          يعمل محلياً وبدون إنترنت على هاتفك
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:block w-[252px] shrink-0 h-screen sticky top-0 z-20">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={onCloseMobile}
        >
          <div className="fixed inset-0 bg-black/45 backdrop-blur-[1px]" />
          <aside
            className="relative z-10 w-[280px] max-w-[85vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
