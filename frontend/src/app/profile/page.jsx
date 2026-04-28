'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Reviews from '@/components/Reviews'
import ListingProfileMenu from '@/components/ListingProfileMenu'
import ConfirmModal from '@/components/ConfirmModal'
import { formatDisplayPrice } from '@/lib/formatPrice'
import { useAuth } from '@/contexts/AuthContext'
import { categories } from '@/lib/data'

/* ── Icons ─────────────────────────────────────── */

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function MessageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function PencilIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function StarIcon({ size = 14, filled = true }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? '#FBBF24' : '#E0E0E0'} stroke={filled ? '#FBBF24' : '#E0E0E0'} strokeWidth="1.5">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function StarRating({ rating = 5, size = 14 }) {
  const full = Math.round(rating)
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} size={size} filled={i <= full} />
      ))}
    </div>
  )
}

function BarChartIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
      <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
}

function UploadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  )
}

function OpenIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

function RocketIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
    </svg>
  )
}

function LogoutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

/* ── Moderation field labels ────────────────────── */

const moderationFieldLabels = {
  title: 'Название',
  description: 'Описание',
  image: 'Изображение',
  price: 'Цена',
  contact: 'Контакт',
  reason: 'Причина',
}

/* ── Status helpers ────────────────────────────── */

const statusLabels = {
  active: 'Активно',
  archived: 'В архиве',
  paused: 'Приостановлено',
  pending_moderation: 'На модерации',
  rejected: 'Отклонено',
  draft: 'Черновик',
}

const statusColors = {
  active: 'bg-emerald-50 text-emerald-600',
  archived: 'bg-gray-100 text-gray-500',
  paused: 'bg-amber-50 text-amber-600',
  pending_moderation: 'bg-blue-50 text-blue-600',
  rejected: 'bg-red-50 text-red-500',
  draft: 'bg-gray-50 text-gray-400',
}

function getAvatarColor(name) {
  const colors = ['#5CC6A0', '#7C6EF0', '#F0A06E', '#E06B8F', '#4EA8DE', '#F5C26B']
  if (!name) return colors[0]
  const idx = name.charCodeAt(0) % colors.length
  return colors[idx]
}

function getActivePromotion(promotions = []) {
  const now = Date.now()
  return promotions
    .filter((promo) => {
      if (!promo?.is_active) return false
      if (!promo.expires_at) return true
      return new Date(promo.expires_at).getTime() > now
    })
    .sort((a, b) => new Date(b.activated_at || b.purchased_at || 0) - new Date(a.activated_at || a.purchased_at || 0))[0] || null
}

function formatPromotionEnds(expiresAt) {
  if (!expiresAt) return 'Продвижение активно'

  return `Активно до ${new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(expiresAt))}`
}

function formatPromotionBudget(promotion) {
  const budget = Number(promotion?.daily_budget_rub || 0)
  if (!budget) return null

  return `${budget.toLocaleString('ru-RU')} ₽/день`
}

function formatPromotionDuration(promotion) {
  const hours = Number(promotion?.duration_hours || 0)
  if (!hours) return null

  const days = Math.max(1, Math.round(hours / 24))
  const unit = days === 1 ? 'день' : days < 5 ? 'дня' : 'дней'
  return `${days} ${unit}`
}

/* ── Profile page ──────────────────────────────── */

