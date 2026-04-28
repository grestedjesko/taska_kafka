'use client'

import { useState, useEffect, useRef } from 'react'

const PLAN_META = {
  boost: {
    title: 'Оценить эффект\nпродвижения',
    subtitle: 'Буст на 1 день',
  },
  tier_standard: {
    title: 'Выбирают чаще\nвсего',
    subtitle: 'Продвижение на 7 дней',
  },
  tier_premium: {
    title: 'Сильнее, чем\nу конкурентов',
    subtitle: 'Максимум на 14 дней',
  },
}

const DAY_OPTIONS = [1, 3, 5, 7, 14]

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
      <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function BalloonIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <ellipse cx="28" cy="23" rx="14" ry="17" fill="#C5DCFF" />
      <ellipse cx="28" cy="23" rx="14" ry="17" fill="url(#bg1)" opacity="0.6" />
      <path d="M22 38h12l-1 5a3 3 0 0 1-10 0l-1-5z" fill="#8BB4E8" />
      <path d="M24 38h8" stroke="#7AA8D8" strokeWidth="1.2" />
      <path d="M24 41h8" stroke="#7AA8D8" strokeWidth="1.2" />
      <path d="M28 6C21 6 14 13.5 14 23c0 5.5 2.8 10.3 7 13l7-3 7 3c4.2-2.7 7-7.5 7-13C42 13.5 35 6 28 6z" fill="#A8CAFF" />
      <path d="M28 6c-7 0-14 7.5-14 17" stroke="#89B6F5" strokeWidth="1" />
      <path d="M28 6v34" stroke="#89B6F5" strokeWidth="0.8" opacity="0.5" />
      <path d="M14 23h28" stroke="#89B6F5" strokeWidth="0.8" opacity="0.5" />
      <defs>
        <linearGradient id="bg1" x1="14" y1="6" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6EA8F8" />
          <stop offset="1" stopColor="#C5DCFF" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

function PlaneIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <path d="M8 30l8-6 6 4 18-16 4 4-18 14 2 8-6-2-2-6-8-2 2 4-6-2z" fill="#B5E5C8" />
      <path d="M10 32l6-4 6 4L40 16l2 2-18 14 2 8-4-1.5-2-6.5-8-2 2 3z" fill="#7DD4A0" />
      <path d="M40 16l4 4-18 14" stroke="#5BBE88" strokeWidth="0.8" />
      <circle cx="42" cy="14" r="3" fill="#9BE5BF" />
      <path d="M16 26l2 10 4-2" stroke="#5BBE88" strokeWidth="0.8" />
    </svg>
  )
}

function RocketIcon({ size = 56 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none">
      <path d="M28 8C22 14 18 22 18 30c0 4 1 7.5 2.5 10l7.5 3 7.5-3C37 37.5 38 34 38 30c0-8-4-16-10-22z" fill="#FFB5A0" />
      <path d="M28 8c6 6 10 14 10 22" stroke="#FF8F75" strokeWidth="0.8" />
      <path d="M28 8c-6 6-10 14-10 22" stroke="#FF8F75" strokeWidth="0.8" />
      <circle cx="28" cy="26" r="5" fill="white" fillOpacity="0.6" />
      <circle cx="28" cy="26" r="3" fill="#FF8F75" />
      <path d="M18 30c-2 0-5 2-5 6s3 6 5 6l2.5-4-2.5-8z" fill="#FFC9B8" />
      <path d="M38 30c2 0 5 2 5 6s-3 6-5 6l-2.5-4 2.5-8z" fill="#FFC9B8" />
      <path d="M23 40l5 5 5-5" stroke="#FF8F75" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M26 43l2 6 2-6" fill="#FF8F75" />
    </svg>
  )
}

const PLAN_ICONS = { boost: BalloonIcon, tier_standard: PlaneIcon, tier_premium: RocketIcon }

const FALLBACK_PLANS = [
  { plan: 'boost', label: 'Буст', price: 150, daily_budget_rub: 150, duration_days: 1, forecast: { min: 8, max: 30 }, popular: false },
  { plan: 'tier', label: 'Продвижение', price: 1490, daily_budget_rub: 213, duration_days: 7, forecast: { min: 74, max: 298 }, popular: false },
  { plan: 'tier', label: 'Максимум', price: 3990, daily_budget_rub: 285, duration_days: 14, forecast: { min: 199, max: 798 }, popular: true },
]

