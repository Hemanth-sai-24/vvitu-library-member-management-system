import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { ToastNotification } from '../types';

interface ToastContainerProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />,
          error: <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />,
          warning: <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />,
          info: <Info className="w-4 h-4 text-[#0F1E3D] shrink-0 mt-0.5" />,
        };

        const borderMap = {
          success: 'border-emerald-200',
          error: 'border-red-200',
          warning: 'border-amber-200',
          info: 'border-slate-200',
        };

        return (
          <div
            key={toast.id}
            role="status"
            className={`flex items-start gap-3 bg-white border ${borderMap[toast.variant]} rounded-lg px-4 py-3 shadow-md transition-all`}
          >
            {iconMap[toast.variant]}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0F1E3D] leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
