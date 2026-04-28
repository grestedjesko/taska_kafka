'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

const STATUS_LABELS = {
  pending_moderation: 'На модерации',
  active: 'Активно',
  rejected: 'Отклонено',
  paused: 'Приостановлено',
  archived: 'Архив',
  draft: 'Черновик',
}

const STATUS_COLORS = {
  pending_moderation: 'bg-amber-50 text-amber-700 border-amber-200',
  active: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  paused: 'bg-gray-50 text-gray-600 border-gray-200',
  archived: 'bg-gray-50 text-gray-500 border-gray-200',
  draft: 'bg-blue-50 text-blue-600 border-blue-200',
}

function Badge({ status }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {STATUS_LABELS[status] || status}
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

export default function AdminListings() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [toast, setToast] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)

  const status = searchParams.get('status') || ''
  const category = searchParams.get('category') || ''

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (category) params.set('category', category)
      params.set('limit', '100')
      const res = await fetch(`/api/admin/listings?${params}`)
      if (res.ok) {
        const data = await res.json()
        setListings(data.listings || [])
      }
    } finally {
      setLoading(false)
    }
  }, [status, category])

  useEffect(() => { load() }, [load])

  const setFilter = (key, value) => {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value); else p.delete(key)
    router.push(`/admin/listings?${p}`)
  }

  const handleAction = async (id, action, reason) => {
    setActionLoading(`${action}-${id}`)
    try {
      const res = await fetch(`/api/admin/listings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      })
      if (res.ok) {
        const data = await res.json()
        setListings(prev => prev.map(l => l.id === id ? data.listing : l))
        showToast(action === 'approve' ? 'Объявление одобрено' : 'Объявление отклонено')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Удалить объявление? Это действие необратимо.')) return
    setActionLoading(`delete-${id}`)
    try {
      const res = await fetch(`/api/admin/listings/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setListings(prev => prev.filter(l => l.id !== id))
        showToast('Объявление удалено')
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
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-[14px] font-medium transition-all ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
          {toast.msg}
        </div>
      )}

      {/* Reject modal */}
      {rejectTarget && (
        <RejectModal
          onClose={() => setRejectTarget(null)}
          onConfirm={reason => { handleAction(rejectTarget, 'reject', reason); setRejectTarget(null) }}
        />
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[24px] font-bold text-text-main font-inter">Объявления</h1>
        <span className="text-[13px] text-text-muted">{listings.length} записей</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        {['', 'pending_moderation', 'active', 'rejected', 'paused', 'archived'].map(s => (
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

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-text-muted text-[14px]">Загрузка…</div>
        ) : listings.length === 0 ? (
          <div className="p-12 text-center text-text-muted text-[14px]">Объявлений нет</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-[#EBEBEB] bg-[#FAFAFA]">
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">ID</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Название</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Категория</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Статус</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Пользователь</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Дата</th>
                  <th className="text-right px-4 py-3 text-[12px] font-semibold text-text-muted">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {listings.map(l => (
                  <tr key={l.id} className="hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-4 py-3 text-[13px] text-text-muted font-mono">#{l.id}</td>
                    <td className="px-4 py-3">
                      <div className="max-w-[200px]">
                        <p className="text-[13px] font-medium text-text-main truncate">{l.title}</p>
                        {l.moderation_details?.reason && (
                          <p className="text-[11px] text-red-500 truncate mt-0.5">{l.moderation_details.reason}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-text-muted">{l.category}</td>
                    <td className="px-4 py-3"><Badge status={l.status} /></td>
                    <td className="px-4 py-3 text-[13px] text-text-muted">ID {l.user_id}</td>
                    <td className="px-4 py-3 text-[12px] text-text-muted">{new Date(l.created_at).toLocaleDateString('ru')}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {l.status !== 'active' && (
                          <button
                            onClick={() => handleAction(l.id, 'approve')}
                            disabled={actionLoading === `approve-${l.id}`}
                            className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-[12px] font-medium hover:bg-green-100 disabled:opacity-50 transition-colors"
                          >
                            Одобрить
                          </button>
                        )}
                        {l.status !== 'rejected' && (
                          <button
                            onClick={() => setRejectTarget(l.id)}
                            disabled={!!actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[12px] font-medium hover:bg-amber-100 disabled:opacity-50 transition-colors"
                          >
                            Отклонить
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(l.id)}
                          disabled={actionLoading === `delete-${l.id}`}
                          className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 text-[12px] font-medium hover:bg-red-100 disabled:opacity-50 transition-colors"
                        >
                          Удалить
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
