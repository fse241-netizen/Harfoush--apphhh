import React from 'react';
import { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
}

export const Toast: React.FC<ToastProps> = ({ toast }) => {
  if (!toast) return null;

  const toneClass =
    toast.tone === 'success'
      ? 'bg-emerald-700 text-white'
      : toast.tone === 'error'
        ? 'bg-red-700 text-white'
        : toast.tone === 'warning'
          ? 'bg-amber-600 text-white'
          : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-[72px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg whitespace-nowrap max-w-[92vw] truncate ${toneClass}`}
    >
      {toast.text}
    </div>
  );
};
