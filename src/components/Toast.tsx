import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm animate-toast-in"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#1A1F2B] border border-white/[0.12] shadow-xl shadow-black/50 text-sm text-zinc-100">
        <div className="flex items-center gap-2.5 min-w-0">
          {toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{toast.text}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar notificación"
          className="text-zinc-400 hover:text-white p-1 -mr-1 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
