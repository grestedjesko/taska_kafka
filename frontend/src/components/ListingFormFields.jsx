'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'

import { formatDisplayPrice } from '@/lib/formatPrice'
export { formatDisplayPrice }

/* ═══════════════════════════════════ Icons ════════════════════════════════════ */

export function GripIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="9" cy="6" r="1" /><circle cx="15" cy="6" r="1" />
      <circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" />
      <circle cx="9" cy="18" r="1" /><circle cx="15" cy="18" r="1" />
    </svg>
  )
}

export function TrashIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  )
}

export function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  )
}

function ChevronUpSmIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  )
}

function ChevronDownSmIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function ImagePlusIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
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

/* ═══════════════════════════════ Contact types ════════════════════════════════ */

const TG_PATH = 'M41.4193 7.30899C41.4193 7.30899 45.3046 5.79399 44.9808 9.47328C44.8729 10.9883 43.9016 16.2908 43.1461 22.0262L40.5559 39.0159C40.5559 39.0159 40.3401 41.5048 38.3974 41.9377C36.4547 42.3705 33.5408 40.4227 33.0011 39.9898C32.5694 39.6652 24.9068 34.7955 22.2086 32.4148C21.4531 31.7655 20.5897 30.4669 22.3165 28.9519L33.6487 18.1305C34.9438 16.8319 36.2389 13.8019 30.8426 17.4812L15.7331 27.7616C15.7331 27.7616 14.0063 28.8437 10.7686 27.8698L3.75342 25.7055C3.75342 25.7055 1.16321 24.0823 5.58815 22.459C16.3807 17.3729 29.6555 12.1786 41.4193 7.30899Z'
const MAX_PATH = 'M508.211 878.328c-75.007 0-109.864-10.95-170.453-54.75-38.325 49.275-159.686 87.783-164.979 21.9 0-49.456-10.95-91.248-23.36-136.873-14.782-56.21-31.572-118.807-31.572-209.508 0-216.626 177.754-379.597 388.357-379.597 210.786 0 375.947 171.001 375.947 381.604.707 207.347-166.595 376.118-373.94 377.224m3.103-571.585c-102.564-5.292-182.499 65.7-200.201 177.024-14.6 92.162 11.315 204.398 33.397 210.238 10.585 2.555 37.23-18.98 53.837-35.587a189.8 189.8 0 0 0 92.71 33.032c106.273 5.112 197.08-75.794 204.215-181.95 4.154-106.382-77.67-196.486-183.958-202.574z'

export const CONTACT_TYPES = [
  {
    key: 'telegram',
    label: 'Telegram',
    placeholder: '@username или t.me/username',
    icon: (
      <svg width="18" height="18" viewBox="0 0 48 48" fill="none">
        <path d={TG_PATH} fill="#229ED9" />
      </svg>
    ),
  },
  {
    key: 'vk',
    label: 'ВКонтакте',
    placeholder: 'vk.com/username',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="#0077FF">
        <path d="M13.5 19h-3c-5.5 0-8.6-3.8-8.7-10H4.6c.1 4.6 2.1 6.5 3.7 6.9V9H11v4.3c1.5-.2 3.1-1.9 3.6-4.3H17c-.4 2.9-2.3 4.7-3.6 5.4C14.7 15 17 16.6 18 19h-2.7c-.9-2-2.5-3.5-4.3-3.7V19z" />
      </svg>
    ),
  },
  {
    key: 'max',
    label: 'Max',
    placeholder: '@username',
    icon: (
      <span
        className="w-[18px] h-[18px] rounded-[4px] flex items-center justify-center flex-shrink-0"
        style={{ background: 'linear-gradient(135deg, #5F5CF6, #9B59F5)' }}
      >
        <svg width="11" height="11" viewBox="0 0 1000 1000">
          <path fill="#fff" fillRule="evenodd" clipRule="evenodd" d={MAX_PATH} />
        </svg>
      </span>
    ),
  },
  {
    key: 'phone',
    label: 'Телефон',
    placeholder: '+7 999 000 00 00',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#777" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.79 19.79 0 0 1 3.08 4.18 2 2 0 0 1 5.06 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L9.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    ),
  },
]

/* ═══════════════════════════ Deadline options / dropdown ══════════════════════ */

