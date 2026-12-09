import { Ico } from './Icons'

export type ToastKind = 'info' | 'warn' | 'error'

export interface ToastItem {
  id: number
  text: string
  kind: ToastKind
}

export function Toasts({ items, onDismiss }: { items: ToastItem[]; onDismiss: (id: number) => void }) {
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map((toast) => (
        <div key={toast.id} className={`toast ${toast.kind}`}>
          <Ico name={toast.kind === 'info' ? 'info' : 'info'} size={16} />
          <span>{toast.text}</span>
          <button type="button" onClick={() => onDismiss(toast.id)} aria-label="알림 닫기">
            <Ico name="x" size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
