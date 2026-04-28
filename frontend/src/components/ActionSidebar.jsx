'use client'

import Image from 'next/image'
import Link from 'next/link'
import Avatar from './Avatar'

function StarIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="#FBBF24" stroke="#FBBF24" strokeWidth="1.5">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function VkIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M13.5 19h-3c-5.5 0-8.6-3.8-8.7-10H4.6c.1 4.6 2.1 6.5 3.7 6.9V9H11v4.3c1.5-.2 3.1-1.9 3.6-4.3H17c-.4 2.9-2.3 4.7-3.6 5.4C14.7 15 17 16.6 18 19h-2.7c-.9-2-2.5-3.5-4.3-3.7V19z"/>
    </svg>
  )
}

/** Normalise a user-entered contact value to a full URL */
function resolveContactUrl(value, platform) {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null

  // Already a full URL — return as-is
  if (/^https?:\/\//i.test(trimmed)) return trimmed

  // Strip leading @ if present
  const handle = trimmed.replace(/^@/, '')

  switch (platform) {
    case 'telegram':
      return `https://t.me/${handle}`
    case 'vk': {
      // User may enter "vk.com/handle" or just "handle"
      const vkHandle = handle.replace(/^vk\.com\//i, '')
      return `https://vk.com/${vkHandle}`
    }
    case 'max':
      return `https://max.ru/${handle}`
    default:
      return null
  }
}

export default function ActionSidebar({ seller, sellerAvatar, sellerName, sellerId, rating, reviews, contacts, listingId }) {
  const trackResponse = () => {
    if (!listingId) return
    fetch(`/api/listings/${listingId}/respond`, { method: 'POST' }).catch(() => {})
  }

  const buttons = [
    contacts?.telegram && {
      href: resolveContactUrl(contacts.telegram, 'telegram'),
      label: 'Связаться в Telegram',
      icon: (primary) => (
        <Image
          src="/telegram.svg"
          alt="Telegram"
          width={20}
          height={20}
          className={primary ? 'brightness-0 invert' : 'brightness-0 opacity-80'}
        />
      ),
    },
    contacts?.vk && {
      href: resolveContactUrl(contacts.vk, 'vk'),
      label: 'Связаться в ВК',
      icon: (primary) => (
        <span className={`w-[20px] h-[20px] flex items-center justify-center ${primary ? 'text-white' : 'text-text-main'}`}>
          <VkIcon />
        </span>
      ),
    },
    contacts?.max && {
      href: resolveContactUrl(contacts.max, 'max'),
      label: 'Связаться в Max',
      icon: () => (
        <span className="w-[22px] h-[22px] rounded-[5px] flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg, #5F5CF6, #9B59F5)' }}>
          <Image src="/max.svg" alt="Max" width={14} height={14} />
        </span>
      ),
    },
  ].filter(Boolean)

  return (
    <div className="flex flex-col gap-3">
      {/* Contact buttons */}
      {buttons.length > 0 && (
        <div className="flex flex-col gap-2.5">
          {buttons.map((btn, idx) => {
            const primary = idx === 0
            return (
              <a
                key={btn.label}
                href={btn.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={trackResponse}
                className={`w-full flex items-center justify-center gap-2 h-[52px] rounded-btn font-inter text-[15px] font-medium transition-colors ${
                  primary
                    ? 'bg-primary text-white hover:bg-primary/90 active:bg-primary/80'
                    : 'bg-white text-text-main hover:bg-[#EBEBEB] active:bg-[#E0E0E0]'
                }`}
              >
                {btn.icon(primary)}
                {btn.label}
              </a>
            )
          })}
        </div>
      )}

      {/* Seller card */}
      <div className="bg-white rounded-[20px] p-5 flex items-center gap-3.5">
        <div className="relative flex-shrink-0">
          <Avatar src={sellerAvatar} name={sellerName || seller} size={44} />
          <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-green-400 border-2 border-white" />
        </div>
        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
          {sellerId ? (
            <Link href={`/designer/${sellerId}`} className="font-inter text-[16px] font-semibold text-text-main hover:text-primary transition-colors">
              {seller || 'Дизайнер'}
            </Link>
          ) : (
            <span className="font-inter text-[16px] font-semibold text-text-main">{seller || 'Дизайнер'}</span>
          )}
          {reviews > 0 && (
            <div className="flex items-center gap-1.5">
              <StarIcon />
              <span className="font-inter text-[15px] font-semibold text-text-main">{rating || 4.9}</span>
              <span className="font-inter text-[15px] text-text-muted">· {reviews || 47} отзывов</span>
            </div>
          )}
        </div>
        <span className="font-inter text-[14px] text-green-500 font-medium flex-shrink-0">Онлайн</span>
      </div>
    </div>
  )
}