const DEADLINE_OPTIONS = [
  { value: '1 день', label: '1 день' },
  { value: '2–3 дня', label: '2–3 дня' },
  { value: '3–5 дней', label: '3–5 дней' },
  { value: '1 неделя', label: '1 неделя' },
  { value: '1–2 недели', label: '1–2 недели' },
  { value: 'Более 2 недель', label: 'Более 2 недель' },
  { value: 'По договорённости', label: 'По договорённости' },
]

export function DeadlineDropdown({ value, onChange, tall = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handle(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  const selected = DEADLINE_OPTIONS.find((o) => o.value === value)
  const h = tall ? 'h-[54px] px-5 rounded-[14px] text-[16px]' : 'h-[42px] px-3 rounded-[10px] text-[14px]'
  const ring = tall ? 'focus:ring-2 focus:ring-primary/30' : 'border border-transparent focus:border-primary/40'

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full flex items-center justify-between bg-[#F7F7F7] font-inter transition-colors ${h} ${ring} ${
          open ? 'ring-2 ring-primary/30' : 'hover:bg-[#F0F0F0]'
        } ${value ? 'text-text-main' : 'text-text-muted/60'}`}
      >
        <span>{selected ? selected.label : 'Выберите срок'}</span>
        <span className={`transition-transform duration-200 ${open ? 'rotate-180' : ''} text-text-muted`}>
          <ChevronDownIcon />
        </span>
      </button>
      {open && (
        <div className="absolute z-30 top-[calc(100%+6px)] left-0 right-0 bg-white rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] py-1.5 overflow-hidden">
          {DEADLINE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false) }}
              className={`w-full flex items-center justify-between px-4 py-2.5 text-[14px] font-inter transition-colors hover:bg-[#F7F7F7] ${
                value === opt.value ? 'text-primary font-semibold' : 'text-text-main'
              }`}
            >
              <span>{opt.label}</span>
              {value === opt.value && <CheckIcon />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ══════════════════════════ Contact type dropdown ═════════════════════════════ */

function ContactTypeDropdown({ value, onChange, usedKeys, tall = false }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handle(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  const current = CONTACT_TYPES.find((c) => c.key === value)
  const available = CONTACT_TYPES.filter((c) => c.key === value || !usedKeys.includes(c.key))
  const h = tall ? 'h-[54px] px-4 rounded-[14px]' : 'h-[42px] px-3 rounded-[10px]'

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 bg-[#F7F7F7] border border-transparent font-inter text-[13px] font-medium text-text-muted hover:bg-[#EFEFEF] transition-colors whitespace-nowrap ${h}`}
      >
        {current?.icon}
        {current?.label}
        <ChevronDownIcon />
      </button>
      {open && (
        <div className="absolute z-30 top-[calc(100%+4px)] left-0 bg-white rounded-[12px] shadow-[0_6px_24px_rgba(0,0,0,0.12)] py-1.5 min-w-[155px]">
          {available.map((ct) => (
            <button
              key={ct.key}
              type="button"
              onClick={() => { onChange(ct.key); setOpen(false) }}
              className={`w-full flex items-center gap-2 px-3 py-2 text-[13px] font-inter transition-colors hover:bg-[#F7F7F7] ${
                ct.key === value ? 'text-primary font-semibold' : 'text-text-main'
              }`}
            >
              {ct.icon}
              {ct.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════════ Main component ═══════════════════════════════ */

/**
 * Shared form fields for both create and edit listing pages.
 *
 * card=true  → edit page style (white cards on grey bg, compact inputs)
 * card=false → create page style (plain sections, larger inputs)
 *
 * deadline / setDeadline are optional — pass them to show the deadline section.
 */
export default function ListingFormFields({
  images,
  setImages,
  description,
  setDescription,
  basePrice,
  setBasePrice,
  priceItems,
  setPriceItems,
  deadline,
  setDeadline,
  contactItems,
  setContactItems,
  card = true,
}) {
  /* ── Stable ID counter ── */
  const idCnt = useRef(0)
  const mkId = useCallback(() => `r${++idCnt.current}`, [])

  /* ── Internal rows (stable _id for layout animation keys) ── */
  const [priceRows, setPriceRowsRaw] = useState(() =>
    priceItems.map((item) => ({ ...item, _id: `p${++idCnt.current}` }))
  )
  const [contactRows, setContactRowsRaw] = useState(() =>
    contactItems.map((item) => ({ ...item, _id: `c${++idCnt.current}` }))
  )

  /* refs to detect external vs internal changes */
  const priceExtRef = useRef(priceItems)
  const contactExtRef = useRef(contactItems)

  const setPriceRows = useCallback((rows) => {
    setPriceRowsRaw(rows)
    const stripped = rows.map(({ _id, ...r }) => r)
    priceExtRef.current = stripped
    setPriceItems(stripped)
  }, [setPriceItems])

  const setContactRows = useCallback((rows) => {
    setContactRowsRaw(rows)
    const stripped = rows.map(({ _id, ...r }) => r)
    contactExtRef.current = stripped
    setContactItems(stripped)
  }, [setContactItems])

  /* re-sync when parent loads data externally (e.g. from API) */
  useEffect(() => {
    if (priceItems === priceExtRef.current) return
    priceExtRef.current = priceItems
    setPriceRowsRaw(priceItems.map((item) => ({ ...item, _id: mkId() })))
  }, [priceItems, mkId])

  useEffect(() => {
    if (contactItems === contactExtRef.current) return
    contactExtRef.current = contactItems
    setContactRowsRaw(contactItems.map((item) => ({ ...item, _id: mkId() })))
  }, [contactItems, mkId])

  /* refs for fresh values inside drag handlers (avoid stale closures) */
  const priceRowsRef = useRef(priceRows)
  const contactRowsRef = useRef(contactRows)
  useEffect(() => { priceRowsRef.current = priceRows }, [priceRows])
  useEffect(() => { contactRowsRef.current = contactRows }, [contactRows])

  /* ── Drag state ── */
  const [imgDragIdx, setImgDragIdx] = useState(null)
  const [imgDragOverIdx, setImgDragOverIdx] = useState(null)
  const priceDragIdxRef = useRef(null)
  const ctDragIdxRef = useRef(null)

  /* ── Image handlers ── */
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    // Add placeholders with blob preview immediately
    const previews = files.map((file) => ({
      url: URL.createObjectURL(file),
      name: file.name,
      uploading: true,
    }))
    setImages((prev) => [...prev, ...previews])

    // Upload all files to S3 via /api/upload
    try {
      const formData = new FormData()
      files.forEach((f) => formData.append('files', f, f.name))
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Ошибка загрузки')

      // Replace placeholders with real S3 URLs
      const uploaded = data.files // [{ url, name }]
      setImages((prev) => {
        const next = [...prev]
        let uploadedIdx = 0
        for (let i = 0; i < next.length; i++) {
          if (next[i].uploading) {
            next[i] = uploaded[uploadedIdx++] || next[i]
            if (uploadedIdx >= uploaded.length) break
          }
        }
        return next
      })
    } catch (err) {
      console.error('Image upload error:', err)
      // Remove failed placeholders
      setImages((prev) => prev.filter((img) => !img.uploading))
    }
  }
  const removeImage = (idx) => setImages(images.filter((_, i) => i !== idx))
  const handleImgDrop = (e, idx) => {
    e.preventDefault()
    if (imgDragIdx === null || imgDragIdx === idx) { setImgDragIdx(null); setImgDragOverIdx(null); return }
    const next = [...images]
    const [moved] = next.splice(imgDragIdx, 1)
    next.splice(idx, 0, moved)
    setImages(next)
    setImgDragIdx(null); setImgDragOverIdx(null)
  }

  /* ── Price handlers ── */
  const movePriceRow = (idx, dir) => {
    const next = [...priceRows]
    const target = idx + dir
    if (target < 0 || target >= next.length) return
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setPriceRows(next)
  }
  const addPriceRow = () => setPriceRows([...priceRows, { _id: mkId(), label: '', value: '' }])
  const updatePriceRow = (idx, field, val) => {
    const next = [...priceRows]
    next[idx] = { ...next[idx], [field]: val }
    setPriceRows(next)
  }
  const removePriceRow = (idx) => {
    if (priceRows.length <= 1) return
    setPriceRows(priceRows.filter((_, i) => i !== idx))
  }
  const handlePriceDragOver = (e, toIdx) => {
    e.preventDefault()
    const fromIdx = priceDragIdxRef.current
    if (fromIdx === null || fromIdx === toIdx) return
    const next = [...priceRowsRef.current]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    priceRowsRef.current = next
    priceDragIdxRef.current = toIdx
    setPriceRows(next)
  }

  /* ── Contact handlers ── */
  const usedContactKeys = contactRows.map((c) => c.type)
  const canAddContact = usedContactKeys.length < CONTACT_TYPES.length

  const addContactRow = () => {
    const next = CONTACT_TYPES.find((ct) => !usedContactKeys.includes(ct.key))
    if (!next) return
    setContactRows([...contactRows, { _id: mkId(), type: next.key, value: '' }])
  }
  const updateContactType = (idx, newType) => {
    const next = [...contactRows]
    next[idx] = { ...next[idx], type: newType }
    setContactRows(next)
  }
  const updateContactValue = (idx, val) => {
    const next = [...contactRows]
    next[idx] = { ...next[idx], value: val }
    setContactRows(next)
  }
  const removeContactRow = (idx) => {
    if (contactRows.length <= 1) return
    setContactRows(contactRows.filter((_, i) => i !== idx))
  }
  const moveContactRow = (idx, dir) => {
    const next = [...contactRows]
    const target = idx + dir
    if (target < 0 || target >= next.length) return
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setContactRows(next)
  }
  const handleCtDragOver = (e, toIdx) => {
    e.preventDefault()
    const fromIdx = ctDragIdxRef.current
    if (fromIdx === null || fromIdx === toIdx) return
    const next = [...contactRowsRef.current]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    contactRowsRef.current = next
    ctDragIdxRef.current = toIdx
    setContactRows(next)
  }

  /* ── Style tokens ── */
  const s = card ? {
    wrap: 'bg-white rounded-[16px] p-5 sm:p-6',
    outerGap: 'gap-4',
    innerGap: 'gap-2.5',
    h: 'font-inter text-[17px] font-semibold text-text-main mb-1',
    sub: 'font-inter text-[13px] text-text-muted mb-4',
    input: 'h-[42px] px-3 bg-[#F7F7F7] border border-transparent rounded-[10px] text-text-main text-[14px] font-inter placeholder:text-placeholder outline-none focus:border-primary/40 transition-colors',
    priceW: 'w-[120px] sm:w-[140px]',
    trashBtn: 'w-[36px] h-[42px] flex items-center justify-center rounded-[10px] text-text-muted hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:hover:text-text-muted disabled:hover:bg-transparent flex-shrink-0',
    addBtn: 'mt-3 flex items-center gap-1.5 h-[38px] px-4 rounded-btn text-[13px] font-medium text-text-muted font-inter bg-[#F7F7F7] hover:bg-[#EBEBEB] transition-colors',
    textarea: 'w-full px-4 py-3 bg-[#F7F7F7] border border-transparent rounded-btn text-text-main text-[15px] font-inter outline-none focus:border-primary/40 transition-colors resize-none leading-relaxed',
    imgGrid: 'grid grid-cols-3 sm:grid-cols-4 gap-2',
    imgRadius: 'rounded-[12px]',
    imgLabel: 'text-[11px]',
    coverLabel: 'text-[10px]',
    deadlineWrap: '',
    ctDropdownTall: false,
  } : {
    wrap: '',
    outerGap: 'gap-7',
    innerGap: 'gap-3',
    h: 'font-inter text-[19px] font-bold text-text-main mb-4',
    sub: 'font-inter text-[14px] text-text-muted mb-4 -mt-3',
    input: 'h-[54px] px-5 bg-[#F7F7F7] rounded-[14px] text-text-main text-[16px] font-inter placeholder:text-placeholder outline-none focus:ring-2 focus:ring-primary/30 transition-all',
    priceW: 'w-[140px] sm:w-[180px]',
    trashBtn: 'w-[46px] h-[54px] flex items-center justify-center rounded-[14px] text-text-muted hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:hover:text-text-muted disabled:hover:bg-transparent flex-shrink-0',
    addBtn: 'mt-4 flex items-center gap-2 h-[46px] px-5 rounded-[14px] text-[15px] font-medium text-text-muted font-inter bg-[#F7F7F7] hover:bg-[#EBEBEB] transition-colors',
    textarea: 'w-full px-4 py-3 bg-[#F7F7F7] rounded-[14px] text-text-main text-[15px] font-inter placeholder:text-placeholder outline-none focus:ring-2 focus:ring-primary/30 transition-all resize-none leading-relaxed',
    imgGrid: 'grid grid-cols-3 sm:grid-cols-5 gap-3',
    imgRadius: 'rounded-[14px]',
    imgLabel: 'text-[13px]',
    coverLabel: 'text-[11px]',
    deadlineWrap: 'max-w-[320px]',
    ctDropdownTall: true,
  }

  return (
    <div className={`flex flex-col ${s.outerGap}`}>

      {/* ── Фотографии ── */}
      <div className={s.wrap}>
        <h2 className={s.h}>Фотографии</h2>
        <p className={s.sub}>Первое фото — обложка. Перетащите для изменения порядка.</p>
        <div className={s.imgGrid}>
          {images.map((img, idx) => (
            <div
              key={idx}
              draggable
              onDragStart={() => setImgDragIdx(idx)}
              onDragOver={(e) => { e.preventDefault(); setImgDragOverIdx(idx) }}
              onDrop={(e) => handleImgDrop(e, idx)}
              onDragEnd={() => { setImgDragIdx(null); setImgDragOverIdx(null) }}
              className={`relative aspect-square ${s.imgRadius} overflow-hidden bg-[#F0F0F0] group cursor-grab active:cursor-grabbing transition-opacity ${
                imgDragIdx === idx ? 'opacity-40' : imgDragOverIdx === idx ? 'ring-2 ring-primary' : ''
              }`}
            >
              <img src={img.url} alt={img.name || ''} className="w-full h-full object-cover pointer-events-none" />
              <button
                onClick={() => removeImage(idx)}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-base leading-none"
              >
                &times;
              </button>
              {idx === 0 && (
                <span className={`absolute bottom-1.5 left-1.5 bg-black/50 text-white font-inter font-medium px-1.5 py-0.5 rounded pointer-events-none ${s.coverLabel}`}>
                  Обложка
                </span>
              )}
            </div>
          ))}
          <label className={`aspect-square ${s.imgRadius} border-2 border-dashed border-[#D0D0D0] bg-[#FAFAFA] flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-primary/40 hover:bg-[#F5F7FF] transition-colors`}>
            <ImagePlusIcon />
            <span className={`font-inter text-text-muted ${s.imgLabel}`}>Загрузить</span>
            <input type="file" accept="image/*" multiple onChange={handleImageUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* ── Описание ── */}
      <div className={s.wrap}>
        <h2 className={s.h}>Описание</h2>
        <p className={s.sub}>Опишите услугу, опыт и чем отличаетесь от других.</p>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Опишите что вы делаете, ваш опыт и чем отличаетесь от других..."
          rows={card ? 6 : 5}
          className={s.textarea}
        />
        <div className="text-right mt-1.5">
          <span className="font-inter text-[12px] text-text-muted">{description.length} / 2000</span>
        </div>
      </div>

      {/* ── Основная цена ── */}
      {setBasePrice && (
        <div className={s.wrap}>
          <h2 className={s.h}>Основная цена</h2>
          <p className={s.sub}>Отображается на карточке и в заголовке объявления.</p>
          <input
            type="number"
            min="0"
            value={basePrice ?? ''}
            onChange={(e) => setBasePrice(e.target.value ? parseInt(e.target.value) : null)}
            placeholder="Например, 1500"
            className={`${s.input} ${card ? 'w-full sm:w-[260px]' : 'w-full sm:w-[320px]'}`}
          />
          {basePrice > 0 && (
            <p className={`mt-2 font-inter text-[13px] text-text-muted`}>
              Будет отображаться как: <span className="font-semibold text-text-main">{formatDisplayPrice(basePrice)}</span>
            </p>
          )}
        </div>
      )}

      {/* ── Прайс-лист ── */}
      <div className={s.wrap}>
        <h2 className={s.h}>Прайс-лист</h2>
        <p className={s.sub}>Укажите услуги и цены, чтобы клиенты сразу понимали стоимость.</p>
        <div className={`flex flex-col ${s.innerGap}`}>
          {priceRows.map((row, idx) => (
            <motion.div
              key={row._id}
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 40, mass: 0.6 }}
              draggable
              onDragStart={() => { priceDragIdxRef.current = idx }}
              onDragOver={(e) => handlePriceDragOver(e, idx)}
              onDrop={(e) => e.preventDefault()}
              onDragEnd={() => { priceDragIdxRef.current = null }}
              className="flex items-center gap-2"
            >
              <div className="text-[#C0C0C0] cursor-grab flex-shrink-0"><GripIcon /></div>
              <input
                type="text"
                value={row.label}
                onChange={(e) => updatePriceRow(idx, 'label', e.target.value)}
                placeholder="Услуга"
                className={`flex-1 ${s.input}`}
              />
              <input
                type="text"
                value={row.value}
                onChange={(e) => updatePriceRow(idx, 'value', e.target.value)}
                placeholder="Цена"
                className={`${s.priceW} flex-shrink-0 ${s.input}`}
              />
              <div className="flex flex-col flex-shrink-0">
                <button
                  type="button"
                  onClick={() => movePriceRow(idx, -1)}
                  disabled={idx === 0}
                  className="flex items-center justify-center text-[#C0C0C0] hover:text-text-main disabled:opacity-20 transition-colors"
                >
                  <ChevronUpSmIcon />
                </button>
                <button
                  type="button"
                  onClick={() => movePriceRow(idx, 1)}
                  disabled={idx === priceRows.length - 1}
                  className="flex items-center justify-center text-[#C0C0C0] hover:text-text-main disabled:opacity-20 transition-colors"
                >
                  <ChevronDownSmIcon />
                </button>
              </div>
              <button
                onClick={() => removePriceRow(idx)}
                disabled={priceRows.length <= 1}
                className={s.trashBtn}
              >
                <TrashIcon />
              </button>
            </motion.div>
          ))}
        </div>
        <button type="button" onClick={addPriceRow} className={s.addBtn}>
          <PlusIcon />
          Добавить строку
        </button>
      </div>

      {/* ── Срок выполнения (optional) ── */}
      {setDeadline && (
        <div className={s.wrap}>
          <h2 className={s.h}>Срок выполнения</h2>
          <div className={s.deadlineWrap}>
            <DeadlineDropdown value={deadline} onChange={setDeadline} tall={s.ctDropdownTall} />
          </div>
        </div>
      )}

      {/* ── Контакты ── */}
      <div className={s.wrap}>
        <h2 className={s.h}>Контакты для связи</h2>
        <p className={s.sub}>Укажите хотя бы один способ связи. Перетащите для изменения приоритета.</p>
        <div className={`flex flex-col ${s.innerGap}`}>
          {contactRows.map((row, idx) => {
            const typeDef = CONTACT_TYPES.find((ct) => ct.key === row.type) || CONTACT_TYPES[0]
            return (
              <motion.div
                key={row._id}
                layout
                transition={{ type: 'spring', stiffness: 500, damping: 40, mass: 0.6 }}
                draggable
                onDragStart={() => { ctDragIdxRef.current = idx }}
                onDragOver={(e) => handleCtDragOver(e, idx)}
                onDrop={(e) => e.preventDefault()}
                onDragEnd={() => { ctDragIdxRef.current = null }}
                className="flex items-center gap-2"
              >
                <div className="text-[#C0C0C0] cursor-grab flex-shrink-0"><GripIcon /></div>
                <ContactTypeDropdown
                  value={row.type}
                  onChange={(newType) => updateContactType(idx, newType)}
                  usedKeys={usedContactKeys}
                  tall={s.ctDropdownTall}
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateContactValue(idx, e.target.value)}
                  placeholder={typeDef.placeholder}
                  className={`flex-1 ${s.input}`}
                />
                <div className="flex flex-col flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => moveContactRow(idx, -1)}
                    disabled={idx === 0}
                    className="flex items-center justify-center text-[#C0C0C0] hover:text-text-main disabled:opacity-20 transition-colors"
                  >
                    <ChevronUpSmIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveContactRow(idx, 1)}
                    disabled={idx === contactRows.length - 1}
                    className="flex items-center justify-center text-[#C0C0C0] hover:text-text-main disabled:opacity-20 transition-colors"
                  >
                    <ChevronDownSmIcon />
                  </button>
                </div>
                <button
                  onClick={() => removeContactRow(idx)}
                  disabled={contactRows.length <= 1}
                  className={s.trashBtn}
                >
                  <TrashIcon />
                </button>
              </motion.div>
            )
          })}
        </div>
        {canAddContact && (
          <button type="button" onClick={addContactRow} className={s.addBtn}>
            <PlusIcon />
            Добавить способ связи
          </button>
        )}
      </div>

    </div>
  )
}
