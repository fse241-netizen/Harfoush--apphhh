import React from 'react';
import {
  ArrowLeftRight,
  Cpu,
  FolderOutput,
  Languages,
  ListVideo,
} from 'lucide-react';
import { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const MOBILE_TABS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'channels', label: 'القنوات', icon: ListVideo },
  { id: 'sunplus1506', label: '1506', icon: Cpu },
  { id: 'arabize', label: 'التعريب', icon: Languages },
  { id: 'converter', label: 'تحويل', icon: ArrowLeftRight },
  { id: 'files', label: 'ملفات', icon: FolderOutput },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 dark:bg-[#101722]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800/90 grid grid-cols-5 items-center"
      aria-label="التنقل السريع"
    >
      {MOBILE_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
              active
                ? 'text-[#0F5AE5] dark:text-[#6AA2FF]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Icon className="h-5 w-5" />
            <span className="text-[11px] font-medium leading-none whitespace-nowrap">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
