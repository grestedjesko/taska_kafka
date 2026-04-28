'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import Avatar from './Avatar'

function StarIcon({ filled, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? '#FBBF24' : 'none'}
      stroke="#FBBF24"
      strokeWidth="1.5"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function StarRating({ count, size = 15 }) {
  return (
    <span className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <StarIcon key={i} filled={i < count} size={size} />
      ))}
    </span>
  )
}

function InteractiveStarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0)

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHovered(i + 1)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(i + 1)}
          className="transition-transform hover:scale-110 active:scale-95"
        >
          <StarIcon filled={i < (hovered || value)} size={26} />
        </button>
      ))}
    </div>
  )
}

function formatDate(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now - date
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffDays === 0) return 'Сегодня'
  if (diffDays === 1) return 'Вчера'
  if (diffDays < 7) return `${diffDays} дн. назад`

  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
}

function ReviewItem({ review }) {
  const authorName = review.author?.name || review.author?.email?.split('@')[0] || 'Пользователь'

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-3">
        <Avatar src={review.author?.avatarUrl} name={authorName} size={40} />
        <div className="flex flex-col gap-0.5">
          <span className="font-inter text-[15px] font-semibold text-primary">
            {authorName}
          </span>
          <span className="font-inter text-[13px] text-text-muted">{formatDate(review.createdAt)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <StarRating count={review.rating} />
        {review.tag && (
          <span className="font-inter text-[13px] text-text-muted">{review.tag}</span>
        )}
      </div>

      <p className="font-inter text-[15px] text-text-main leading-relaxed">{review.text}</p>
    </div>
  )
}

export default function Reviews({ designerId, initialReviews, hideTitle = false }) {
  const { user } = useAuth()
  const [reviews, setReviews] = useState(initialReviews || [])
  const [loading, setLoading] = useState(!initialReviews)
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  // pendingReview — отзыв отправлен и ждёт модерации (или отклонён)
  const [pendingReview, setPendingReview] = useState(null)

  const isClient = user?.role === 'customer'
  // Активные отзывы в списке — только approved (бэк уже фильтрует)
  const alreadyActiveReview = reviews.some((r) => r.author?.id === user?.id)
  const showForm = isClient && !alreadyActiveReview && !pendingReview

  useEffect(() => {
    if (initialReviews) return
    if (!designerId) return
    setLoading(true)
    fetch(`/api/reviews?designerId=${designerId}`)
      .then((r) => r.json())
      .then((data) => setReviews(data.reviews || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [designerId, initialReviews])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) { setSubmitError('Поставьте оценку'); return }
    if (!text.trim()) { setSubmitError('Напишите отзыв'); return }
    if (text.trim().length < 5) { setSubmitError('Отзыв должен содержать не менее 5 символов'); return }

    setSubmitting(true)
    setSubmitError(null)

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ designerId, rating, text }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setPendingReview(data.review)
      setRating(0)
      setText('')
    } catch (err) {
      setSubmitError(err.message || 'Не удалось отправить отзыв')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-white rounded-[20px] p-6 flex flex-col gap-5">
      {!hideTitle && <h2 className="font-inter text-[20px] font-bold text-text-main">Отзывы</h2>}
      {/* Review form for authenticated clients */}
      {showForm && (
        <form id="review-form" onSubmit={handleSubmit} className="flex flex-col gap-3 pb-5 border-b border-[#F0F0F0]">
          <p className="font-inter text-[14px] font-semibold text-text-main">Оставить отзыв</p>

          <InteractiveStarRating value={rating} onChange={setRating} />

          <textarea
            value={text}
            onChange={(e) => { setText(e.target.value); setSubmitError(null) }}
            placeholder="Расскажите о вашем опыте сотрудничества..."
            rows={3}
            className="w-full px-4 py-3 bg-[#F7F7F7] border border-transparent rounded-[12px] text-text-main text-[14px] font-inter placeholder:text-placeholder outline-none focus:border-primary/40 transition-colors resize-none"
          />

          {submitError && (
            <p className="font-inter text-[13px] text-red-500">{submitError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="self-start h-10 px-5 rounded-btn bg-primary text-white text-[14px] font-semibold font-inter hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Отправка...' : 'Опубликовать'}
          </button>
        </form>
      )}

      {pendingReview && (
        <div className="pb-5 border-b border-[#F0F0F0] flex flex-col gap-2">
          {pendingReview.status === 'pending_moderation' && (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center h-[22px] px-2.5 rounded-full bg-blue-50 text-blue-600 text-[12px] font-semibold font-inter">
                На проверке
              </span>
              <p className="font-inter text-[14px] text-text-muted">
                Отзыв отправлен и проходит модерацию. Он появится после проверки.
              </p>
            </div>
          )}
          {pendingReview.status === 'rejected' && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center h-[22px] px-2.5 rounded-full bg-red-50 text-red-500 text-[12px] font-semibold font-inter">
                  Отклонён
                </span>
                <p className="font-inter text-[14px] text-red-500">Отзыв не прошёл модерацию.</p>
              </div>
              {pendingReview.moderation_details?.text && (
                <p className="font-inter text-[13px] text-red-400 leading-snug">
                  {pendingReview.moderation_details.text}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Reviews list */}
      {loading ? (
        <p className="font-inter text-[14px] text-text-muted">Загрузка отзывов...</p>
      ) : reviews.length === 0 ? (
        <p className="font-inter text-[15px] text-text-muted">
          {isClient && !alreadyActiveReview && !pendingReview ? (
            <>Отзывов пока нет,{' '}<a href="#review-form" className="text-primary hover:underline">оставьте первый</a></>
          ) : (
            'Отзывов пока нет'
          )}
        </p>
      ) : (
        <div className="flex flex-col gap-5 divide-y divide-[#F0F0F0]">
          {reviews.map((review, i) => (
            <div key={review.id} className={i > 0 ? 'pt-5' : ''}>
              <ReviewItem review={review} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