export default function PromotionModal({ listing, onClose, onSuccess }) {
  const [plans, setPlans] = useState([])
  const [selectedPreset, setSelectedPreset] = useState(null)
  const [tab, setTab] = useState('recommendations')
  const [days, setDays] = useState(7)
  const [customDays, setCustomDays] = useState('')
  const [showCustomDays, setShowCustomDays] = useState(false)
  const [budgetPerDay, setBudgetPerDay] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    fetch('/api/promotions/plans')
      .then((r) => r.json())
      .then((data) => {
        const loaded = data.plans?.length ? data.plans : FALLBACK_PLANS
        setPlans(loaded)
        const popular = loaded.find((p) => p.popular) || loaded[1] || loaded[0]
        setSelectedPreset(popular)
        setBudgetPerDay(pricePerDay(popular))
      })
      .catch(() => {
        setPlans(FALLBACK_PLANS)
        setSelectedPreset(FALLBACK_PLANS[2])
        setBudgetPerDay(FALLBACK_PLANS[2].daily_budget_rub)
      })
  }, [])

  const pricePerDay = (p) => p.daily_budget_rub || Math.floor(p.price / 100)
  const minBudget = plans[0] ? pricePerDay(plans[0]) : 100
  const maxBudget = plans[plans.length - 1] ? pricePerDay(plans[plans.length - 1]) : 2000

  const forecastForBudget = (b, d) => {
    const ratio = maxBudget === minBudget ? 1 : (b - minBudget) / (maxBudget - minBudget)
    const minV = Math.round(d * (1 + ratio * 3))
    const maxV = Math.round(d * (28 + ratio * 25))
    return { min: minV, max: maxV }
  }

  const activeDays = showCustomDays ? (parseInt(customDays) || 1) : days
  const forecast = forecastForBudget(budgetPerDay, activeDays)
  const totalBudget = budgetPerDay * activeDays

  const handleBuy = async () => {
    let body
    if (tab === 'recommendations') {
      if (!selectedPreset) return
      body = selectedPreset.plan === 'boost'
        ? { listingId: listing.id, category: listing.category, plan: 'boost' }
        : {
            listingId: listing.id,
            category: listing.category,
            plan: 'tier',
            dailyBudget: selectedPreset.daily_budget_rub,
            durationDays: selectedPreset.duration_days,
          }
    } else {
      body = {
        listingId: listing.id,
        category: listing.category,
        plan: 'tier',
        dailyBudget: budgetPerDay,
        durationDays: activeDays,
      }
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Ошибка при оплате')
      setSuccess(true)
      setTimeout(() => { onSuccess?.(); onClose() }, 1800)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const selectPlanOnRecommendations = (preset) => {
    setSelectedPreset(preset)
    setBudgetPerDay(pricePerDay(preset))
  }

  const formatPrice = (rubles) => rubles.toLocaleString('ru-RU') + ' ₽'
  const getMetaKey = (preset, index) => {
    if (preset.plan === 'boost') return 'boost'
    return index === 1 ? 'tier_standard' : 'tier_premium'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 backdrop-blur-[2px]">
      <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-[980px] overflow-hidden">

        {/* Header */}
        <div className="flex items-center gap-3 px-6 pt-6 pb-5">
          <button
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F3F3] text-text-main hover:bg-[#EBEBEB] transition-colors flex-shrink-0"
          >
            <BackIcon />
          </button>
          <h2 className="font-inter font-bold text-[22px] text-text-main leading-tight flex-1">
            Продвижение с прогнозом
          </h2>
          <button
            onClick={onClose}
            className="flex items-center justify-center w-8 h-8 text-text-muted hover:text-text-main transition-colors flex-shrink-0"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pb-5">
          <div className="inline-flex bg-[#F3F3F3] rounded-[14px] p-1 gap-1">
            {['recommendations', 'settings'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-[10px] font-inter text-[14px] font-medium transition-all ${
                  tab === t
                    ? 'bg-white text-text-main shadow-sm'
                    : 'text-text-muted hover:text-text-main'
                }`}
              >
                {t === 'recommendations' ? 'Рекомендации' : 'Настройка'}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">

          {/* ── Recommendations tab ── */}
          {tab === 'recommendations' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {plans.slice(0, 3).map((p, index) => {
                const metaKey = getMetaKey(p, index)
                const meta = PLAN_META[metaKey] || {}
                const isSelected = selectedPreset === p
                const Icon = PLAN_ICONS[metaKey] || RocketIcon
                return (
                  <button
                    key={`${p.plan}-${p.label || index}`}
                    onClick={() => selectPlanOnRecommendations(p)}
                    className={`flex flex-col items-start p-5 rounded-[18px] border-2 transition-all text-left relative overflow-hidden min-h-[190px] ${
                      isSelected
                        ? 'border-[#1A1A1A] bg-[#F8F8F8]'
                        : 'border-[#EBEBEB] bg-[#F8F8F8] hover:border-[#D0D0D0]'
                    }`}
                  >
                    {meta.popular && (
                      <span className="absolute top-3 right-3 bg-[#1A1A1A] text-white text-[10px] font-inter font-semibold px-2 py-0.5 rounded-full">
                        Топ
                      </span>
                    )}
                    <span className="font-inter font-bold text-[14px] text-text-main leading-snug whitespace-pre-line mb-2">
                      {meta.title || p.plan}
                    </span>
                    <span className="font-inter text-[12px] text-text-muted">
                      {meta.subtitle || `${p.duration_days || 1} дн.`}
                    </span>
                    <div className="flex items-end justify-between w-full gap-3 mt-auto pt-4">
                      <div>
                        <p className="font-inter font-bold text-[15px] text-text-main">
                          {formatPrice(pricePerDay(p))}
                          <span className="font-normal text-[12px] text-text-muted"> за 1 день</span>
                        </p>
                        <p className="font-inter text-[12px] text-text-muted mt-1">
                          Срок: {p.duration_days || Math.round((p.duration_h || 24) / 24)} дн.
                        </p>
                        {p.forecast && (
                          <p className="font-inter text-[12px] text-text-muted mt-0.5">
                            {p.forecast.min}–{p.forecast.max} просмотров
                          </p>
                        )}
                      </div>
                      <Icon size={52} />
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* ── Settings tab ── */}
          {tab === 'settings' && (
            <div className="flex gap-5">
              {/* Left: controls */}
              <div className="flex-1 min-w-0">
                <p className="font-inter font-semibold text-[14px] text-text-main mb-3">Количество дней</p>
                <div className="flex flex-wrap gap-2 mb-5">
                  {DAY_OPTIONS.map((d) => (
                    <button
                      key={d}
                      onClick={() => { setDays(d); setShowCustomDays(false) }}
                      className={`w-11 h-11 rounded-full font-inter font-medium text-[14px] transition-all border ${
                        !showCustomDays && days === d
                          ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                          : 'bg-white text-text-main border-[#E5E5E5] hover:border-[#C0C0C0]'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    onClick={() => setShowCustomDays(true)}
                    className={`px-4 h-11 rounded-full font-inter font-medium text-[14px] transition-all border ${
                      showCustomDays
                        ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]'
                        : 'bg-white text-text-main border-[#E5E5E5] hover:border-[#C0C0C0]'
                    }`}
                  >
                    Другое
                  </button>
                  {showCustomDays && (
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                      placeholder="дней"
                      className="w-20 h-11 border border-[#E5E5E5] rounded-full text-center font-inter text-[14px] text-text-main outline-none focus:border-[#1A1A1A] transition-colors"
                    />
                  )}
                </div>

                <p className="font-inter font-semibold text-[14px] text-text-main mb-2">Бюджет на день</p>
                <div className="border border-[#E5E5E5] rounded-[12px] px-4 py-3 mb-3">
                  <p className="font-inter font-semibold text-[16px] text-text-main">
                    {formatPrice(budgetPerDay)}
                  </p>
                </div>
                <input
                  type="range"
                  min={minBudget}
                  max={maxBudget}
                  step={Math.max(1, Math.floor((maxBudget - minBudget) / 100))}
                  value={budgetPerDay}
                  onChange={(e) => setBudgetPerDay(Number(e.target.value))}
                  className="w-full h-1.5 appearance-none rounded-full cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #1A1A1A ${((budgetPerDay - minBudget) / (maxBudget - minBudget)) * 100}%, #E5E5E5 0%)`,
                  }}
                />
              </div>

              {/* Right: forecast */}
              <div className="w-[180px] flex-shrink-0">
                <div className="bg-[#F3F3F3] rounded-[18px] p-4 h-full flex flex-col justify-center gap-4">
                  <div>
                    <p className="font-inter text-[12px] text-text-muted mb-1">Прогноз просмотров</p>
                    <p className="font-inter font-bold text-[20px] text-text-main">
                      {forecast.min}–{forecast.max}
                    </p>
                  </div>
                  <div>
                    <p className="font-inter text-[12px] text-text-muted mb-1">Общий бюджет</p>
                    <p className="font-inter font-bold text-[20px] text-text-main">
                      {formatPrice(totalBudget)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mt-4 px-4 py-3 bg-red-50 rounded-[12px]">
              <p className="font-inter text-[13px] text-red-600">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-5">
            {success ? (
              <div className="flex-1 flex items-center justify-center gap-2 h-12 rounded-[14px] bg-emerald-50 text-emerald-600">
                <CheckIcon />
                <span className="font-inter font-semibold text-[15px]">Продвижение активировано!</span>
              </div>
            ) : (
              <>
                <button
                  onClick={handleBuy}
                  disabled={loading || !plans.length}
                  className="flex-1 h-12 rounded-[14px] bg-[#1A1A1A] text-white font-inter font-semibold text-[15px] hover:bg-[#2D2D2D] transition-colors disabled:opacity-40"
                >
                  {loading ? 'Обрабатывается...' : 'Продолжить'}
                </button>
                <button
                  onClick={onClose}
                  className="h-12 px-6 rounded-[14px] bg-[#F3F3F3] text-text-main font-inter font-medium text-[15px] hover:bg-[#EBEBEB] transition-colors"
                >
                  Пропустить
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        input[type='range']::-webkit-slider-thumb {
          -webkit-appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #1A1A1A;
          cursor: pointer;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
        }
        input[type='range']::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #1A1A1A;
          cursor: pointer;
          border: none;
          box-shadow: 0 1px 4px rgba(0,0,0,0.2);
        }
      `}</style>
    </div>
  )
}
