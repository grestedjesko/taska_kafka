import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetch, gatewayFetchAuth } from '@/lib/gateway'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const designerId = searchParams.get('designerId')

    if (!designerId) {
      return NextResponse.json({ error: 'designerId обязателен' }, { status: 400 })
    }

    const res = await gatewayFetch(`/reviews/?designer_id=${designerId}`)
    const reviews = await res.json()
    return NextResponse.json({ reviews: Array.isArray(reviews) ? reviews : [] })
  } catch (err) {
    console.error('[GET /api/reviews]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }
    if (session.user.role !== 'customer') {
      return NextResponse.json({ error: 'Оставлять отзывы могут только заказчики' }, { status: 403 })
    }

    const { designerId, listingId, rating, text, tag } = await request.json()

    if (!designerId || !rating || !text) {
      return NextResponse.json({ error: 'designerId, rating и text обязательны' }, { status: 400 })
    }

    const res = await gatewayFetchAuth('/reviews/', session.user.token, {
      method: 'POST',
      body: JSON.stringify({
        designer_id: parseInt(designerId),
        listing_id: listingId ? String(listingId) : null,
        rating,
        text: text.trim(),
        tag: tag || null,
      }),
    })

    const data = await res.json()
    if (res.status === 409) return NextResponse.json({ error: 'Вы уже оставили отзыв этому дизайнеру' }, { status: 409 })
    if (!res.ok) {
      const detail = data.detail
      const errorMsg = Array.isArray(detail)
        ? detail.map((e) => e.msg).join('; ')
        : typeof detail === 'string' ? detail : 'Ошибка'
      return NextResponse.json({ error: errorMsg }, { status: res.status })
    }

    return NextResponse.json({ review: data }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/reviews]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
