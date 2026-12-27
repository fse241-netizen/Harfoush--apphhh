import React from 'react';
import {
  Download,
  Menu,
  Moon,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react';
import { AppTab } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeTab: AppTab;
  onOpenMenu: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  onQuickExport: () => void;
}

const TAB_TITLES: Record<AppTab, string> = {
  channels: 'قائمة القنوات',
  sunplus1506: 'سوفت 1506',
  softgx: 'Soft GX',
  arabize: 'التعريب والتنسيق',
  converter: 'محوّل الصيغ',
  sort: 'الترتيب والتصنيف',
  favorites: 'المفضلات',
  transponders: 'الترددات والأقمار',
  audit: 'فحص وتنظيف',
  files: 'الملفات والتطبيق',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onOpenMenu,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  darkMode,
  onToggleTheme,
  onQuickExport,
}) => {
  return (
    <header className="sticky top-0 z-30 h-12 lg:h-14 bg-white/95 dark:bg-[#101722]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 px-3 lg:px-6 flex items-center justify-between gap-3">
      {/* Zone 1: Menu (mobile) + Page title */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="lg:hidden min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          aria-label="فتح القائمة"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="font-display text-base lg:text-lg font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
          {TAB_TITLES[activeTab]}
        </h1>
      </div>

      {/* Zone 2: Quick utility actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="تراجع (Ctrl+Z)"
          aria-label="تراجع"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="إعادة (Ctrl+Y)"
          aria-label="إعادة"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
          aria-label={darkMode ? 'الوضع الفاتح' : 'الوضع الداكن'}
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="hidden md:block">
          <PWAInstallButton variant="header" />
        </div>

        <button
          type="button"
          onClick={onQuickExport}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-[#0F5AE5] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-[#0D4EC7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span className="hidden sm:inline">تصدير السوفت</span>
          <span className="sm:hidden">تصدير</span>
        </button>
      </div>
    </header>
  );
};
