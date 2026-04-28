'use client'

import { useState, useEffect } from 'react'
import FilterPanel, { getActiveFilterCount } from '@/components/FilterPanel'
import ListingCard from '@/components/ListingCard'
import { formatDisplayPrice } from '@/lib/formatPrice'
import { tabs, applyFilters, categories } from '@/lib/data'

function FilterIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none">
      <path d="M2.25 4.5H15.75M5.25 9H12.75M8.25 13.5H9.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

// Normalize listings from microservice (snake_case) to UI shape expected by ListingCard
function normalizeListings(dbListings) {
  return dbListings.map((l) => {
    const basePrice  = l.base_price  ?? l.basePrice ?? null
    const priceItems = Array.isArray(l.price_items ?? l.priceItems) ? (l.price_items ?? l.priceItems) : []
    const displayPrice = formatDisplayPrice(basePrice)
    const firstPriceNum = basePrice ?? (parseInt(String(priceItems[0]?.value || '').replace(/\D/g, '')) || 0)
    const sellerName = l.user?.name ?? l.author_name ?? l.authorName ?? 'Дизайнер'
    const avatarUrl =
      l.user?.avatar_url ??
      l.user?.avatarUrl ??
      l.author_avatar_url ??
      l.authorAvatarUrl ??
      null

    const catObj = categories.find((c) => c.value === l.category)
    return {
      id: l.id,
      title: l.title,
      price: displayPrice,
      priceValue: firstPriceNum,
      seller: sellerName,
      avatarUrl,
      rating: l.rating ?? 0,
      reviews: l.reviews_count ?? l.reviews ?? 0,
      tags: Array.isArray(l.tags) ? l.tags : [],
      image: Array.isArray(l.images) && l.images[0]?.url ? l.images[0].url : null,
      category: l.category,
      categoryLabel: catObj?.label ?? null,
      userId: l.user_id ?? l.userId ?? null,
    }
  })
}

export default function ListingsGrid({ initialListings = [] }) {
  const [activeTabs, setActiveTabs] = useState([])
  const [filters, setFilters] = useState({
    type: 'Все',
    deadline: 'Неважно',
    priceMin: '',
    priceMax: '',
    price: 'Любая',
    includeWords: '',
    excludeWords: '',
    rating: 'Любой',
  })
  const [filterOpen, setFilterOpen] = useState(false)
  const [listings, setListings] = useState(() => normalizeListings(initialListings))

  useEffect(() => {
    fetch(`/api/feed?page=1&page_size=100`)
      .then((r) => r.json())
      .then((data) => {
        const all = [...(data.promoted || []), ...(data.regular || [])]
        setListings(normalizeListings(all))
      })
      .catch(() => {})
  }, [])

  const filtered = applyFilters(listings, activeTabs, filters)
  const activeCount = getActiveFilterCount(filters)
  const specialistCount = new Set(filtered.map((l) => l.userId).filter(Boolean)).size

  useEffect(() => {
    document.body.style.overflow = filterOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [filterOpen])

  return (
    <>
      {/* Title row */}
      <div className="flex items-center gap-3 mt-10 mb-4">
        <h1 className="font-inter text-[32px] sm:text-[38px] font-bold text-text-main tracking-tight leading-none m-0 p-0">
          Дизайнеры
        </h1>
        {specialistCount > 0 && (
          <span className="text-[15px] font-medium text-[#ABABAB] font-inter leading-none">
            {specialistCount}{' '}
            {specialistCount === 1
              ? 'специалист'
              : specialistCount >= 2 && specialistCount <= 4
              ? 'специалиста'
              : 'специалистов'}
          </span>
        )}
      </div>

      {/* Tabs row */}
      <div
        className="flex items-center gap-2 mb-6 overflow-x-auto scrollbar-hide lg:flex-wrap lg:overflow-visible"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        <button
          onClick={() => setFilterOpen(true)}
          className={`lg:hidden flex items-center gap-1.5 h-9 px-4 rounded-btn text-[14px] font-inter font-medium transition-colors flex-shrink-0 ${
            activeCount > 0 ? 'bg-text-main text-white' : 'bg-white text-text-muted hover:bg-[#EBEBEB]'
          }`}
        >
          <FilterIcon />
          Все фильтры
          {activeCount > 0 && (
            <span className="flex items-center justify-center w-4 h-4 rounded-full bg-white text-text-main text-[11px] font-bold">
              {activeCount}
            </span>
          )}
        </button>

        <div className="lg:hidden w-px h-5 bg-[#E0E0E0] flex-shrink-0" />

        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() =>
              setActiveTabs((prev) =>
                prev.includes(tab.value) ? prev.filter((t) => t !== tab.value) : [...prev, tab.value]
              )
            }
            className={`h-9 px-4 rounded-btn text-[14px] font-inter transition-colors whitespace-nowrap flex-shrink-0 ${
              activeTabs.includes(tab.value)
                ? 'bg-text-main text-white font-medium'
                : 'bg-white text-text-muted hover:bg-[#EBEBEB]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Desktop layout: cards + right filter panel */}
      <div className="flex items-start gap-6">
        <div className="flex-1 min-w-0 pb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((listing) => (
              <ListingCard key={listing.id} listing={listing} showCategoryTag={activeTabs.length === 0} />
            ))}
            {filtered.length === 0 && (
              <div className="col-span-full py-20 text-center text-[#ABABAB] font-inter text-[15px]">
                Ничего не найдено. Попробуйте изменить фильтры.
              </div>
            )}
          </div>
        </div>

        <div className="hidden lg:block w-[280px] flex-shrink-0 sticky top-6 pb-12">
          <FilterPanel filters={filters} setFilters={setFilters} />
        </div>
      </div>

      {/* Filter modal */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setFilterOpen(false)} />
          <div className="relative mt-auto bg-[#F7F7F7] rounded-t-3xl max-h-[90dvh] flex flex-col sm:max-w-lg sm:mx-auto sm:w-full sm:rounded-2xl sm:mb-8 sm:mt-auto">
            <div className="flex justify-center pt-3 pb-1 flex-shrink-0 sm:hidden">
              <div className="w-10 h-1 rounded-full bg-[#D0D0D0]" />
            </div>
            <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
              <span className="text-[17px] font-bold text-text-main font-inter">Все фильтры</span>
              <button
                onClick={() => setFilterOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white text-text-muted hover:bg-[#EBEBEB] transition-colors"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="overflow-y-auto flex-1 px-5 pb-5 flex flex-col gap-4">
              <FilterPanel
                filters={filters}
                setFilters={setFilters}
                serviceTabs={tabs}
                activeTabs={activeTabs}
                setActiveTabs={setActiveTabs}
              />
            </div>
            <div className="flex-shrink-0 px-5 py-4 border-t border-[#EBEBEB] bg-[#F7F7F7]">
              <button
                onClick={() => setFilterOpen(false)}
                className="h-11 w-full rounded-btn bg-primary text-white text-[14px] font-semibold font-inter hover:bg-primary/90 transition-colors"
              >
                {(() => {
                  const count = getActiveFilterCount(filters)
                  return count > 0 ? `Применить (${count})` : 'Применить'
                })()}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
