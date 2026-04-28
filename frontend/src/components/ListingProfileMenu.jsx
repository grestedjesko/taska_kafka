'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ConfirmModal from './ConfirmModal'

function DotsIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="19" r="1" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

/**
 * @param {number}   listingId
 * @param {string}   status          — current listing status
 * @param {boolean}  hasActivePromotion
 * @param {function} onStatusChange  — (id, newStatus) called optimistically before request,
 *                                     and again with server status on success,
 *                                     or with the original status on error (revert)
 * @param {function} onDelete        — (id) called after successful delete
 */
export default function ListingProfileMenu({ listingId, status, hasActivePromotion = false, onStatusChange, onDelete }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [modal, setModal] = useState(null) // 'archive' | 'publish' | 'delete' | null
  const ref = useRef(null)

  useEffect(() => {
    function handleOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const isArchived = status === 'archived'
  const isRejected = status === 'rejected'
  const canArchive = !isArchived

  async function handleArchiveConfirm() {
    setModal(null)
    setBusy(true)
    onStatusChange?.(listingId, 'archived') // optimistic
    try {
      const res = await fetch(`/api/listings/${listingId}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'archive' }),
      })
      const data = await res.json()
      if (res.ok) {
        onStatusChange?.(listingId, data.listing?.status ?? 'archived')
      } else {
        onStatusChange?.(listingId, status) // revert
      }
    } catch {
      onStatusChange?.(listingId, status) // revert
    } finally {
      setBusy(false)
    }
  }

  async function handlePublishConfirm() {
    setModal(null)
    setBusy(true)
    onStatusChange?.(listingId, 'active') // optimistic
    try {
      const res = await fetch(`/api/listings/${listingId}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      })
      const data = await res.json()
      if (res.ok) {
        onStatusChange?.(listingId, data.listing?.status ?? 'active')
      } else {
        onStatusChange?.(listingId, status) // revert
      }
    } catch {
      onStatusChange?.(listingId, status) // revert
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteConfirm() {
    setModal(null)
    setBusy(true)
    try {
      const res = await fetch(`/api/listings/${listingId}`, { method: 'DELETE' })
      if (res.ok) onDelete?.(listingId)
    } catch {
      // silent
    } finally {
      setBusy(false)
    }
  }

  const item = 'w-full px-4 py-[11px] text-left text-[14px] font-inter text-text-main hover:bg-[#F7F7F7] transition-colors'

  return (
    <>
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((v) => !v)}
          disabled={busy}
          className="flex items-center justify-center w-9 h-9 rounded-[10px] bg-[#F3F3F3] text-text-muted hover:bg-[#EBEBEB] transition-colors disabled:opacity-40"
        >
          <DotsIcon />
        </button>

        {open && (
          <div className="absolute right-0 top-[calc(100%+5px)] z-50 bg-white rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] border border-[#F0F0F0] py-1.5 min-w-[190px]">
            {isRejected ? (
              <>
                <button
                  onClick={() => { setOpen(false); router.push(`/profile/listing/edit?id=${listingId}`) }}
                  className={item}
                >
                  Редактировать
                </button>
                <button
                  onClick={() => { setOpen(false); setModal('delete') }}
                  className="w-full px-4 py-[11px] text-left text-[14px] font-inter text-red-500 hover:bg-red-50 transition-colors"
                >
                  Удалить
                </button>
              </>
            ) : (
              <>
                {!isArchived && !hasActivePromotion && (
                  <button
                    onClick={() => { setOpen(false); router.push(`/profile/listing/promote?id=${listingId}`) }}
                    className={item}
                  >
                    Поднять просмотры
                  </button>
                )}
                <button
                  onClick={() => { setOpen(false); router.push(`/profile/listing/edit?id=${listingId}`) }}
                  className={item}
                >
                  Редактировать
                </button>
                {isArchived && (
                  <button onClick={() => { setOpen(false); setModal('publish') }} className={item}>
                    Опубликовать
                  </button>
                )}
                {canArchive && (
                  <button onClick={() => { setOpen(false); setModal('archive') }} className={item}>
                    Снять с публикации
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {modal === 'archive' && (
        <ConfirmModal
          title="Снять с публикации?"
          description="Объявление будет перемещено в архив и станет недоступно другим пользователям. Вы сможете опубликовать его снова в любое время."
          confirmLabel="Снять с публикации"
          confirmVariant="primary"
          busy={busy}
          onConfirm={handleArchiveConfirm}
          onCancel={() => setModal(null)}
        />
      )}

      {modal === 'publish' && (
        <ConfirmModal
          title="Опубликовать объявление?"
          description="Объявление снова станет видно всем пользователям."
          confirmLabel="Опубликовать"
          confirmVariant="green"
          busy={busy}
          onConfirm={handlePublishConfirm}
          onCancel={() => setModal(null)}
        />
      )}

      {modal === 'delete' && (
        <ConfirmModal
          title="Удалить объявление?"
          description="Объявление будет удалено навсегда. Это действие нельзя отменить."
          confirmLabel="Удалить"
          confirmVariant="danger"
          busy={busy}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setModal(null)}
        />
      )}
    </>
  )
}
