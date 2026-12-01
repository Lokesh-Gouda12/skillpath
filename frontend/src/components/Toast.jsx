import { createContext, useCallback, useContext, useState } from 'react'
import { CheckCircle2, Info, X, XCircle } from 'lucide-react'

const ToastContext = createContext(null)
export const useToast = () => useContext(ToastContext)

const TONE = {
  success: { icon: CheckCircle2, cls: 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100', iconCls: 'text-emerald-400' },
  error: { icon: XCircle, cls: 'border-red-500/40 bg-red-950/90 text-red-100', iconCls: 'text-red-400' },
  info: { icon: Info, cls: 'border-violet-500/40 bg-[#141428]/95 text-slate-100', iconCls: 'text-violet-400' },
}

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])

  const push = useCallback((message, tone = 'info', duration = 3400) => {
    const id = Date.now() + Math.random()
    setItems((prev) => [...prev, { id, message, tone }])
    setTimeout(() => {
      setItems((prev) => prev.filter((x) => x.id !== id))
    }, duration)
  }, [])

  const remove = (id) => setItems((prev) => prev.filter((x) => x.id !== id))

  return (
    <ToastContext.Provider value={{
      toast: push,
      success: (m) => push(m, 'success'),
      error: (m) => push(m, 'error'),
      info: (m) => push(m, 'info'),
    }}>
      {children}
      <div className="no-print pointer-events-none fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2.5">
        {items.map((t) => {
          const cfg = TONE[t.tone] || TONE.info
          const Icon = cfg.icon
          return (
            <div
              key={t.id}
              className={`fade-up pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-md ${cfg.cls}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${cfg.iconCls}`} />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button onClick={() => remove(t.id)} className="opacity-60 hover:opacity-100" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
