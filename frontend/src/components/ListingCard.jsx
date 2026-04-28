import Link from 'next/link'
import Avatar from './Avatar'

function HeartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C0C0C0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
    </svg>
  )
}

function StarIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" strokeWidth="2">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="#FBBF24"/>
    </svg>
  )
}

export default function ListingCard({ listing, showCategoryTag = false }) {
  return (
    <Link href={`/listing/${listing.id}`} className="group">
      <div className="bg-white rounded-[20px] overflow-hidden transition-shadow hover:shadow-lg">
        {/* Preview image */}
        <div className="w-full overflow-hidden bg-[#E8E8E8] aspect-[3.3/2] sm:aspect-[3/2]">
          {listing.image && (
            <img
              src={listing.image}
              alt={listing.title}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          )}
        </div>

        {/* Content */}
        <div className="px-5 pt-4 pb-5 flex flex-col gap-2.5">
          {/* Price + Title */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-inter text-[20px] font-bold text-text-main tracking-tight">
                {listing.price}
              </span> 
            </div>
            <span className="font-inter text-[15px] text-text-main leading-snug truncate">
              {listing.title}
            </span>
          </div>

          {/* Tags */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {showCategoryTag && listing.categoryLabel && (
              <span className="inline-flex items-center h-[26px] px-2.5 rounded-lg bg-[#EEEEFF] text-[12px] font-medium text-[#5B6AE8] font-inter">
                {listing.categoryLabel}
              </span>
            )}
            {listing.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center h-[26px] px-2.5 rounded-lg bg-[#F3F3F3] text-[12px] font-medium text-text-muted font-inter"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Seller row */}
          <div className="flex items-center justify-between mt-1">
            <div className="flex flex-col gap-0.5">
              <span className="font-inter text-[14px] text-text-main">{listing.seller}</span>
              {listing.reviews > 0 && (
                <div className="flex items-center gap-1">
                  <StarIcon />
                  <span className="font-inter text-[13px] font-medium text-text-main">{listing.rating}</span>
                  <span className="font-inter text-[13px] text-text-muted ml-0.5">{listing.reviews} отзывов</span>
                </div>
              )}
            </div>
            {/* Avatar */}
            <Avatar src={listing.avatarUrl} name={listing.seller} size={42} />
          </div>
        </div>
      </div>
    </Link>
  )
}
