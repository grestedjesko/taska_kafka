'use client'

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Generic confirmation modal.
 * @param {string}   title        — heading text
 * @param {string}   description  — body text
 * @param {string}   confirmLabel — confirm button label
 * @param {string}   [confirmVariant] — 'primary' (default dark) | 'danger' | 'green'
 * @param {boolean}  busy         — disables buttons while request is in flight
 * @param {function} onConfirm    — called on confirm
 * @param {function} onCancel     — called on cancel / close
 */
export default function ConfirmModal({
  title,
  description,
  confirmLabel = 'Подтвердить',
  confirmVariant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const confirmCls =
    confirmVariant === 'danger'
      ? 'bg-red-500 hover:bg-red-600 text-white'
      : confirmVariant === 'green'
      ? 'bg-primary hover:bg-primary/90 text-white'
      : 'bg-[#1A1A1A] hover:bg-[#2D2D2D] text-white'

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px]"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-[400px] p-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <h2 className="font-inter font-bold text-[20px] text-text-main leading-snug">{title}</h2>
          <button
            onClick={onCancel}
            disabled={busy}
            className="flex-shrink-0 flex items-center justify-center w-8 h-8 text-text-muted hover:text-text-main transition-colors disabled:opacity-40"
          >
            <CloseIcon />
          </button>
        </div>

        {description && (
          <p className="font-inter text-[14px] text-text-muted mb-6 leading-relaxed">{description}</p>
        )}

        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`flex-1 h-11 rounded-[14px] font-inter font-semibold text-[15px] transition-colors disabled:opacity-40 ${confirmCls}`}
          >
            {busy ? 'Подождите...' : confirmLabel}
          </button>
          <button
            onClick={onCancel}
            disabled={busy}
            className="flex-1 h-11 rounded-[14px] bg-[#F3F3F3] text-text-main font-inter font-medium text-[15px] hover:bg-[#EBEBEB] transition-colors disabled:opacity-40"
          >
            Отмена
          </button>
        </div>
      </div>
    </div>
  )
}
