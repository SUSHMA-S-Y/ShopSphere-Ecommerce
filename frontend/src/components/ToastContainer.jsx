import { CheckCircle2, Heart, Info } from 'lucide-react'
import { useStore } from '../context/store'

function ToastContainer() {
  const { toasts } = useStore()

  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-fade-in pointer-events-auto flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          ) : toast.tone === 'rose' ? (
            <Heart className="h-4 w-4 shrink-0 fill-rose-400 text-rose-400" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-blue-400" />
          )}
          <span className="max-w-xs truncate">{toast.message}</span>
        </div>
      ))}
    </div>
  )
}

export default ToastContainer
