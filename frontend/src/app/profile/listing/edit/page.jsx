'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import { useAuth } from '@/contexts/AuthContext'
import { categories } from '@/lib/data'
import ListingFormFields, { CONTACT_TYPES } from '@/components/ListingFormFields'

/* ── Icons ─────────────────────────────────────── */

function ArrowLeftIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
    </svg>
  )
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function MessageIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

/* ── Work types ─────────────────────────────────── */


/* ── Page wrapper ───────────────────────────────── */

export default function EditListingPageWrapper() {
  return (
    <Suspense>
      <EditListingPage />
    </Suspense>
  )
}

/* ── Main page ──────────────────────────────────── */

function EditListingPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user } = useAuth()
  const listingId = searchParams.get('id')

  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [deadline, setDeadline] = useState('')
  const [description, setDescription] = useState('')
  const [images, setImages] = useState([])
  const [basePrice, setBasePrice] = useState(null)
  const [priceItems, setPriceItems] = useState([{ label: '', value: '' }])
  const [contactItems, setContactItems] = useState([{ type: 'telegram', value: '' }])

  const [listingStatus, setListingStatus] = useState(null)
  const [views, setViews] = useState(0)
  const [responses, setResponses] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [savedSuccess, setSavedSuccess] = useState(false)

  const [initialData, setInitialData] = useState(null)

  /* ── Load listing ── */
  useEffect(() => {
    if (!listingId) { setNotFound(true); setLoading(false); return }
    fetch(`/api/listings/${listingId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!data.listing) { setNotFound(true); return }
        const l = data.listing

        const rawContacts = l.contacts || {}
        const contactsArr = Object.entries(rawContacts)
          .filter(([, v]) => v)
          .map(([k, v]) => ({ type: k, value: v }))
        const normalContacts = contactsArr.length ? contactsArr : [{ type: 'telegram', value: '' }]

        const rawPriceItems = l.price_items ?? l.priceItems
        const snapshot = {
          title: l.title || '',
          category: l.category || '',
          deadline: l.deadline || '',
          description: l.description || '',
          images: Array.isArray(l.images) ? l.images : [],
          basePrice: l.base_price ?? l.basePrice ?? null,
          priceItems: Array.isArray(rawPriceItems) && rawPriceItems.length ? rawPriceItems : [{ label: '', value: '' }],
          contactItems: normalContacts,
        }

        setInitialData(snapshot)
        setListingStatus(l.status || null)
        setTitle(snapshot.title)
        setCategory(snapshot.category)
        setDeadline(snapshot.deadline)
        setDescription(snapshot.description)
        setImages(snapshot.images)
        setBasePrice(snapshot.basePrice)
        setPriceItems(snapshot.priceItems)
        setContactItems(snapshot.contactItems)
        setViews(l.views || 0)
        setResponses(l.responses || 0)
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false))
  }, [listingId])

  /* ── Dirty check ── */
  const isDirty = !!initialData && (
    title !== initialData.title ||
    category !== initialData.category ||
    deadline !== initialData.deadline ||
    description !== initialData.description ||
    basePrice !== initialData.basePrice ||
    JSON.stringify(priceItems) !== JSON.stringify(initialData.priceItems) ||
    JSON.stringify(contactItems) !== JSON.stringify(initialData.contactItems) ||
    images.length !== initialData.images.length ||
    images.some((img, i) => img.url !== initialData.images[i]?.url)
  )

  /* ── Save ── */
  const handleSave = async () => {
    if (!user) { setSubmitError('Необходима авторизация'); return }
    setIsSubmitting(true)
    setSubmitError(null)
    setSavedSuccess(false)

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

      const contacts = {}
      contactItems.forEach(({ type, value }) => { if (value.trim()) contacts[type] = value.trim() })

      const filteredPriceItems = priceItems.filter((p) => p.label && p.value)

      const res = await fetch(`/api/listings/${listingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          deadline,
          description: description.trim(),
          images: newUploadedImages,
          basePrice: basePrice || null,
          priceItems: filteredPriceItems,
          contacts,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      if (listingStatus === 'rejected') {
        const publishRes = await fetch(`/api/listings/${listingId}/archive`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'publish' }),
        })
        const publishData = await publishRes.json()
        if (!publishRes.ok) throw new Error(publishData.error || 'Не удалось отправить на модерацию')
      }

      const filledContacts = contactItems.filter((c) => c.value.trim())
      setInitialData({
        title: title.trim(),
        category,
        deadline,
        description: description.trim(),
        images: newUploadedImages,
        basePrice: basePrice || null,
        priceItems: filteredPriceItems,
        contactItems: filledContacts,
      })
      if (listingStatus === 'rejected') {
        sessionStorage.setItem('listingEditedToast', 'resubmitted')
      } else {
        sessionStorage.setItem('listingEditedToast', '1')
      }
      router.push('/profile')
    } catch (err) {
      setSubmitError(err.message || 'Не удалось сохранить изменения')
    } finally {
      setIsSubmitting(false)
    }
  }

  const isValid = title.trim() && category && description.trim() && basePrice > 0

  /* ── Loading / not found ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <span className="font-inter text-[15px] text-text-muted">Загрузка...</span>
        </main>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center flex-col gap-4">
          <span className="font-inter text-[15px] text-text-muted">Объявление не найдено</span>
          <Link href="/profile" className="font-inter text-[14px] font-medium text-primary hover:underline">Вернуться в профиль</Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[720px] mx-auto px-4 sm:px-8 pb-16">

          {/* Back + title */}
          <div className="mt-6 sm:mt-8 mb-6">
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 text-text-muted hover:text-text-main transition-colors font-inter text-[14px] mb-4"
            >
              <ArrowLeftIcon />
              Назад к профилю
            </Link>
            <h1 className="font-inter text-[26px] sm:text-[30px] font-bold text-text-main tracking-tight">
              Редактирование
            </h1>
            <p className="font-inter text-[15px] text-text-muted mt-1">{title}</p>
          </div>

          {/* Rejected banner */}
          {listingStatus === 'rejected' && (
            <div className="bg-red-50 border border-red-200 rounded-[14px] px-5 py-4 mb-4 flex flex-col gap-1">
              <span className="font-inter text-[14px] font-semibold text-red-600">Объявление отклонено</span>
              <span className="font-inter text-[13px] text-red-500 leading-snug">
                Исправьте замечания и нажмите «Сохранить и отправить на модерацию» — объявление снова пройдёт проверку.
              </span>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center gap-5 mb-5 px-1">
            <div className="flex items-center gap-1.5 text-text-muted">
              <EyeIcon />
              <span className="font-inter text-[14px]">{views.toLocaleString('ru-RU')} просмотров</span>
            </div>
            <div className="flex items-center gap-1.5 text-text-muted">
              <MessageIcon />
              <span className="font-inter text-[14px]">{responses} откликов</span>
            </div>
          </div>

          <div className="flex flex-col gap-4">

            {/* ── Basic info ── */}
            <div className="bg-white rounded-[16px] p-5 sm:p-6">
              <h2 className="font-inter text-[17px] font-semibold text-text-main mb-5">Основная информация</h2>
              <div className="flex flex-col gap-4">

                <div>
                  <label className="block font-inter text-[13px] font-medium text-text-muted mb-1.5">Название объявления</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-[46px] px-4 bg-[#F7F7F7] border border-transparent rounded-btn text-text-main text-[15px] font-inter outline-none focus:border-primary/40 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-inter text-[13px] font-medium text-text-muted mb-1.5">Категория</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-[46px] px-4 bg-[#F7F7F7] border border-transparent rounded-btn text-text-main text-[15px] font-inter outline-none focus:border-primary/40 transition-colors appearance-none cursor-pointer"
                  >
                    <option value="">Выберите категорию</option>
                    {categories.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

              </div>
            </div>

            {/* ── Shared form sections (images, description, price, deadline, contacts) ── */}
            <ListingFormFields
              card={true}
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

            {/* ── Submit ── */}
            {submitError && (
              <div className="bg-red-50 border border-red-200 rounded-btn p-4">
                <p className="font-inter text-[14px] text-red-600">{submitError}</p>
              </div>
            )}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-2 mb-4">
              <button
                onClick={handleSave}
                disabled={!isValid || (!isDirty && listingStatus !== 'rejected') || isSubmitting}
                className="h-[48px] px-8 rounded-btn bg-primary text-white text-[15px] font-semibold font-inter hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? (listingStatus === 'rejected' ? 'Отправка...' : 'Сохранение...')
                  : (listingStatus === 'rejected' ? 'Сохранить и отправить на модерацию' : 'Сохранить изменения')}
              </button>
              <Link
                href="/profile"
                className="h-[48px] px-6 rounded-btn bg-white border border-[#E5E5E5] text-text-main text-[15px] font-medium font-inter hover:bg-[#F5F5F5] transition-colors flex items-center justify-center"
              >
                Отмена
              </Link>
            </div>

          </div>
        </div>
      </main>
    </div>
  )
}
