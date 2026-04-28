'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { useAuth } from '@/contexts/AuthContext'
import { categories } from '@/lib/data'
import ListingFormFields from '@/components/ListingFormFields'

/* ── Icons ─────────────────────────────────────── */

function ArrowLeftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
    </svg>
  )
}

function ChevronDownIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  )
}

/* ── Category Dropdown ──────────────────────────── */

function Dropdown({ value, onChange, options, placeholder }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const selected = options.find((o) => o.value === value)

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`w-full h-[54px] px-5 flex items-center justify-between bg-[#F7F7F7] rounded-[14px] text-[16px] font-inter transition-colors ${
          open ? 'ring-2 ring-primary/30' : 'hover:bg-[#F0F0F0]'
        } ${value ? 'text-text-main' : 'text-text-muted/60'}`}
      >
        <span>{selected ? selected.label : placeholder}</span>
        <span className={`transition-transform duration-200 ${open ? 'rotate-180' : ''} text-text-muted`}>
          <ChevronDownIcon />
        </span>
      </button>

      {open && (
        <div className="absolute z-30 top-[calc(100%+6px)] left-0 right-0 bg-white rounded-[16px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] py-2 overflow-hidden">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false) }}
              className={`w-full flex items-center justify-between px-5 py-3 text-[16px] font-inter transition-colors hover:bg-[#F7F7F7] ${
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

/* ── Page wrapper ──────────────────────────────── */
export default function NewListingPageWrapper() {
  return (
    <Suspense>
      <NewListingPage />
    </Suspense>
  )
}

function Label({ children }) {
  return (
    <label className="block font-inter text-[15px] font-medium text-text-muted mb-2">
      {children}
    </label>
  )
}

/* ── Main page ─────────────────────────────────── */
function NewListingPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, loading } = useAuth()
  const preselectedCategory = searchParams.get('category') || ''

  useEffect(() => {
    if (!loading && user && user.role === 'client') {
      router.replace('/profile')
    }
  }, [user, loading, router])

  const [step, setStep] = useState(1)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(preselectedCategory)
  const [description, setDescription] = useState('')
  const [images, setImages] = useState([])
  const [basePrice, setBasePrice] = useState(null)
  const [priceItems, setPriceItems] = useState([{ label: '', value: '' }])
  const [deadline, setDeadline] = useState('')
  const [contactItems, setContactItems] = useState([{ type: 'telegram', value: '' }])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const [existingListing, setExistingListing] = useState(null)
  const [checkingCategory, setCheckingCategory] = useState(false)

  const categoryOptions = categories

  /* Check category for existing listing */
  const handleCategoryChange = async (newCategory) => {
    setCategory(newCategory)
    setExistingListing(null)
    if (!newCategory) return
    setCheckingCategory(true)
    try {
      const res = await fetch(`/api/listings/check-category?category=${encodeURIComponent(newCategory)}`)
      const data = await res.json()
      if (data.exists && data.listing) setExistingListing(data.listing)
    } catch (err) {
      console.error('Error checking category:', err)
    } finally {
      setCheckingCategory(false)
    }
  }

  /* Submit */
  const handleSubmit = async () => {
    if (!user) { setSubmitError('Необходима авторизация'); return }
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const localImages = images.filter((img) => img.url?.startsWith('blob:'))
      let newUploadedImages = images.filter((img) => !img.url?.startsWith('blob:'))
      if (localImages.length > 0) {
        const formData = new FormData()
        for (const img of localImages) {
          const blob = await fetch(img.url).then((r) => r.blob())
          formData.append('files', blob, img.name)
        }
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: formData })
        const uploadData = await uploadRes.json()
        if (!uploadRes.ok) throw new Error(uploadData.error)
        newUploadedImages = [...newUploadedImages, ...uploadData.files]
      }

      // Convert contacts array → object
      const contacts = {}
      contactItems.forEach(({ type, value }) => { if (value.trim()) contacts[type] = value.trim() })

      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          description: description.trim(),
          images: newUploadedImages,
          basePrice: basePrice || null,
          priceItems: priceItems.filter((p) => p.label && p.value),
          deadline,
          contacts,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.push('/profile')
    } catch (err) {
      setSubmitError(err.message || 'Не удалось создать объявление')
    } finally {
      setIsSubmitting(false)
    }
  }

  const step1Valid = title.trim() && category && !existingListing
  const isValid = step1Valid && description.trim() && basePrice > 0

  const inputCls = 'w-full h-[54px] px-5 bg-[#F7F7F7] rounded-[14px] text-text-main text-[16px] font-inter placeholder:text-placeholder outline-none focus:ring-2 focus:ring-primary/30 transition-all'

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 pb-16">
          <div className="mt-10 mb-8">
            <Link
              href="/profile"
              className="w-10 h-10 rounded-full bg-[#F3F3F3] hover:bg-[#EBEBEB] transition-colors flex items-center justify-center text-text-main"
            >
              <ArrowLeftIcon />
            </Link>
          </div>

          {/* ══════════════ STEP 1 ══════════════ */}
          {step === 1 && (
            <div className="max-w-[680px]">
              <h1 className="font-inter text-[34px] sm:text-[40px] font-bold text-text-main tracking-tight mb-2">
                Новое объявление
              </h1>
              <p className="font-inter text-[17px] text-text-muted mb-10">
                Сначала укажите название и выберите категорию
              </p>

              <div className="flex flex-col gap-6">
                <div>
                  <Label>Название объявления</Label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например, «Карточки для Wildberries и Ozon»"
                    className={inputCls}
                    autoFocus
                  />
                </div>

                <div>
                  <Label>Категория</Label>
                  <Dropdown
                    value={category}
                    onChange={handleCategoryChange}
                    options={categoryOptions}
                    placeholder="Выберите категорию"
                  />
                  {existingListing && (
                    <div className="flex items-start gap-3 mt-3 p-4 rounded-[14px] bg-[#F5F5F7] border border-[#E5E5EA]">
                      <div className="text-[#0099FF] mt-0.5 flex-shrink-0"><WarningIcon /></div>
                      <div className="flex-1 min-w-0">
                        <p className="font-inter text-[15px] font-medium text-[#333333]">
                          У вас уже есть объявление в этой категории
                        </p>
                        <p className="font-inter text-[14px] text-[#666666] mt-0.5">
                          «{existingListing.title}»
                        </p>
                        <Link
                          href={`/profile/listing/edit?id=${existingListing.id}`}
                          className="inline-flex items-center gap-1 mt-2 font-inter text-[14px] font-semibold text-[#0099FF] hover:text-[#0077CC] transition-colors"
                        >
                          Редактировать существующее
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => setStep(2)}
                    disabled={!step1Valid}
                    className="h-[54px] px-10 rounded-[14px] bg-primary text-white text-[17px] font-semibold font-inter hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Продолжить
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════ STEP 2 ══════════════ */}
          {step === 2 && (
            <div className="max-w-[780px] flex flex-col gap-7">

              <div>
                <h1 className="font-inter text-[28px] sm:text-[34px] font-bold text-text-main tracking-tight leading-tight">
                  {title}
                </h1>
                <p className="font-inter text-[15px] text-text-muted mt-1.5">
                  {categoryOptions.find(o => o.value === category)?.label}
                </p>
              </div>

              <ListingFormFields
                card={false}
                images={images}
                setImages={setImages}
                description={description}
                setDescription={setDescription}
                basePrice={basePrice}
                setBasePrice={setBasePrice}
                priceItems={priceItems}
                setPriceItems={setPriceItems}
                deadline={deadline}
                setDeadline={setDeadline}
                contactItems={contactItems}
                setContactItems={setContactItems}
              />

              {submitError && (
                <div className="bg-red-50 border border-red-200 rounded-[14px] p-4">
                  <p className="font-inter text-[14px] text-red-600">{submitError}</p>
                </div>
              )}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <button
                  onClick={handleSubmit}
                  disabled={!isValid || isSubmitting}
                  className="h-[54px] px-10 rounded-[14px] bg-primary text-white text-[17px] font-semibold font-inter hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Публикация...' : 'Опубликовать объявление'}
                </button>
                <Link
                  href="/profile"
                  className="h-[54px] px-8 rounded-[14px] bg-[#F3F3F3] text-text-main text-[17px] font-medium font-inter hover:bg-[#EBEBEB] transition-colors flex items-center justify-center"
                >
                  Отмена
                </Link>
              </div>

            </div>
          )}

        </div>
      </main>
    </div>
  )
}
