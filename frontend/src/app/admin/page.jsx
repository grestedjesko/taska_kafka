'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

function StatCard({ label, value, sub, href, color = 'bg-primary' }) {
  const inner = (
    <div className="bg-white rounded-2xl p-5 border border-[#EBEBEB] hover:shadow-sm transition-shadow">
      <p className="text-[13px] text-text-muted font-inter mb-1">{label}</p>
      <p className="text-[32px] font-bold text-text-main font-inter leading-none">{value ?? '—'}</p>
      {sub && <p className="text-[12px] text-text-muted mt-1.5">{sub}</p>}
    </div>
  )
  return href ? <Link href={href}>{inner}</Link> : inner
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [listings, setListings] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [sRes, lRes, rRes] = await Promise.all([
          fetch('/api/admin/moderation/stats'),
          fetch('/api/admin/listings?status=pending_moderation&limit=5'),
          fetch('/api/admin/reviews?status=pending_moderation&limit=5'),
        ])
        if (sRes.ok) setStats(await sRes.json())
        if (lRes.ok) { const d = await lRes.json(); setListings(d.listings || []) }
        if (rRes.ok) { const d = await rRes.json(); setReviews(d.reviews || []) }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="p-8">
      <h1 className="text-[24px] font-bold text-text-main font-inter mb-6">Дашборд</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="На модерации (объявл.)" value={listings.length} href="/admin/listings?status=pending_moderation" />
        <StatCard label="На модерации (отзывы)" value={reviews.length} href="/admin/reviews?status=pending_moderation" />
        <StatCard label="Одобрено (авто)" value={stats?.approved} sub="Всего через LLM" />
        <StatCard label="Ручная проверка" value={stats?.manual_review} sub="Требует внимания" />
      </div>

      {/* Pending listings */}
      <div className="grid lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#EBEBEB]">
            <h2 className="font-semibold text-[15px] text-text-main font-inter">Объявления на проверке</h2>
            <Link href="/admin/listings?status=pending_moderation" className="text-[13px] text-primary font-inter hover:underline">
              Все →
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-center text-text-muted text-[14px]">Загрузка…</div>
          ) : listings.length === 0 ? (
            <div className="p-6 text-center text-text-muted text-[14px]">Нет объявлений на проверке</div>
          ) : (
            <ul className="divide-y divide-[#EBEBEB]">
              {listings.map(l => (
                <li key={l.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] font-medium text-text-main truncate">{l.title}</p>
                    <p className="text-[12px] text-text-muted">{l.category} · ID {l.id}</p>
                  </div>
                  <Link href={`/admin/listings?status=pending_moderation`} className="text-[12px] text-primary shrink-0">Проверить</Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#EBEBEB]">
            <h2 className="font-semibold text-[15px] text-text-main font-inter">Отзывы на проверке</h2>
            <Link href="/admin/reviews?status=pending_moderation" className="text-[13px] text-primary font-inter hover:underline">
              Все →
            </Link>
          </div>
          {loading ? (
            <div className="p-6 text-center text-text-muted text-[14px]">Загрузка…</div>
          ) : reviews.length === 0 ? (
            <div className="p-6 text-center text-text-muted text-[14px]">Нет отзывов на проверке</div>
          ) : (
            <ul className="divide-y divide-[#EBEBEB]">
              {reviews.map(r => (
                <li key={r.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[14px] text-text-main truncate">{r.text.slice(0, 60)}{r.text.length > 60 ? '…' : ''}</p>
                    <p className="text-[12px] text-text-muted">{'★'.repeat(r.rating)} · ID {r.id}</p>
                  </div>
                  <Link href={`/admin/reviews?status=pending_moderation`} className="text-[12px] text-primary shrink-0">Проверить</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
