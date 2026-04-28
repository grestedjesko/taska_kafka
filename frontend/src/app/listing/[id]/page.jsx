import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import BackButton from '@/components/BackButton'
import ImageGallery from '@/components/ImageGallery'
import PriceList from '@/components/PriceList'
import Description from '@/components/Description'
import Reviews from '@/components/Reviews'
import ActionSidebar from '@/components/ActionSidebar'
import ListingOwnerMenu from '@/components/ListingOwnerMenu'
import { gatewayFetch, gatewayFetchAuth } from '@/lib/gateway'
import { getSession } from '@/lib/session'
import { formatDisplayPrice } from '@/lib/formatPrice'

const moderationFieldLabels = {
  title: 'Название',
  description: 'Описание',
  image: 'Изображение',
  price: 'Цена',
  contact: 'Контакт',
  reason: 'Причина',
}

function normalizeListing(l) {
  const user = l.user
    ? {
        ...l.user,
        avatarUrl: l.user.avatar_url ?? l.user.avatarUrl ?? l.author_avatar_url ?? l.authorAvatarUrl ?? null,
      }
    : (l.author_name || l.authorName || l.author_avatar_url || l.authorAvatarUrl)
      ? {
          name: l.author_name ?? l.authorName ?? null,
          avatarUrl: l.author_avatar_url ?? l.authorAvatarUrl ?? null,
        }
      : null

  return {
    ...l,
    userId:            l.user_id           ?? l.userId,
    basePrice:         l.base_price        ?? l.basePrice,
    priceItems:        l.price_items       ?? l.priceItems ?? [],
    workType:          l.work_type         ?? l.workType,
    moderationDetails: l.moderation_details ?? l.moderationDetails ?? null,
    user,
  }
}

async function fetchListing(id, token) {
  try {
    const res = token
      ? await gatewayFetchAuth(`/listings/${id}`, token)
      : await gatewayFetch(`/listings/${id}`)
    return { ok: res.ok, status: res.status, data: res.ok ? await res.json() : null }
  } catch {
    return { ok: false, status: 0, data: null }
  }
}

export async function generateMetadata({ params }) {
  const { id } = await params
  const session = await getSession()
  const { ok, data } = await fetchListing(id, session.user?.token)
  if (!ok || !data) return { title: 'Объявление не найдено | Таска' }

  const listing = normalizeListing(data)
  const description = listing.description?.slice(0, 160) || ''
  return {
    title: `${listing.title} | Таска`,
    description,
    openGraph: {
      title: listing.title,
      description,
      images: Array.isArray(listing.images) && listing.images[0]?.url
        ? [listing.images[0].url]
        : [],
    },
  }
}

export default async function ListingPage({ params }) {
  const { id } = await params
  const session = await getSession()

  const { ok, status, data } = await fetchListing(id, session.user?.token)

  if (!ok) {
    if (status === 403) notFound()
    notFound()
  }

  const listing = normalizeListing(data)
  const isRejected = listing.status === 'rejected'

  const priceItems = Array.isArray(listing.priceItems) ? listing.priceItems : []
  const images = Array.isArray(listing.images) ? listing.images : []
  const displayPrice = formatDisplayPrice(listing.basePrice)

  const sellerName = listing.user?.name || 'Дизайнер'
  const sellerAvatarUrl = listing.user?.avatarUrl || null

  return (
    <div className="min-h-screen bg-page-bg flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
          <div className="mt-6 mb-2 flex items-center justify-between">
            <BackButton />
            <ListingOwnerMenu
              listingId={listing.id}
              ownerId={listing.userId}
              status={listing.status}
            />
          </div>

          {/* Rejected banner — visible only to owner/admin who can access this page */}
          {isRejected && (
            <div className="mb-4 rounded-[16px] bg-red-50 border border-red-100 px-5 py-4 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <span className="font-inter text-[14px] font-semibold text-red-600">Объявление отклонено</span>
              </div>
              {listing.moderationDetails && Object.keys(listing.moderationDetails).length > 0 && (
                <div className="flex flex-col gap-1.5 ml-6">
                  {Object.entries(listing.moderationDetails).map(([field, msg]) =>
                    msg ? (
                      <div key={field} className="flex items-start gap-2">
                        <span className="inline-flex items-center h-[18px] px-1.5 rounded bg-red-100 text-red-500 text-[11px] font-semibold font-inter flex-shrink-0 mt-px">
                          {moderationFieldLabels[field] ?? field}
                        </span>
                        <span className="font-inter text-[13px] text-red-500 leading-snug">{msg}</span>
                      </div>
                    ) : null
                  )}
                </div>
              )}
              <p className="font-inter text-[13px] text-red-400 ml-6">
                Исправьте замечания и опубликуйте объявление повторно.
              </p>
            </div>
          )}

          <div className="flex gap-12 pb-16">

            {/* Left column */}
            <div className="flex-1 min-w-0 flex flex-col self-start">
              <h1 className="hidden lg:block font-inter text-[30px] font-bold text-text-main tracking-tight leading-snug mt-6 mb-5">
                {listing.title}
              </h1>

              <div className="flex flex-col gap-4 mt-4 lg:mt-0">
                <ImageGallery images={images} />

                <div className="lg:hidden">
                  <span className="font-inter text-[26px] font-bold text-text-main tracking-tight block">
                    {displayPrice}
                  </span>
                  <span className="font-inter text-[18px] text-text-main tracking-tight block">
                    {listing.title}
                  </span>
                </div>

                <div className="lg:hidden">
                  <ActionSidebar
                    seller={sellerName}
                    sellerAvatar={sellerAvatarUrl}
                    sellerName={sellerName}
                    sellerId={listing.userId}
                    rating={0}
                    reviews={0}
                    contacts={listing.contacts}
                    listingId={listing.id}
                  />
                </div>

                <PriceList priceItems={priceItems} />
                <Description description={listing.description} />
                <Reviews designerId={listing.userId} />
              </div>
            </div>

            {/* Right column */}
            <aside className="hidden lg:block w-[340px] flex-shrink-0">
              <div className="sticky top-6 mt-6">
                <div className="mb-5">
                  <span className="font-inter text-[30px] font-bold text-text-main tracking-tight">
                    {displayPrice}
                  </span>
                </div>
                <ActionSidebar
                  seller={sellerName}
                  sellerAvatar={sellerAvatarUrl}
                  sellerName={sellerName}
                  sellerId={listing.userId}
                  rating={0}
                  reviews={0}
                  contacts={listing.contacts}
                  listingId={listing.id}
                />
              </div>
            </aside>

          </div>
        </div>
      </main>
    </div>
  )
}
