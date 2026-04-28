'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

const STATUS_LABELS = {
  pending_moderation: 'На модерации',
  active: 'Одобрен',
  rejected: 'Отклонён',
}

const STATUS_COLORS = {
  pending_moderation: 'bg-amber-50 text-amber-700 border-amber-200',
  active: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
}

function Badge({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

function Stars({ rating }) {
  return (
    <span className="text-amber-400 text-[13px]">
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

function RejectModal({ onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-[17px] font-bold text-text-main mb-3 font-inter">Причина отклонения</h3>
        <textarea
          value={reason}
          onChange={e => setReason(e.target.value)}
          placeholder="Укажите причину (необязательно)"
          className="w-full border border-[#EBEBEB] rounded-xl px-3 py-2 text-[14px] resize-none h-24 focus:outline-none focus:ring-2 focus:ring-primary/30"
        />
        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-[#EBEBEB] text-[14px] font-medium text-text-muted hover:bg-[#F7F7F8]">
            Отмена
          </button>
          <button onClick={() => onConfirm(reason)} className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-[14px] font-medium hover:bg-red-600">
            Отклонить
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminReviews() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [toast, setToast] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [expanded, setExpanded] = useState(null)

  const status = searchParams.get('status') || ''

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      params.set('limit', '100')
      const res = await fetch(`/api/admin/reviews?${params}`)
      if (res.ok) {
        const data = await res.json()
        setReviews(data.reviews || [])
      }
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => { load() }, [load])

  const setFilter = (key, value) => {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value); else p.delete(key)
    router.push(`/admin/reviews?${p}`)
  }

  const handleAction = async (id, action, reason) => {
    setActionLoading(`${action}-${id}`)
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      })
      if (res.ok) {
        const data = await res.json()
        setReviews(prev => prev.map(r => r.id === id ? data.review : r))
        showToast(action === 'approve' ? 'Отзыв одобрен' : 'Отзыв отклонён')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Удалить отзыв? Это действие необратимо.')) return
    setActionLoading(`delete-${id}`)
    try {
      const res = await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setReviews(prev => prev.filter(r => r.id !== id))
        showToast('Отзыв удалён')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="p-8">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-[14px] font-medium transition-all ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
          {toast.msg}
        </div>
      )}

      {rejectTarget && (
        <RejectModal
          onClose={() => setRejectTarget(null)}
          onConfirm={reason => { handleAction(rejectTarget, 'reject', reason); setRejectTarget(null) }}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[24px] font-bold text-text-main font-inter">Отзывы</h1>
        <span className="text-[13px] text-text-muted">{reviews.length} записей</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {['', 'pending_moderation', 'active', 'rejected'].map(s => (
          <button
            key={s}
            onClick={() => setFilter('status', s)}
            className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
              status === s
                ? 'bg-primary text-white border-primary'
                : 'bg-white text-text-muted border-[#EBEBEB] hover:border-primary/50'
            }`}
          >
            {s ? STATUS_LABELS[s] || s : 'Все'}
          </button>
        ))}
      </div>

      {/* Cards */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center text-text-muted text-[14px]">Загрузка…</div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center text-text-muted text-[14px]">Отзывов нет</div>
      ) : (
        <div className="space-y-3">
          {reviews.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
              <div className="flex items-start gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Stars rating={r.rating} />
                    {r.tag && (
                      <span className="px-2 py-0.5 rounded-md bg-[#F7F7F8] text-[11px] text-text-muted">{r.tag}</span>
                    )}
                    <Badge status={r.status} />
                    <span className="text-[11px] text-text-muted">ID {r.id}</span>
                  </div>
                  <p
                    className={`text-[14px] text-text-main cursor-pointer ${expanded === r.id ? '' : 'line-clamp-2'}`}
                    onClick={() => setExpanded(expanded === r.id ? null : r.id)}
                  >
                    {r.text}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[12px] text-text-muted">
                    <span>Дизайнер: ID {r.designer_id}</span>
                    <span>Автор: ID {r.author_id}</span>
                    <span>{new Date(r.created_at).toLocaleDateString('ru')}</span>
                  </div>
                  {r.moderation_details?.reason && (
                    <p className="mt-1 text-[12px] text-red-500">{r.moderation_details.reason}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {r.status !== 'active' && (
                    <button
                      onClick={() => handleAction(r.id, 'approve')}
                      disabled={actionLoading === `approve-${r.id}`}
                      className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-[12px] font-medium hover:bg-green-100 disabled:opacity-50 transition-colors"
                    >
                      Одобрить
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      onClick={() => setRejectTarget(r.id)}
                      disabled={!!actionLoading}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[12px] font-medium hover:bg-amber-100 disabled:opacity-50 transition-colors"
                    >
                      Отклонить
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(r.id)}
                    disabled={actionLoading === `delete-${r.id}`}
                    className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 text-[12px] font-medium hover:bg-red-100 disabled:opacity-50 transition-colors"
                  >
                    Удалить
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
