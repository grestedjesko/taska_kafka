'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

function DotsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </svg>
  )
}

function EditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function ArchiveIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  )
}

function PublishIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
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

/**
 * Three-dot dropdown menu shown only to the listing owner.
 * @param {number} listingId
 * @param {number} ownerId  — user_id from the listing
 * @param {string} status   — current listing status
 */
export default function ListingOwnerMenu({ listingId, ownerId, status }) {
  const { user } = useAuth()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  // Only render for the owner
  if (!user || user.id !== ownerId) return null

  const canArchive = status !== 'archived'
  const canPublish = status === 'archived' || status === 'draft' || status === 'rejected' || status === 'pending_moderation'

  async function handleArchive() {
    setOpen(false)
    setBusy(true)
    try {
      const res = await fetch(`/api/listings/${listingId}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      })
      if (res.ok) router.push('/profile')
    } finally {
      setBusy(false)
    }
  }

  async function handlePublish() {
    setOpen(false)
    setBusy(true)
    try {
      const res = await fetch(`/api/listings/${listingId}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      })
      if (res.ok) router.push('/profile')
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setOpen(false)
    if (!window.confirm('Удалить объявление навсегда? Это действие нельзя отменить.')) return
    setBusy(true)
    try {
      const res = await fetch(`/api/listings/${listingId}`, { method: 'DELETE' })
      if (res.ok) router.push('/profile')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={busy}
        className="flex items-center justify-center w-9 h-9 rounded-full bg-[#F3F3F3] text-text-muted hover:bg-[#EBEBEB] transition-colors disabled:opacity-40"
        title="Действия с объявлением"
      >
        <DotsIcon />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 bg-white rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.13)] border border-[#F0F0F0] py-1.5 min-w-[190px]">
          <button
            onClick={() => { setOpen(false); router.push(`/profile/listing/edit?id=${listingId}`) }}
            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
          >
            <EditIcon />
            Редактировать
          </button>

          {canArchive && (
            <button
              onClick={handleArchive}
              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
            >
              <ArchiveIcon />
              Отправить в архив
            </button>
          )}

          {canPublish && (
            <button
              onClick={handlePublish}
              className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors"
            >
              <PublishIcon />
              Опубликовать
            </button>
          )}

          <div className="my-1 border-t border-[#F0F0F0]" />

          <button
            onClick={handleDelete}
            className="flex items-center gap-2.5 w-full px-4 py-2.5 text-[14px] font-inter text-red-500 hover:bg-red-50 transition-colors"
          >
            <TrashIcon />
            Удалить
          </button>
        </div>
      )}
    </div>
  )
}
