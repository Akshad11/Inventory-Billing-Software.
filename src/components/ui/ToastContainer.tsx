'use client';

import React from 'react';
import { useApp } from '../../context/AppContext';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const config = {
          success: {
            icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
            border: 'border-emerald-200 bg-white',
            titleColor: 'text-emerald-900',
          },
          error: {
            icon: <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />,
            border: 'border-rose-200 bg-white',
            titleColor: 'text-rose-900',
          },
          warning: {
            icon: <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />,
            border: 'border-amber-200 bg-white',
            titleColor: 'text-amber-900',
          },
          info: {
            icon: <Info className="h-5 w-5 text-blue-600 shrink-0" />,
            border: 'border-blue-200 bg-white',
            titleColor: 'text-blue-900',
          },
        }[toast.type];

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg transition-all animate-in fade-in slide-in-from-bottom-2 ${config.border}`}
          >
            {config.icon}
            <div className="flex-1 min-w-0">
              {toast.title && (
                <h4 className={`text-xs font-semibold ${config.titleColor}`}>{toast.title}</h4>
              )}
              <p className="text-xs text-slate-700 leading-snug break-words">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
