import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

export async function GET(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    if (!category) {
      return NextResponse.json({ error: 'Категория не указана' }, { status: 400 })
    }

    const res = await gatewayFetchAuth('/listings/my', session.user.token)
    if (!res.ok) return NextResponse.json({ exists: false, listing: null })

    const listings = await res.json()
    const existing = Array.isArray(listings)
      ? listings.find((l) => l.category === category && l.status === 'active')
      : null

    return NextResponse.json({ exists: !!existing, listing: existing || null })
  } catch (err) {
    console.error('[GET /api/listings/check-category]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
