import { notFound } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Reviews from '@/components/Reviews'
import Avatar from '@/components/Avatar'
import { gatewayFetch } from '@/lib/gateway'

function normalizeUser(u) {
  return {
    ...u,
    avatarUrl: u.avatar_url ?? u.avatarUrl ?? null,
    createdAt: u.created_at ?? u.createdAt,
  }
}

function normalizeListing(l) {
  return {
    ...l,
    priceItems: l.price_items ?? l.priceItems ?? [],
    images:     Array.isArray(l.images) ? l.images : [],
    tags:       Array.isArray(l.tags)   ? l.tags   : [],
  }
}

function normalizeReview(r) {
  return {
    ...r,
    createdAt: r.created_at ?? r.createdAt,
    author: r.author ? {
      ...r.author,
      avatarUrl: r.author.avatar_url ?? r.author.avatarUrl ?? null,
    } : null,
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params
  try {
    const res = await gatewayFetch(`/auth/users/${id}`)
    if (!res.ok) return { title: 'Дизайнер | Таска' }
    const user = normalizeUser(await res.json())
    if (user.role !== 'designer') return { title: 'Дизайнер | Таска' }
    return { title: `${user.name || 'Дизайнер'} | Таска` }
  } catch {
    return { title: 'Таска' }
  }
}

function StarIcon({ filled = true, size = 14 }) {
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

function CalendarIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}

function BackArrow() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
    </svg>
  )
}

function DesignerListingCard({ listing }) {
  const priceItems = listing.priceItems
  const images = listing.images
  const coverImage = images[0]?.url || null
  const minPrice = priceItems.reduce((min, p) => {
    const num = parseInt(String(p.value).replace(/\D/g, ''))
    return num && num < min ? num : min
  }, Infinity)
  const displayPrice = isFinite(minPrice) ? `от ${minPrice.toLocaleString('ru-RU')} ₽` : 'по договорённости'
  const tags = listing.tags

  return (
    <Link href={`/listing/${listing.id}`} className="group block">
      <div className="bg-white rounded-[20px] overflow-hidden transition-all duration-200 hover:shadow-md border border-transparent hover:border-[#EBEBEB]">
        <div className="w-full bg-[#F3F3F3] aspect-[3/2] overflow-hidden">
          {coverImage ? (
            <img
              src={coverImage}
              alt={listing.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-text-muted">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
            </div>
          )}
        </div>
        <div className="px-5 pt-4 pb-5 flex flex-col gap-2">
          <span className="font-inter text-[20px] font-bold text-text-main tracking-tight">
            {displayPrice}
          </span>
          <span className="font-inter text-[15px] text-text-main leading-snug line-clamp-2">
            {listing.title}
          </span>
          {tags.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              {tags.slice(0, 3).map((tag) => (
                <span key={tag} className="inline-flex items-center h-[24px] px-2.5 rounded-lg bg-[#F3F3F3] text-[11px] font-medium text-text-muted font-inter">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </Link>
  )
}

export default async function DesignerPage({ params }) {
  const { id } = await params

  let designer = null
  let listings = []
  let reviews = []

  try {
    const [userRes, listingsRes, reviewsRes] = await Promise.all([
      gatewayFetch(`/auth/users/${id}`),
      gatewayFetch(`/listings/?user_id=${id}&status=active`),
      gatewayFetch(`/reviews/?designer_id=${id}`),
    ])

    if (!userRes.ok) notFound()
    designer = normalizeUser(await userRes.json())
    if (designer.role !== 'designer') notFound()

    if (listingsRes.ok) {
      const raw = await listingsRes.json()
      listings = (Array.isArray(raw) ? raw : raw.listings || []).map(normalizeListing)
    }

    if (reviewsRes.ok) {
      const raw = await reviewsRes.json()
      reviews = (Array.isArray(raw) ? raw : raw.reviews || []).map(normalizeReview)
    }
  } catch {
    notFound()
  }

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null

  const displayName = designer.name || designer.email.split('@')[0]
  const joinedYear = new Date(designer.createdAt).getFullYear()
  const joinedMonth = new Date(designer.createdAt).toLocaleString('ru-RU', { month: 'long' })

  return (
    <div className="min-h-screen bg-page-bg flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1300px] mx-auto px-4 sm:px-8 pb-20">

          {/* Back */}
          <div className="mt-6 mb-6">
            <Link href="/" className="inline-flex items-center gap-2 text-text-muted hover:text-text-main transition-colors font-inter text-[15px] font-medium">
              <BackArrow />
              Назад
            </Link>
          </div>

          {/* ── Hero ── */}
          <div className="bg-white rounded-[24px] p-6 sm:p-8 mb-6">
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Avatar */}
              <div className="flex-shrink-0">
                <Avatar src={designer.avatarUrl} name={displayName} size={96} className="rounded-full" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h1 className="font-inter text-[26px] sm:text-[30px] font-bold text-text-main leading-tight">
                    {displayName}
                  </h1>
                  <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#EFF6FF] text-[12px] font-semibold text-primary font-inter">
                    Дизайнер
                  </span>
                </div>

                {avgRating && (
                  <div className="flex items-center gap-1.5 mb-3">
                    <StarIcon filled size={16} />
                    <span className="font-inter text-[17px] font-bold text-text-main">{avgRating}</span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-text-muted mb-4">
                  <CalendarIcon />
                  <span className="font-inter text-[14px]">На сайте с {joinedMonth} {joinedYear}</span>
                </div>

                {/* Stats row */}
                {avgRating && (
                  <div className="flex gap-6">
                    <div className="flex flex-col">
                      <span className="font-inter text-[22px] font-bold text-text-main">{avgRating}</span>
                      <span className="font-inter text-[13px] text-text-muted">рейтинг</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 items-start">

            {/* ── Listings ── */}
            <div className="flex-1 min-w-0">
              <h2 className="font-inter text-[20px] font-bold text-text-main mb-4">
                Объявления
              </h2>

              {listings.length === 0 ? (
                <div className="bg-white rounded-[20px] p-8 text-center">
                  <p className="font-inter text-[15px] text-text-muted">Пока нет активных объявлений</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {listings.map((listing) => (
                    <DesignerListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              )}
            </div>

            {/* ── Reviews sidebar ── */}
            <div className="w-full lg:w-[400px] flex-shrink-0">
              <Reviews designerId={id} initialReviews={reviews} />
            </div>

          </div>
        </div>
      </main>
    </div>
  )
}
