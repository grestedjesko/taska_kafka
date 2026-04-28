'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'

const ROLE_LABELS = { designer: 'Дизайнер', customer: 'Заказчик', admin: 'Админ' }
const ROLE_COLORS = {
  designer: 'bg-blue-50 text-blue-700 border-blue-200',
  customer: 'bg-purple-50 text-purple-700 border-purple-200',
  admin: 'bg-orange-50 text-orange-700 border-orange-200',
}

const LISTING_STATUS_LABELS = {
  pending_moderation: 'На модерации',
  active: 'Активно',
  rejected: 'Отклонено',
  paused: 'Приостановлено',
  archived: 'Архив',
  draft: 'Черновик',
}

const LISTING_STATUS_COLORS = {
  pending_moderation: 'bg-amber-50 text-amber-700 border-amber-200',
  active: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  paused: 'bg-gray-50 text-gray-600 border-gray-200',
  archived: 'bg-gray-50 text-gray-500 border-gray-200',
  draft: 'bg-blue-50 text-blue-600 border-blue-200',
}

function Badge({ label, color }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${color}`}>
      {label}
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

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-[14px] font-medium transition-all ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
      {toast.msg}
    </div>
  )
}

export default function UserDetailPage() {
  const { id } = useParams()
  const router = useRouter()

  const [user, setUser] = useState(null)
  const [listings, setListings] = useState([])
  const [reviews, setReviews] = useState([])
  const [tab, setTab] = useState('listings')
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [toast, setToast] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [expandedReview, setExpandedReview] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [uRes, lRes, rRes] = await Promise.all([
        fetch(`/api/admin/users/${id}`),
        fetch(`/api/admin/listings?user_id=${id}&limit=100`),
        fetch(`/api/admin/reviews?designer_id=${id}&limit=100`),
      ])
      if (uRes.ok) { const d = await uRes.json(); setUser(d.user) }
      if (lRes.ok) { const d = await lRes.json(); setListings(d.listings || []) }
      if (rRes.ok) { const d = await rRes.json(); setReviews(d.reviews || []) }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  const handleBanToggle = async () => {
    const action = user.is_banned ? 'unban' : 'ban'
    setActionLoading('ban')
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (res.ok) {
        const d = await res.json()
        setUser(d.user)
        showToast(action === 'ban' ? 'Пользователь заблокирован' : 'Пользователь разблокирован')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleListingAction = async (listingId, action, reason) => {
    setActionLoading(`listing-${action}-${listingId}`)
    try {
      const res = await fetch(`/api/admin/listings/${listingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      })
      if (res.ok) {
        const d = await res.json()
        setListings(prev => prev.map(l => l.id === listingId ? d.listing : l))
        showToast(action === 'approve' ? 'Объявление одобрено' : 'Объявление отклонено')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleListingDelete = async (listingId) => {
    if (!confirm('Удалить объявление? Это действие необратимо.')) return
    setActionLoading(`listing-delete-${listingId}`)
    try {
      const res = await fetch(`/api/admin/listings/${listingId}`, { method: 'DELETE' })
      if (res.ok) {
        setListings(prev => prev.filter(l => l.id !== listingId))
        showToast('Объявление удалено')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleReviewDelete = async (reviewId) => {
    if (!confirm('Удалить отзыв? Это действие необратимо.')) return
    setActionLoading(`review-delete-${reviewId}`)
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, { method: 'DELETE' })
      if (res.ok) {
        setReviews(prev => prev.filter(r => r.id !== reviewId))
        showToast('Отзыв удалён')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  const handleReviewAction = async (reviewId, action, reason) => {
    setActionLoading(`review-${action}-${reviewId}`)
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, reason }),
      })
      if (res.ok) {
        const d = await res.json()
        setReviews(prev => prev.map(r => r.id === reviewId ? d.review : r))
        showToast(action === 'approve' ? 'Отзыв одобрен' : 'Отзыв отклонён')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="p-8">
        <p className="text-text-muted text-[14px]">Пользователь не найден</p>
        <Link href="/admin/users" className="text-primary text-[13px] mt-2 inline-block hover:underline">← Назад</Link>
      </div>
    )
  }

  const initials = (user.name || user.username || user.email)[0].toUpperCase()
  const displayName = user.name || user.username || user.email.split('@')[0]

  return (
    <div className="p-8">
      <Toast toast={toast} />

      {rejectTarget && (
        <RejectModal
          onClose={() => setRejectTarget(null)}
          onConfirm={reason => {
            const { type, id: targetId } = rejectTarget
            if (type === 'listing') handleListingAction(targetId, 'reject', reason)
            else handleReviewAction(targetId, 'reject', reason)
            setRejectTarget(null)
          }}
        />
      )}

      {/* Back */}
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-[13px] text-text-muted hover:text-text-main mb-6 transition-colors">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Все пользователи
      </Link>

      {/* User card */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-[20px] font-bold text-primary flex-shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-[20px] font-bold text-text-main font-inter">{displayName}</h1>
                <Badge
                  label={ROLE_LABELS[user.role] || user.role}
                  color={ROLE_COLORS[user.role] || 'bg-gray-100 text-gray-600 border-gray-200'}
                />
                {user.is_banned && (
                  <Badge label="Заблокирован" color="bg-red-50 text-red-600 border-red-200" />
                )}
              </div>
              <p className="text-[13px] text-text-muted">{user.email}</p>
              {user.telegram && <p className="text-[12px] text-text-muted mt-0.5">{user.telegram}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <p className="text-[11px] text-text-muted">Регистрация</p>
              <p className="text-[13px] text-text-main">{new Date(user.created_at).toLocaleDateString('ru')}</p>
            </div>
            {user.role !== 'admin' && (
              <button
                onClick={handleBanToggle}
                disabled={actionLoading === 'ban'}
                className={`px-4 py-2 rounded-xl text-[13px] font-medium border transition-colors disabled:opacity-50 ${
                  user.is_banned
                    ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                    : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                }`}
              >
                {user.is_banned ? 'Разблокировать' : 'Заблокировать'}
              </button>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex gap-6 mt-5 pt-5 border-t border-[#EBEBEB]">
          <div>
            <p className="text-[11px] text-text-muted uppercase tracking-wider">Объявлений</p>
            <p className="text-[22px] font-bold text-text-main font-inter">{listings.length}</p>
          </div>
          <div>
            <p className="text-[11px] text-text-muted uppercase tracking-wider">Отзывов</p>
            <p className="text-[22px] font-bold text-text-main font-inter">{reviews.length}</p>
          </div>
          {user.rating > 0 && (
            <div>
              <p className="text-[11px] text-text-muted uppercase tracking-wider">Рейтинг</p>
              <p className="text-[22px] font-bold text-text-main font-inter flex items-center gap-1">
                <span className="text-amber-400 text-[18px]">★</span>
                {Number(user.rating).toFixed(1)}
              </p>
            </div>
          )}
          <div>
            <p className="text-[11px] text-text-muted uppercase tracking-wider">ID</p>
            <p className="text-[13px] font-mono text-text-muted mt-1">#{user.id}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-white rounded-xl border border-[#EBEBEB] p-1 w-fit">
        {[
          { key: 'listings', label: `Объявления (${listings.length})` },
          { key: 'reviews', label: `Отзывы (${reviews.length})` },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-[13px] font-medium transition-colors ${
              tab === t.key
                ? 'bg-primary text-white'
                : 'text-text-muted hover:text-text-main'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Listings tab */}
      {tab === 'listings' && (
        <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
          {listings.length === 0 ? (
            <div className="p-12 text-center text-text-muted text-[14px]">Нет объявлений</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-[#EBEBEB] bg-[#FAFAFA]">
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">ID</th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Название</th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Категория</th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Статус</th>
                    <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Дата</th>
                    <th className="text-right px-4 py-3 text-[12px] font-semibold text-text-muted">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEBEB]">
                  {listings.map(l => (
                    <tr key={l.id} className="hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-4 py-3 text-[13px] text-text-muted font-mono">#{l.id}</td>
                      <td className="px-4 py-3">
                        <div className="max-w-[220px]">
                          <p className="text-[13px] font-medium text-text-main truncate">{l.title}</p>
                          {l.moderation_details?.reason && (
                            <p className="text-[11px] text-red-500 truncate mt-0.5">{l.moderation_details.reason}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[13px] text-text-muted">{l.category}</td>
                      <td className="px-4 py-3">
                        <Badge
                          label={LISTING_STATUS_LABELS[l.status] || l.status}
                          color={LISTING_STATUS_COLORS[l.status] || 'bg-gray-100 text-gray-600 border-gray-200'}
                        />
                      </td>
                      <td className="px-4 py-3 text-[12px] text-text-muted">{new Date(l.created_at).toLocaleDateString('ru')}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {l.status !== 'active' && (
                            <button
                              onClick={() => handleListingAction(l.id, 'approve')}
                              disabled={!!actionLoading}
                              className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-[12px] font-medium hover:bg-green-100 disabled:opacity-50 transition-colors"
                            >
                              Одобрить
                            </button>
                          )}
                          {l.status !== 'rejected' && (
                            <button
                              onClick={() => setRejectTarget({ type: 'listing', id: l.id })}
                              disabled={!!actionLoading}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[12px] font-medium hover:bg-amber-100 disabled:opacity-50 transition-colors"
                            >
                              Отклонить
                            </button>
                          )}
                          <button
                            onClick={() => handleListingDelete(l.id)}
                            disabled={!!actionLoading}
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
      )}

      {/* Reviews tab */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-12 text-center text-text-muted text-[14px]">
              Нет отзывов
            </div>
          ) : reviews.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
              <div className="flex items-start gap-4 px-5 py-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <Stars rating={r.rating} />
                    {r.tag && (
                      <span className="px-2 py-0.5 rounded-md bg-[#F7F7F8] text-[11px] text-text-muted">{r.tag}</span>
                    )}
                    <Badge
                      label={{ pending_moderation: 'На модерации', active: 'Одобрен', rejected: 'Отклонён' }[r.status] || r.status}
                      color={{ pending_moderation: 'bg-amber-50 text-amber-700 border-amber-200', active: 'bg-green-50 text-green-700 border-green-200', rejected: 'bg-red-50 text-red-700 border-red-200' }[r.status] || 'bg-gray-100 text-gray-600 border-gray-200'}
                    />
                    <span className="text-[11px] text-text-muted">ID {r.id}</span>
                  </div>
                  <p
                    className={`text-[14px] text-text-main cursor-pointer ${expandedReview === r.id ? '' : 'line-clamp-2'}`}
                    onClick={() => setExpandedReview(expandedReview === r.id ? null : r.id)}
                  >
                    {r.text}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[12px] text-text-muted">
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
                      onClick={() => handleReviewAction(r.id, 'approve')}
                      disabled={!!actionLoading}
                      className="px-2.5 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-[12px] font-medium hover:bg-green-100 disabled:opacity-50 transition-colors"
                    >
                      Одобрить
                    </button>
                  )}
                  {r.status !== 'rejected' && (
                    <button
                      onClick={() => setRejectTarget({ type: 'review', id: r.id })}
                      disabled={!!actionLoading}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-[12px] font-medium hover:bg-amber-100 disabled:opacity-50 transition-colors"
                    >
                      Отклонить
                    </button>
                  )}
                  <button
                    onClick={() => handleReviewDelete(r.id)}
                    disabled={!!actionLoading}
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
