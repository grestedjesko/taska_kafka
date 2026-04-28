'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Header from '@/components/Header'

// CPV constants mirroring promotion_logic.py
const CPV_MIN = 5
const CPV_MAX = 20
const BUDGET_MIN = 150
const BUDGET_MAX = 3000
const DAY_OPTIONS = [1, 3, 5, 7, 14]

// Static metadata for the 3 preset cards
const PRESET_META = {
  boost: {
    title: 'Оценить эффект\nпродвижения',
    subtitle: 'Буст на 1 день',
    description: 'Объявление занимает выделенный слот 2 дня — конкурентно вытесняется другими бустами.',
    popular: false,
  },
  tier_standard: {
    title: 'Выбирают чаще\nвсего',
    subtitle: 'Продвижение на 7 дней',
    description: 'Постоянное присутствие в первом промо-слоте с антимонопольной ротацией.',
    popular: false,
  },
  tier_premium: {
    title: 'Сильнее, чем\nу конкурентов',
    subtitle: 'Максимум на 14 дней',
    description: 'Наивысший вес в ротации — ваше объявление получает до 3× больше показов.',
    popular: true,
  },
}

const FALLBACK_PRESETS = [
  { plan: 'boost',  label: 'Буст',        price: 150,  daily_budget_rub: 150, duration_days: 1,  forecast: { min: 8,   max: 30  }, popular: false },
  { plan: 'tier',   label: 'Продвижение',  price: 1490, daily_budget_rub: 213, duration_days: 7,  forecast: { min: 74,  max: 298 }, popular: false },
  { plan: 'tier',   label: 'Максимум',     price: 3990, daily_budget_rub: 285, duration_days: 14, forecast: { min: 199, max: 798 }, popular: true  },
]

// ── Icons ────────────────────────────────────────────────────────────────────

function BackIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

// ── Illustrations ─────────────────────────────────────────────────────────────

function BalloonIllustration() {
  return (
    <svg width="72" height="88" viewBox="0 0 80 96" fill="none">
      <path d="M40 6C21 6 8 22 8 42c0 18 12 34 32 40V6z" fill="#8AB8F0" />
      <path d="M40 6C59 6 72 22 72 42c0 18-12 34-32 40V6z" fill="#A8CCFA" />
      <path d="M40 6c-5 12-5 56 0 76c5-20 5-64 0-76z" fill="#BDD9FF" opacity="0.7" />
      <ellipse cx="40" cy="6" rx="13" ry="4" fill="#7AAAE0" />
      <ellipse cx="28" cy="28" rx="9" ry="13" fill="white" opacity="0.18" transform="rotate(-12 28 28)" />
      <ellipse cx="40" cy="82" rx="8" ry="4" fill="#7AAAE0" opacity="0.6" />
      <line x1="34" y1="83" x2="31" y2="94" stroke="#7AAAE0" strokeWidth="1.4" />
      <line x1="46" y1="83" x2="49" y2="94" stroke="#7AAAE0" strokeWidth="1.4" />
      <line x1="40" y1="84" x2="40" y2="93" stroke="#7AAAE0" strokeWidth="1.4" />
      <rect x="27" y="87" width="26" height="14" rx="4" fill="#9AB8D8" />
    </svg>
  )
}

function PlaneIllustration() {
  return (
    <svg width="80" height="68" viewBox="0 0 90 76" fill="none">
      <path d="M12 38C12 38 28 30 55 32C68 33 78 36 82 40C78 44 68 47 55 48C28 50 12 42 12 42C10 41 10 39 12 38Z" fill="#7DD4A0" />
      <path d="M12 40C12 40 28 43 55 44C68 44.5 78 43 82 41C82 42 78 44 55 46C28 48 12 42 12 42Z" fill="#5BBE88" opacity="0.5" />
      <path d="M78 38C82 39 86 40 82 42C80 42.5 79 42 78 42C76 41 75 39.5 78 38Z" fill="#9BDFB5" />
      <path d="M38 32L22 10L48 30L38 32Z" fill="#5BBE88" />
      <path d="M38 48L22 70L48 50L38 48Z" fill="#5BBE88" />
      <path d="M16 36L8 22L22 34L16 36Z" fill="#4AAE78" />
      <path d="M16 44L8 58L22 46L16 44Z" fill="#4AAE78" />
      <ellipse cx="62" cy="39" rx="4" ry="3.5" fill="white" opacity="0.55" />
      <ellipse cx="72" cy="39.5" rx="3.5" ry="3" fill="white" opacity="0.55" />
    </svg>
  )
}

