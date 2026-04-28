import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetch, gatewayFetchAuth } from '@/lib/gateway'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const params = new URLSearchParams()
    if (searchParams.get('category')) params.set('category', searchParams.get('category'))
    if (searchParams.get('status'))   params.set('status', searchParams.get('status'))

    const res = await gatewayFetch(`/listings/?${params}`)
    const data = await res.json()
    return NextResponse.json({ listings: data })
  } catch (err) {
    console.error('[GET /api/listings]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function POST(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const body = await request.json()
    const { title, category, description, images, basePrice, priceItems, deadline, contacts } = body

    if (!title?.trim() || !category || !description?.trim()) {
      return NextResponse.json({ error: 'Заполните обязательные поля' }, { status: 400 })
    }

    const res = await gatewayFetchAuth('/listings/', session.user.token, {
      method: 'POST',
      body: JSON.stringify({
        title: title.trim(),
        category,
        description: description.trim(),
        images: images || [],
        base_price: basePrice || null,
        price_items: priceItems || [],
        deadline,
        contacts: contacts || {},
      }),
    })

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    return NextResponse.json({ listing: data }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/listings]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
