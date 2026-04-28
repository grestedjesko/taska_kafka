'use client'

import Image from 'next/image'
import { useState, useRef, useCallback, useEffect } from 'react'

function ImagePlaceholder() {
  return (
    <div className="w-full rounded-[20px] bg-[#F3F3F3] flex flex-col items-center justify-center gap-3" style={{ aspectRatio: '16/9' }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#C0C0C0" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <circle cx="8.5" cy="8.5" r="1.5"/>
        <polyline points="21 15 16 10 5 21"/>
      </svg>
      <span className="font-inter text-[14px] text-text-muted">Нет фотографий</span>
    </div>
  )
}

function ChevronLeft() {
  return (
    <svg width="26" height="26" viewBox="0 0 20 20" fill="none">
      <path d="M12.5 15L7.5 10L12.5 5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChevronRight() {
  return (
    <svg width="26" height="26" viewBox="0 0 20 20" fill="none">
      <path d="M7.5 5L12.5 10L7.5 15" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function ImageGallery({ images: propImages }) {
  const images = propImages && propImages.length > 0
    ? propImages.map((img, i) => ({ src: img.url, alt: img.name || `Фото ${i + 1}` }))
    : []

  if (images.length === 0) {
    return <ImagePlaceholder />
  }

  const [activeIndex, setActiveIndex] = useState(0)
  const scrollRef = useRef(null)

  const handleScroll = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const scrollLeft = el.scrollLeft
    const spacerWidth = el.firstChild?.offsetWidth ?? 0
    const itemWidth = el.children[1]?.offsetWidth
    if (!itemWidth) return
    const gap = 6
    const index = Math.round((scrollLeft - spacerWidth) / (itemWidth + gap))
    setActiveIndex(Math.min(index, images.length - 1))
  }, [images.length])

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', handleScroll, { passive: true })
    return () => el.removeEventListener('scroll', handleScroll)
  }, [handleScroll])

  const handlePrev = useCallback(() => setActiveIndex(i => Math.max(0, i - 1)), [])
  const handleNext = useCallback(() => setActiveIndex(i => Math.min(images.length - 1, i + 1)), [])

  return (
    <>
      {/* Mobile: horizontal scroll carousel */}
      <div className="lg:hidden relative -mx-4 sm:-mx-8">
        <div
          ref={scrollRef}
          className="flex gap-1.5 overflow-x-auto snap-x snap-mandatory scroll-pl-4 sm:scroll-pl-8"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Left spacer for initial offset */}
          <div className="flex-shrink-0 w-4 sm:w-8" />
          {images.map((img, i) => {
            const isFirst = i === 0
            const isLast = i === images.length - 1
            const borderRadius = isFirst
              ? '16px 6px 6px 16px'
              : isLast
                ? '6px 16px 16px 6px'
                : '6px'

            return (
              <div
                key={i}
                className="relative flex-shrink-0 snap-start overflow-hidden bg-white max-h-[260px] sm:max-h-[340px]"
                style={{ width: 'calc(100% - 48px)', maxWidth: '520px', aspectRatio: '16/10', borderRadius }}
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover"
                  priority={i === 0}
                  sizes="90vw"
                />
              </div>
            )
          })}
          {/* Right spacer */}
          <div className="flex-shrink-0 w-4 sm:w-8" />
        </div>

        {/* Counter badge */}
        <div className="absolute top-3 left-7 sm:left-11 bg-black/50 text-white text-[13px] font-medium px-2.5 py-1 rounded-lg">
          {activeIndex + 1} из {images.length}
        </div>
      </div>

      {/* Desktop: main image + thumbnails */}
      <div className="hidden lg:flex flex-col gap-2.5">

        {/* Main image with arrows and counter */}
        <div className="group relative w-full overflow-hidden rounded-[20px] bg-white" style={{ aspectRatio: '16/9' }}>
          <Image
            src={images[activeIndex].src}
            alt={images[activeIndex].alt}
            fill
            className="object-cover"
            priority={activeIndex === 0}
            sizes="calc(100vw - 420px)"
          />

          {/* Counter badge */}
          <div className="absolute top-3 left-4 bg-black/50 text-white text-[13px] font-medium px-2.5 py-1 rounded-lg pointer-events-none">
            {activeIndex + 1} из {images.length}
          </div>

          {/* Prev arrow */}
          <button
            onClick={handlePrev}
            disabled={activeIndex === 0}
            className="absolute left-0 top-0 h-full w-16 flex items-center justify-start pl-3 opacity-0 group-hover:opacity-100 disabled:!opacity-0 transition-opacity duration-200 hover:bg-gradient-to-r hover:from-black/50 hover:to-transparent text-white"
            aria-label="Предыдущее фото"
          >
            <ChevronLeft />
          </button>

          {/* Next arrow */}
          <button
            onClick={handleNext}
            disabled={activeIndex === images.length - 1}
            className="absolute right-0 top-0 h-full w-16 flex items-center justify-end pr-3 opacity-0 group-hover:opacity-100 disabled:!opacity-0 transition-opacity duration-200 hover:bg-gradient-to-l hover:from-black/50 hover:to-transparent text-white"
            aria-label="Следующее фото"
          >
            <ChevronRight />
          </button>
        </div>

        {/* Thumbnails */}
        <div className="flex gap-2 overflow-x-auto py-1 px-1">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={`relative flex-shrink-0 w-[100px] h-[66px] rounded-xl transition-all outline-none ${
                i === activeIndex
                  ? 'ring-2 ring-primary ring-offset-1'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span className="absolute inset-0 overflow-hidden rounded-xl">
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover"
                  sizes="100px"
                />
              </span>
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
