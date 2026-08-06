import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'

const icons = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
}

const tones = {
  info: 'border-sky-500/20 bg-sky-500/12',
  success: 'border-emerald-500/20 bg-emerald-500/12',
  warning: 'border-amber-500/20 bg-amber-500/12',
  danger: 'border-rose-500/20 bg-rose-500/12',
}

export function ToastCenter() {
  const toasts = useAppStore((state) => state.toasts)
  const dismissToast = useAppStore((state) => state.dismissToast)

  return (
    <div className="fixed right-4 top-4 z-[60] flex w-[min(92vw,24rem)] flex-col gap-3">
      {toasts.map((toast) => {
        const Icon = icons[toast.type] ?? icons.info

        return (
          <article key={toast.id} className={`rounded-3xl border p-4 shadow-xl backdrop-blur-xl ${tones[toast.type]}`}>
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[var(--text)]">{toast.title}</p>
                {toast.description ? <p className="mt-1 text-sm text-[var(--text-muted)]">{toast.description}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-full p-1 text-[var(--text-muted)] transition hover:bg-black/5 hover:text-[var(--text)] dark:hover:bg-white/10"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}