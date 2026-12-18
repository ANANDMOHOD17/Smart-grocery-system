import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto rounded-lg shadow-lg border px-4 py-3 flex items-start gap-3 text-sm font-medium bg-white ${
            t.type === 'success'
              ? 'border-emerald-300 text-emerald-900'
              : t.type === 'error'
              ? 'border-red-300 text-[#B12704]'
              : 'border-slate-300 text-slate-800'
          }`}
        >
          {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#15803D] flex-shrink-0 mt-0.5" />}
          {t.type === 'error' && <AlertTriangle className="w-5 h-5 text-[#B12704] flex-shrink-0 mt-0.5" />}
          {t.type === 'info' && <Info className="w-5 h-5 text-[#007185] flex-shrink-0 mt-0.5" />}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