export default function ProfilePage() {
  const { user, loading: authLoading, logout, refreshUser } = useAuth()
  const router = useRouter()

  const [listings, setListings] = useState([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [activePromotions, setActivePromotions] = useState({})
  const [activeTab, setActiveTab] = useState('active')
  const [publishConfirm, setPublishConfirm] = useState(null) // { id, originalStatus } | null
  const [publishBusy, setPublishBusy] = useState(false)
  const [editedToast, setEditedToast] = useState(false)
  const [moderationModal, setModerationModal] = useState(null)
  const [avatarDropdownOpen, setAvatarDropdownOpen] = useState(false)
  const [avatarHovered, setAvatarHovered] = useState(false)
  const [avatarPreview, setAvatarPreview] = useState(null)
  const [reviewsModalOpen, setReviewsModalOpen] = useState(false)
  const avatarDropdownRef = useRef(null)
  const avatarFileRef = useRef(null)
  const nameInputRef = useRef(null)

  // Inline name editing
  const [editingName, setEditingName] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState(null)

  function updateListingStatus(id, newStatus) {
    setListings((prev) => prev.map((l) => l.id === id ? { ...l, status: newStatus } : l))
  }

  function removeListing(id) {
    setListings((prev) => prev.filter((l) => l.id !== id))
  }

  // Redirect to home if not authenticated after load
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/')
    }
  }, [authLoading, user, router])

  // Show toast if redirected from edit page
  const [editedToastMessage, setEditedToastMessage] = useState('')
  useEffect(() => {
    const val = sessionStorage.getItem('listingEditedToast')
    if (val) {
      sessionStorage.removeItem('listingEditedToast')
      setEditedToastMessage(
        val === 'resubmitted'
          ? 'Объявление отправлено на повторную модерацию'
          : 'Объявление успешно отредактировано'
      )
      setEditedToast(true)
      const t = setTimeout(() => setEditedToast(false), 4000)
      return () => clearTimeout(t)
    }
  }, [])

  // Auto-focus input when editing starts
  useEffect(() => {
    if (editingName) nameInputRef.current?.focus()
  }, [editingName])

  // Fetch listings
  useEffect(() => {
    if (!user) return
    setListingsLoading(true)
    fetch('/api/listings/my')
      .then((r) => r.json())
      .then((data) => setListings(data.listings || []))
      .catch(() => setListings([]))
      .finally(() => setListingsLoading(false))
  }, [user])

  useEffect(() => {
    if (!user || listings.length === 0) {
      setActivePromotions({})
      return
    }

    let cancelled = false
    const promotableListings = listings.filter((listing) => listing.status !== 'archived' && listing.status !== 'rejected')

    Promise.all(
      promotableListings.map(async (listing) => {
        try {
          const res = await fetch(`/api/promotions?listingId=${encodeURIComponent(listing.id)}`)
          const data = await res.json()
          return [listing.id, getActivePromotion(data.promotions)]
        } catch {
          return [listing.id, null]
        }
      })
    ).then((entries) => {
      if (cancelled) return
      setActivePromotions(Object.fromEntries(entries.filter(([, promo]) => promo)))
    })

    return () => { cancelled = true }
  }, [user, listings])

  // Close avatar dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (avatarDropdownRef.current && !avatarDropdownRef.current.contains(e.target)) {
        setAvatarDropdownOpen(false)
      }
    }
    if (avatarDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [avatarDropdownOpen])

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setAvatarPreview(url)
    setAvatarDropdownOpen(false)
  }

  const handleDeleteAvatar = () => {
    setAvatarPreview(null)
    setAvatarDropdownOpen(false)
  }

  const handleStartEditName = (currentName) => {
    setNameInput(currentName)
    setNameError(null)
    setEditingName(true)
  }

  const handleCancelEditName = () => {
    setEditingName(false)
    setNameError(null)
  }

  const handleSaveName = async () => {
    if (!nameInput.trim()) return
    setSavingName(true)
    setNameError(null)
    try {
      const res = await fetch('/api/users/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: nameInput.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      await refreshUser()
      setEditingName(false)
    } catch (err) {
      setNameError(err.message || 'Не удалось сохранить')
    } finally {
      setSavingName(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    router.push('/')
  }

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <span className="font-inter text-[15px] text-text-muted">Загрузка...</span>
        </main>
      </div>
    )
  }

  const isDesigner = user.role === 'designer'

  const totalViews = listings.reduce((s, l) => s + (l.views || 0), 0)
  const totalResponses = listings.reduce((s, l) => s + (l.responses || 0), 0)

  const avatarColor = user.avatarColor || getAvatarColor(user.name || user.email)
  const displayName = user.name || user.email.split('@')[0]
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 pb-16">
          <div className="flex flex-col lg:flex-row gap-12 mt-8 sm:mt-10">

            {/* ════════ Left column — Profile ════════ */}
            <div className="lg:w-[320px] flex-shrink-0">
              <div className="lg:sticky lg:top-6 flex flex-col gap-6">

                {/* Avatar + name + rating */}
                <div className="flex flex-row lg:flex-col items-center lg:items-start gap-4">

                  {/* Avatar with hover overlay + dropdown */}
                  <div className="relative flex-shrink-0" ref={avatarDropdownRef}>
                    <button
                      className="relative w-12 h-12 lg:w-20 lg:h-20 rounded-full overflow-visible flex-shrink-0 group focus:outline-none"
                      onMouseEnter={() => setAvatarHovered(true)}
                      onMouseLeave={() => setAvatarHovered(false)}
                      onClick={() => setAvatarDropdownOpen((v) => !v)}
                    >
                      {/* Avatar image or initials */}
                      <div className="w-12 h-12 lg:w-20 lg:h-20 rounded-full overflow-hidden">
                        {avatarPreview || user.avatarUrl ? (
                          <img
                            src={avatarPreview || user.avatarUrl}
                            alt={displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div
                            className="w-full h-full flex items-center justify-center text-white text-[20px] lg:text-[30px] font-bold font-inter"
                            style={{ backgroundColor: avatarColor }}
                          >
                            {initial}
                          </div>
                        )}
                      </div>
                      {/* Hover overlay */}
                      <div className={`absolute inset-0 rounded-full bg-black/40 flex items-center justify-center transition-opacity duration-200 ${avatarHovered || avatarDropdownOpen ? 'opacity-100' : 'opacity-0'}`}>
                        <CameraIcon />
                      </div>
                    </button>

                    {/* Dropdown */}
                    {avatarDropdownOpen && (
                      <div className="absolute left-0 top-[calc(100%+8px)] z-30 bg-white rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.13)] border border-[#F0F0F0] py-1.5 min-w-[160px]">
                        <button
                          onClick={() => { setAvatarDropdownOpen(false) }}
                          className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
                        >
                          <OpenIcon />
                          Открыть
                        </button>
                        <button
                          onClick={() => avatarFileRef.current?.click()}
                          className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
                        >
                          <UploadIcon />
                          Загрузить
                        </button>
                        <button
                          onClick={handleDeleteAvatar}
                          className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
                        >
                          <TrashIcon />
                          Удалить
                        </button>
                      </div>
                    )}

                    <input
                      ref={avatarFileRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarFileChange}
                    />
                  </div>

                  <div>
                    {/* Name — inline edit */}
                    {editingName ? (
                      <div className="flex flex-col gap-2 mb-1">
                        <div className="flex items-center gap-1.5">
                          <input
                            ref={nameInputRef}
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveName()
                              if (e.key === 'Escape') handleCancelEditName()
                            }}
                            className="font-inter text-[18px] lg:text-[22px] font-bold text-text-main bg-transparent border-b border-[#D0D0D0] outline-none w-full leading-tight pb-0.5"
                          />
                          <button
                            onClick={handleSaveName}
                            disabled={savingName || !nameInput.trim()}
                            className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-[#F0F0F0] text-text-main hover:bg-[#E4E4E4] transition-colors disabled:opacity-40"
                            title="Сохранить"
                          >
                            <svg width="12" height="12" viewBox="0 0 20 20" fill="none">
                              <path d="M3 10l5 5 9-9" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </button>
                          <button
                            onClick={handleCancelEditName}
                            className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-[#F0F0F0] text-text-muted hover:bg-[#E4E4E4] transition-colors"
                            title="Отмена"
                          >
                            <svg width="10" height="10" viewBox="0 0 20 20" fill="none">
                              <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                          </button>
                        </div>
                        {nameError && (
                          <p className="font-inter text-[12px] text-red-500">{nameError}</p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 mb-1">
                        <h1 className="font-inter text-[18px] lg:text-[22px] font-bold text-text-main leading-tight">
                          {displayName}
                        </h1>
                        <button
                          onClick={() => handleStartEditName(displayName)}
                          className="flex-shrink-0 text-text-muted hover:text-text-main transition-colors"
                          title="Редактировать имя"
                        >
                          <PencilIcon />
                        </button>
                      </div>
                    )}
                    {/* Rating */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-inter font-semibold text-[16px] text-text-main tabular-nums">
                        {(user.rating ?? 5).toFixed(1)}
                      </span>
                      <StarRating rating={user.rating ?? 5} size={14} />
                      <button
                        onClick={() => setReviewsModalOpen(true)}
                        className="font-inter font-medium text-[14px] text-primary hover:opacity-80 transition-opacity"
                      >
                        {user.reviewsCount ?? 0} отзывов
                      </button>
                    </div>
                  </div>
                </div>

                {/* Stats — designers only */}
                {isDesigner && (
                  <div className="flex flex-col pt-5 border-t border-[#F0F0F0]">
                    {[
                      { label: 'Объявлений', value: listings.length, icon: <BarChartIcon /> },
                      { label: 'Просмотров', value: totalViews.toLocaleString('ru-RU'), icon: <EyeIcon /> },
                      { label: 'Откликов', value: totalResponses, icon: <MessageIcon /> },
                    ].map((stat) => (
                      <div key={stat.label} className="flex items-center justify-between h-8">
                        <div className="flex items-center gap-2.5 text-text-muted">
                          {stat.icon}
                          <span className="font-inter text-[14px]">{stat.label}</span>
                        </div>
                        <span className="font-inter text-[16px] font-bold text-text-main tabular-nums">{stat.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                {!isDesigner && (
                  <div className="pt-5 border-t border-[#F0F0F0]">
                    <span className="inline-flex items-center h-7 px-3 rounded-full bg-[#EFF6FF] text-[12px] font-semibold text-primary font-inter">
                      Заказчик
                    </span>
                  </div>
                )}

                {/* Logout */}
                <div className="flex flex-col pt-5 border-t border-[#F0F0F0]">
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 h-8 text-red-500 hover:text-red-600 transition-colors w-full"
                  >
                    <LogoutIcon />
                    <span className="font-inter text-[14px]">Выйти</span>
                  </button>
                </div>

              </div>
            </div>

            {/* ════════ Right column ════════ */}
            <div className="flex-1 min-w-0">

              {!isDesigner ? (
                <div className="bg-white rounded-[20px] border border-[#F0F0F0] p-8 flex flex-col gap-4 items-start">
                  <h2 className="font-inter text-[22px] font-bold text-text-main">Добро пожаловать!</h2>
                  <p className="font-inter text-[15px] text-text-muted leading-relaxed">
                    Вы зарегистрированы как <span className="font-semibold text-text-main">заказчик</span>. Здесь вы можете управлять своим профилем и оставлять отзывы дизайнерам.
                  </p>
                </div>
              ) : (
              <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-inter text-[32px] font-bold text-text-main tracking-tight">
                  Мои объявления
                </h2>
                <Link
                  href="/profile/listing/new"
                  className="flex items-center gap-2 h-11 px-6 rounded-btn bg-primary text-white text-[15px] font-semibold font-inter hover:bg-primary/90 transition-colors"
                >
                  <PlusIcon />
                  <span className="hidden sm:inline">Разместить</span>
                </Link>
              </div>

              {/* ── Tabs ── */}
              <div className="flex items-center mb-2 border-b border-[#F0F0F0]">
                {[
                  { id: 'active', label: 'Активные', count: listings.filter(l => l.status === 'active' || l.status === 'pending_moderation').length },
                  { id: 'archived', label: 'Архив', count: listings.filter(l => l.status === 'archived').length },
                  { id: 'rejected', label: 'Отклонённые', count: listings.filter(l => l.status === 'rejected').length },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-2 px-5 py-3.5 text-[17px] font-semibold font-inter transition-colors ${
                      activeTab === tab.id
                        ? 'text-text-main after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-text-main after:rounded-full'
                        : 'text-text-muted hover:text-text-main'
                    }`}
                  >
                    {tab.label}
                    <span className={`text-[13px] font-medium tabular-nums ${activeTab === tab.id ? 'text-text-main' : 'text-text-muted/70'}`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {listingsLoading ? (
                <div className="py-10 text-center">
                  <p className="font-inter text-[15px] text-text-muted">Загрузка...</p>
                </div>
              ) : (() => {
                const tabListings = activeTab === 'active'
                  ? listings.filter(l => l.status === 'active' || l.status === 'pending_moderation')
                  : listings.filter(l => l.status === activeTab)
                if (tabListings.length === 0) return (
                  <div className="py-10 text-center">
                    <p className="font-inter text-[15px] text-text-muted mb-4">
                      {listings.length === 0 ? 'У вас пока нет объявлений' : 'Нет объявлений в этой категории'}
                    </p>
                    {listings.length === 0 && (
                      <Link
                        href="/profile/listing/new"
                        className="inline-flex items-center gap-1.5 h-10 px-5 rounded-btn bg-primary text-white text-[14px] font-semibold font-inter hover:bg-primary/90 transition-colors"
                      >
                        <PlusIcon />
                        Разместить первое
                      </Link>
                    )}
                  </div>
                )
                return (
                <div className="flex flex-col divide-y divide-[#F0F0F0]">
                  {tabListings.map((listing) => {
                    const displayPrice = formatDisplayPrice(listing.base_price)
                    const images = Array.isArray(listing.images) ? listing.images : []
                    const coverImage = images[0]?.url || null
                    const isPending = listing.status === 'pending_moderation'
                    const isRejected = listing.status === 'rejected'
                    const moderationErrors = listing.moderation_details || {}
                    const activePromotion = activePromotions[listing.id]
                    const promotionBudget = formatPromotionBudget(activePromotion)
                    const promotionDuration = formatPromotionDuration(activePromotion)

                    return (
                      <div key={listing.id} className="py-4">
                        <div className="flex gap-4">
                          {/* Thumbnail */}
                          <button
                            onClick={() => router.push(`/listing/${listing.id}`)}
                            className="w-[148px] h-[104px] rounded-[12px] overflow-hidden bg-[#F0F0F0] flex-shrink-0 hover:opacity-80 transition-opacity"
                          >
                            {coverImage && (
                              <img src={coverImage} alt={listing.title} className="w-full h-full object-cover" />
                            )}
                          </button>

                          {/* Content row */}
                          <div className="flex-1 min-w-0 flex gap-4 h-[104px]">

                            {/* Left: badge → title → price (tight group) */}
                            <div className="flex flex-col gap-1.5 flex-1 min-w-0 py-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center h-[22px] px-2.5 rounded-md bg-[#F3F3F3] text-[12px] font-medium text-text-muted font-inter">
                                  {categories.find((c) => c.value === listing.category)?.label ?? listing.category}
                                </span>
                                {isPending && (
                                  <span className="inline-flex items-center h-[22px] px-2.5 rounded-md bg-blue-50 text-blue-600 text-[12px] font-medium font-inter">
                                    Проверяется
                                  </span>
                                )}
                                {isRejected && (
                                  <button
                                    onClick={() => setModerationModal({ details: moderationErrors, title: listing.title })}
                                    className="inline-flex items-center gap-1.5 h-[22px] px-2.5 rounded-md bg-red-50 text-red-500 text-[12px] font-medium font-inter hover:bg-red-100 transition-colors"
                                  >
                                    Отклонено
                                    <span className="flex items-center justify-center w-[14px] h-[14px] rounded-full border border-red-300 text-[9px] font-bold leading-none">?</span>
                                  </button>
                                )}
                              </div>
                              <button
                                onClick={() => router.push(`/listing/${listing.id}`)}
                                className="text-left hover:opacity-80 transition-opacity"
                              >
                                <h3 className="font-inter text-[15px] font-semibold text-text-main leading-snug line-clamp-2">
                                  {listing.title}
                                </h3>
                              </button>
                              <span className="font-inter text-[16px] font-semibold text-text-main">{displayPrice}</span>
                            </div>

                            {/* Right: counters → buttons */}
                            {isRejected ? (
                              <div className="flex flex-col justify-end flex-shrink-0 items-end py-0.5 h-full">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => router.push(`/profile/listing/edit?id=${listing.id}`)}
                                    className="h-9 px-4 rounded-[10px] bg-[#F3F3F3] text-[13px] font-medium font-inter text-text-main hover:bg-[#EBEBEB] transition-colors whitespace-nowrap"
                                  >
                                    Редактировать
                                  </button>
                                  <ListingProfileMenu
                                    listingId={listing.id}
                                    status={listing.status}
                                    onStatusChange={updateListingStatus}
                                    onDelete={removeListing}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col justify-between flex-shrink-0 items-end py-0.5">
                                <div className="flex items-center gap-3 text-text-muted">
                                  <div className="flex items-center gap-1">
                                    <EyeIcon />
                                    <span className="font-inter text-[13px] tabular-nums">{(listing.views || 0).toLocaleString('ru-RU')}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MessageIcon />
                                    <span className="font-inter text-[13px] tabular-nums">{listing.responses || 0}</span>
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-1.5">
                                  {activePromotion && listing.status !== 'archived' && (
                                    <div className="flex flex-col items-end gap-0.5 px-2.5 py-1.5 rounded-md bg-emerald-50 text-emerald-700 font-inter text-[12px] font-medium leading-tight">
                                      <div className="inline-flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                        {formatPromotionEnds(activePromotion.expires_at)}
                                      </div>
                                      {(promotionBudget || promotionDuration) && (
                                        <div className="text-emerald-600 font-normal">
                                          {[promotionBudget, promotionDuration].filter(Boolean).join(' · ')}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                  <div className="flex items-center gap-1.5">
                                  {listing.status === 'archived' ? (
                                    <button
                                      onClick={() => setPublishConfirm({ id: listing.id, originalStatus: listing.status })}
                                      className="h-9 px-4 rounded-[10px] bg-primary text-[13px] font-medium font-inter text-white hover:bg-primary/90 transition-colors whitespace-nowrap"
                                    >
                                      Опубликовать
                                    </button>
                                  ) : activePromotion ? (
                                    <button
                                      onClick={() => router.push(`/profile/listing/edit?id=${listing.id}`)}
                                      className="h-9 px-4 rounded-[10px] bg-[#F3F3F3] text-[13px] font-medium font-inter text-text-main hover:bg-[#EBEBEB] transition-colors whitespace-nowrap"
                                    >
                                      Редактировать
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => router.push(`/profile/listing/promote?id=${listing.id}`)}
                                      className="h-9 px-4 rounded-[10px] bg-[#F3F3F3] text-[13px] font-medium font-inter text-text-main hover:bg-[#EBEBEB] transition-colors whitespace-nowrap"
                                    >
                                      Поднять просмотры
                                    </button>
                                  )}
                                  <ListingProfileMenu
                                    listingId={listing.id}
                                    status={listing.status}
                                    hasActivePromotion={Boolean(activePromotion)}
                                    onStatusChange={updateListingStatus}
                                  />
                                  </div>
                                </div>
                              </div>
                            )}

                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                )
              })()}
              </>
              )}
            </div>

          </div>
        </div>
      </main>

      {/* ════════ Publish confirm modal ════════ */}
      {publishConfirm && (
        <ConfirmModal
          title="Опубликовать объявление?"
          description="Объявление снова станет видно всем пользователям."
          confirmLabel="Опубликовать"
          confirmVariant="green"
          busy={publishBusy}
          onConfirm={async () => {
            const { id, originalStatus } = publishConfirm
            setPublishConfirm(null)
            setPublishBusy(true)
            updateListingStatus(id, 'active') // optimistic
            try {
              const res = await fetch(`/api/listings/${id}/archive`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'publish' }),
              })
              const data = await res.json()
              if (res.ok) {
                updateListingStatus(id, data.listing?.status ?? 'active')
              } else {
                updateListingStatus(id, originalStatus) // revert
              }
            } catch {
              updateListingStatus(id, originalStatus) // revert
            } finally {
              setPublishBusy(false)
            }
          }}
          onCancel={() => setPublishConfirm(null)}
        />
      )}

      {/* ════════ Edited toast ════════ */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3.5 bg-[#1A1A1A] text-white rounded-[14px] shadow-xl font-inter text-[14px] font-medium transition-all duration-300 ${
          editedToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        {editedToastMessage}
        <button
          onClick={() => setEditedToast(false)}
          className="ml-1 text-white/50 hover:text-white transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 20 20" fill="none">
            <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* ════════ Moderation Details Modal ════════ */}
      {moderationModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30"
          onClick={() => setModerationModal(null)}
        >
          <div
            className="bg-white rounded-[20px] shadow-xl max-w-sm w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#F0F0F0]">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-inter text-[18px] font-bold text-text-main">Причина отклонения</h2>
                <span className="font-inter text-[13px] text-text-muted truncate max-w-[220px]">{moderationModal.title}</span>
              </div>
              <button
                onClick={() => setModerationModal(null)}
                className="flex-shrink-0 text-text-muted hover:text-text-main transition-colors"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="px-6 py-5 flex flex-col gap-3">
              {Object.keys(moderationModal.details).length > 0 ? (
                Object.entries(moderationModal.details).map(([field, msg]) =>
                  msg ? (
                    <div key={field} className="flex flex-col gap-1">
                      <span className="font-inter text-[11px] font-semibold text-red-500 uppercase tracking-wide">
                        {moderationFieldLabels[field] ?? field}
                      </span>
                      <span className="font-inter text-[14px] text-text-main leading-snug">{msg}</span>
                    </div>
                  ) : null
                )
              ) : (
                <p className="font-inter text-[14px] text-text-muted">Подробности отклонения не указаны.</p>
              )}
              <p className="font-inter text-[12px] text-text-muted mt-1 pt-3 border-t border-[#F0F0F0]">
                Исправьте замечания и опубликуйте объявление повторно через меню редактирования.
              </p>
            </div>
          </div>
        </div>
      )}



      {/* ════════ Reviews Modal ════════ */}
      {reviewsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30">
          <div className="bg-white rounded-[20px] shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#F0F0F0] flex-shrink-0">
              <h2 className="font-inter text-[22px] font-bold text-text-main">Отзывы</h2>
              <button
                onClick={() => setReviewsModalOpen(false)}
                className="flex-shrink-0 text-text-muted hover:text-text-main transition-colors"
              >
                <CloseIcon />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-5">
                <Reviews designerId={user.id} hideTitle />
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