function RocketIllustration() {
  return (
    <svg width="64" height="96" viewBox="0 0 72 108" fill="none">
      <path d="M36 14C24 22 18 38 18 56L54 56C54 38 48 22 36 14Z" fill="#FFB59E" />
      <path d="M36 4C30 10 26 16 24 22C28 20 32 18 36 18C40 18 44 20 48 22C46 16 42 10 36 4Z" fill="#F0977E" />
      <circle cx="36" cy="38" r="6" fill="white" opacity="0.4" />
      <path d="M18 56L6 76L18 70L18 56Z" fill="#FFCABB" />
      <path d="M54 56L66 76L54 70L54 56Z" fill="#FFCABB" />
      <rect x="18" y="54" width="36" height="5" rx="2" fill="#F0977E" />
      <path d="M22 59C24 72 28 82 36 90C44 82 48 72 50 59H22Z" fill="#FFD580" />
      <path d="M25 59C27 70 31 78 36 85C41 78 45 70 47 59H25Z" fill="#FF8C42" />
    </svg>
  )
}

const PRESET_ICONS = {
  boost: BalloonIllustration,
  tier_standard: PlaneIllustration,
  tier_premium: RocketIllustration,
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

function formatPromotionDuration(promotion) {
  const hours = Number(promotion?.duration_hours || 0)
  if (!hours) return null

  const days = Math.max(1, Math.round(hours / 24))
  const unit = days === 1 ? 'день' : days < 5 ? 'дня' : 'дней'
  return `${days} ${unit}`
}

// ── Main component ────────────────────────────────────────────────────────────

function PromoteContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const listingId = searchParams.get('id')
  const categoryParam = searchParams.get('category') || ''

  const [presets, setPresets] = useState([])
  const [selectedPreset, setSelectedPreset] = useState(null) // preset object
  const [tab, setTab] = useState('packages')

  // Custom tab state
  const [days, setDays] = useState(7)
  const [showCustomDays, setShowCustomDays] = useState(false)
  const [customDays, setCustomDays] = useState('')
  const [budgetPerDay, setBudgetPerDay] = useState(213)

  const [loading, setLoading] = useState(false)
  const [accessLoading, setAccessLoading] = useState(true)
  const [error, setError] = useState(null)
  const [accessError, setAccessError] = useState(null)
  const [listing, setListing] = useState(null)
  const [activePromotion, setActivePromotion] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let cancelled = false

    if (!listingId) {
      setAccessError('Объявление не найдено')
      setAccessLoading(false)
      return () => { cancelled = true }
    }

    setAccessLoading(true)
    setAccessError(null)

    fetch(`/api/listings/${listingId}?ownerOnly=1`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.error || 'Нет доступа к объявлению')
        return data.listing
      })
      .then((loadedListing) => {
        if (cancelled) return
        if (!loadedListing) {
          setAccessError('Объявление не найдено')
          return
        }
        setListing(loadedListing)
      })
      .catch((err) => {
        if (!cancelled) setAccessError(err.message || 'Нет доступа к объявлению')
      })
      .finally(() => {
        if (!cancelled) setAccessLoading(false)
      })

    return () => { cancelled = true }
  }, [listingId])

  useEffect(() => {
    fetch('/api/promotions/plans')
      .then((r) => r.json())
      .then((data) => {
        const loaded = (Array.isArray(data.plans) && data.plans.length ? data.plans : FALLBACK_PRESETS).slice(0, 3)
        setPresets(loaded)
        // Auto-select the popular preset, or first
        const popular = loaded.find((p) => p.popular) || loaded[1] || loaded[0]
        if (popular) setSelectedPreset(popular)
      })
      .catch(() => {
        setPresets(FALLBACK_PRESETS)
        setSelectedPreset(FALLBACK_PRESETS[2])
      })
  }, [])

  useEffect(() => {
    if (!listingId || !listing) {
      setActivePromotion(null)
      return
    }

    let cancelled = false
    fetch(`/api/promotions?listingId=${encodeURIComponent(listingId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setActivePromotion(getActivePromotion(data.promotions))
      })
      .catch(() => {
        if (!cancelled) setActivePromotion(null)
      })

    return () => { cancelled = true }
  }, [listingId, listing])

  const activeDays = showCustomDays ? (parseInt(customDays) || 1) : days
  const customTotal = budgetPerDay * activeDays
  const customForecast = {
    min: Math.floor(customTotal / CPV_MAX),
    max: Math.floor(customTotal / CPV_MIN),
  }

  const fmt = (n) => n.toLocaleString('ru-RU') + ' ₽'
  const visiblePresets = presets.slice(0, 3)
  const activePromotionBudget = activePromotion?.daily_budget_rub
    ? `${activePromotion.daily_budget_rub.toLocaleString('ru-RU')} ₽/день`
    : null
  const activePromotionDuration = formatPromotionDuration(activePromotion)

  const handleBuy = async () => {
    if (!listingId || accessError || !listing || activePromotion) return
    setLoading(true)
    setError(null)

    let body
    if (tab === 'packages') {
      if (!selectedPreset) return
      if (selectedPreset.plan === 'boost') {
        body = { listingId, plan: 'boost' }
      } else {
        body = {
          listingId,
          plan: 'tier',
          dailyBudget: selectedPreset.daily_budget_rub,
          durationDays: selectedPreset.duration_days,
        }
      }
    } else {
      body = {
        listingId,
        plan: 'tier',
        dailyBudget: budgetPerDay,
        durationDays: activeDays,
      }
    }

    // Attach category if known
    const category = listing?.category || categoryParam
    if (category) body.category = category

    try {
      const res = await fetch('/api/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Ошибка при оплате')
      setSuccess(true)
      setTimeout(() => router.push('/profile'), 1800)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (accessLoading || accessError) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />

        <main className="flex-1 w-full">
          <div className="max-w-[1728px] mx-auto px-4 sm:px-8 lg:px-24 pb-16">
            <div className="mt-10 mb-8 flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="w-10 h-10 rounded-full bg-[#F3F3F3] hover:bg-[#EBEBEB] transition-colors flex items-center justify-center text-text-main flex-shrink-0"
              >
                <BackIcon />
              </button>
              <h1 className="font-inter font-bold text-[34px] sm:text-[40px] text-text-main tracking-tight">
                Продвижение с прогнозом
              </h1>
            </div>

            <div className={`rounded-[18px] px-6 py-5 ${accessError ? 'bg-red-50' : 'bg-[#F7F7F7]'}`}>
              <p className={`font-inter font-semibold text-[16px] mb-1 ${accessError ? 'text-red-600' : 'text-text-main'}`}>
                {accessError ? 'Продвижение недоступно' : 'Проверяем доступ к объявлению...'}
              </p>
              {accessError && (
                <p className="font-inter text-[14px] text-red-600">
                  {accessError}
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1728px] mx-auto px-4 sm:px-8 lg:px-24 pb-16">

          {/* Title */}
          <div className="mt-10 mb-8 flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 rounded-full bg-[#F3F3F3] hover:bg-[#EBEBEB] transition-colors flex items-center justify-center text-text-main flex-shrink-0"
            >
              <BackIcon />
            </button>
            <h1 className="font-inter font-bold text-[34px] sm:text-[40px] text-text-main tracking-tight">
              Продвижение с прогнозом
            </h1>
          </div>

          <div className="w-full">

            {/* Tabs */}
            <div className="mb-7">
              <div className="inline-flex bg-[#F3F3F3] rounded-[14px] p-1 gap-0.5">
                {[
                  { id: 'packages', label: 'Рекомендации' },
                  { id: 'settings', label: 'Настройка' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-5 py-2 rounded-[10px] font-inter text-[14px] font-medium transition-all ${
                      tab === t.id
                        ? 'bg-white text-text-main shadow-sm'
                        : 'text-text-muted hover:text-text-main'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Packages tab ── */}
            {tab === 'packages' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 xl:gap-8">
                {visiblePresets.map((preset, idx) => {
                  const metaKey = preset.plan === 'boost'
                    ? 'boost'
                    : idx === 1 ? 'tier_standard' : 'tier_premium'
                  const meta = PRESET_META[metaKey] || {}
                  const Icon = PRESET_ICONS[metaKey]
                  const isSelected = selectedPreset?.label === preset.label && selectedPreset?.plan === preset.plan

                  return (
                    <button
                      key={`${preset.plan}-${idx}`}
                      onClick={() => setSelectedPreset(preset)}
                      className={`flex flex-col justify-between p-6 rounded-[24px] border-2 transition-all text-left relative overflow-hidden min-h-[230px] ${
                        isSelected
                          ? 'border-[#1A1A1A] bg-[#F7F7F7]'
                          : 'border-[#EBEBEB] bg-[#F7F7F7] hover:border-[#C8C8C8]'
                      }`}
                    >
                      {preset.popular && (
                        <span className="absolute top-4 right-4 bg-[#1A1A1A] text-white text-[10px] font-inter font-semibold px-2.5 py-1 rounded-full tracking-wide">
                          Топ выбор
                        </span>
                      )}

                      <div>
                        <p className="font-inter font-bold text-[24px] text-text-main leading-tight whitespace-pre-line">
                          {meta.title || preset.label}
                        </p>
                        <p className="font-inter text-[14px] text-text-muted mt-2">
                          {meta.subtitle}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-4 mt-8">
                        <div>
                          <p className="font-inter font-bold text-[17px] text-text-main">
                            {fmt(preset.daily_budget_rub || preset.price)}
                            <span className="font-normal text-[14px] text-text-muted"> за 1 день</span>
                          </p>
                          <p className="font-inter text-[14px] text-text-muted mt-1">
                            Срок: {preset.duration_days || Math.round((preset.duration_h || 24) / 24)} дн.
                          </p>
                          {preset.forecast && (
                            <p className="font-inter text-[14px] text-text-muted mt-0.5 flex items-center gap-1">
                              <EyeIcon />
                              {preset.forecast.min}–{preset.forecast.max} просмотров
                            </p>
                          )}
                        </div>
                        {Icon && (
                          <div className="flex-shrink-0 -mb-1 -mr-1 opacity-90">
                            <Icon />
                          </div>
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}

            {/* ── Settings tab ── */}
            {tab === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-[560px_560px] gap-8 lg:gap-40">

                {/* Controls */}
                <div className="flex-1 min-w-0">
                  <p className="font-inter font-semibold text-[14px] text-text-main mb-3">
                    Количество дней
                  </p>
                  <div className="flex flex-wrap gap-2 mb-6">
                    {DAY_OPTIONS.map((d) => (
                      <button
                        key={d}
                        onClick={() => { setDays(d); setShowCustomDays(false) }}
                        className={`w-11 h-11 rounded-full font-inter font-medium text-[14px] transition-all border-2 ${
                          !showCustomDays && days === d
                            ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                            : 'bg-white text-text-main border-[#E5E5E5] hover:border-[#BABABA]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                    <button
                      onClick={() => setShowCustomDays(true)}
                      className={`px-4 h-11 rounded-full font-inter font-medium text-[14px] transition-all border-2 ${
                        showCustomDays
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-white text-text-main border-[#E5E5E5] hover:border-[#BABABA]'
                      }`}
                    >
                      Другое
                    </button>
                    {showCustomDays && (
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={customDays}
                        onChange={(e) => setCustomDays(e.target.value)}
                        placeholder="дней"
                        autoFocus
                        className="w-24 h-11 border-2 border-[#1A1A1A] rounded-full text-center font-inter text-[14px] text-text-main outline-none"
                      />
                    )}
                  </div>

                  <p className="font-inter font-semibold text-[14px] text-text-main mb-2">
                    Бюджет в день
                  </p>
                  <div className="border border-[#E5E5E5] rounded-[12px] px-4 py-3 mb-4">
                    <p className="font-inter font-semibold text-[17px] text-text-main">
                      {fmt(budgetPerDay)}
                    </p>
                  </div>
                  <input
                    type="range"
                    min={BUDGET_MIN}
                    max={BUDGET_MAX}
                    step={50}
                    value={budgetPerDay}
                    onChange={(e) => setBudgetPerDay(Number(e.target.value))}
                    className="w-full h-[6px] appearance-none rounded-full cursor-pointer outline-none"
                    style={{
                      background: `linear-gradient(to right, #1A1A1A ${
                        ((budgetPerDay - BUDGET_MIN) / (BUDGET_MAX - BUDGET_MIN)) * 100
                      }%, #E5E5E5 0%)`,
                    }}
                  />
                  <div className="flex justify-between mt-2">
                    <span className="font-inter text-[12px] text-text-muted">{fmt(BUDGET_MIN)}</span>
                    <span className="font-inter text-[12px] text-text-muted">{fmt(BUDGET_MAX)}</span>
                  </div>
                </div>

                {/* Summary card */}
                <div>
                  <div className="bg-[#F3F3F3] rounded-[24px] p-8 flex flex-col gap-6">
                    <div>
                      <p className="font-inter text-[12px] text-text-muted mb-1.5">
                        Прогноз просмотров
                      </p>
                      <p className="font-inter font-bold text-[22px] text-text-main leading-none">
                        {customForecast.min}–{customForecast.max}
                      </p>
                    </div>
                    <div>
                      <p className="font-inter text-[12px] text-text-muted mb-1.5">
                        Общий бюджет
                      </p>
                      <p className="font-inter font-bold text-[22px] text-text-main leading-none">
                        {fmt(customTotal)}
                      </p>
                    </div>
                    <div>
                      <p className="font-inter text-[12px] text-text-muted mb-1.5">
                        Срок
                      </p>
                      <p className="font-inter font-bold text-[18px] text-text-main leading-none">
                        {activeDays} {activeDays === 1 ? 'день' : activeDays < 5 ? 'дня' : 'дней'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="mt-5 px-4 py-3 bg-red-50 rounded-[12px]">
                <p className="font-inter text-[13px] text-red-600">{error}</p>
              </div>
            )}

            {activePromotion && (
              <div className="mt-5 px-4 py-3 rounded-[14px] bg-emerald-50 text-emerald-700">
                <div className="flex items-center gap-2 font-inter font-semibold text-[14px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {formatPromotionEnds(activePromotion.expires_at)}
                </div>
                <p className="font-inter text-[13px] text-emerald-600 mt-1">
                  {[activePromotionBudget, activePromotionDuration].filter(Boolean).join(' · ')}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 mt-6">
              {success ? (
                <div className="flex-1 flex items-center justify-center gap-2 h-12 rounded-[14px] bg-emerald-50 text-emerald-600">
                  <CheckIcon />
                  <span className="font-inter font-semibold text-[15px]">Продвижение активировано!</span>
                </div>
              ) : activePromotion ? (
                <button
                  onClick={() => router.push(`/profile/listing/edit?id=${listingId}`)}
                  className="h-12 px-8 rounded-[14px] bg-[#1A1A1A] text-white font-inter font-semibold text-[15px] hover:bg-[#2D2D2D] transition-colors"
                >
                  Редактировать
                </button>
              ) : (
                <>
                  <button
                    onClick={handleBuy}
                    disabled={loading || !listingId || (tab === 'packages' && !selectedPreset)}
                    className="h-12 px-8 rounded-[14px] bg-[#1A1A1A] text-white font-inter font-semibold text-[15px] hover:bg-[#2D2D2D] transition-colors disabled:opacity-40"
                  >
                    {loading ? 'Обрабатывается...' : 'Продолжить'}
                  </button>
                  <button
                    onClick={() => router.back()}
                    className="h-12 px-6 rounded-[14px] bg-[#F3F3F3] text-text-main font-inter font-medium text-[15px] hover:bg-[#EBEBEB] transition-colors"
                  >
                    Пропустить
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      </main>

      <style jsx>{`
        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #1a1a1a;
          cursor: pointer;
          box-shadow: 0 1px 5px rgba(0, 0, 0, 0.25);
        }
        input[type='range']::-moz-range-thumb {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: #1a1a1a;
          cursor: pointer;
          border: none;
          box-shadow: 0 1px 5px rgba(0, 0, 0, 0.25);
        }
      `}</style>
    </div>
  )
}

export default function PromotePage() {
  return (
    <Suspense>
      <PromoteContent />
    </Suspense>
  )
}
