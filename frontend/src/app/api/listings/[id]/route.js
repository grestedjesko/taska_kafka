import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetch, gatewayFetchAuth } from '@/lib/gateway'

export async function GET(request, { params }) {
  try {
    const { id } = await params
    const session = await getSession()
    const { searchParams } = new URL(request.url)
    const ownerOnly = searchParams.get('ownerOnly') === '1'

    if (ownerOnly && !session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const res = session.user?.token
      ? await gatewayFetchAuth(`/listings/${id}`, session.user.token)
      : await gatewayFetch(`/listings/${id}`)

    if (res.status === 404) return NextResponse.json({ error: 'Объявление не найдено' }, { status: 404 })
    if (res.status === 403) return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })

    const listing = await res.json()

    if (ownerOnly && String(listing.user_id) !== String(session.user.id)) {
      return NextResponse.json({ error: 'Нет доступа' }, { status: 403 })
    }

    if (ownerOnly) {
      return NextResponse.json({ listing })
    }

    // Инкрементируем счётчик просмотров (fire & forget) — Kafka event в listing-service
    gatewayFetch(`/listings/${id}/view`, { method: 'POST' }).catch(() => {})

    return NextResponse.json({ listing })
  } catch (err) {
    console.error('[GET /api/listings/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function PUT(request, { params }) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()

    // Переименовываем поля под snake_case для микросервиса
    const payload = {
      ...(body.title       !== undefined && { title:       body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.category    !== undefined && { category:    body.category }),
      ...(body.basePrice   !== undefined && { base_price:  body.basePrice }),
      ...(body.priceItems  !== undefined && { price_items: body.priceItems }),
      ...(body.images      !== undefined && { images:      body.images }),
      ...(body.tags        !== undefined && { tags:        body.tags }),
      ...(body.deadline    !== undefined && { deadline:    body.deadline }),
      ...(body.contacts    !== undefined && { contacts:    body.contacts }),
      ...(body.status      !== undefined && { status:      body.status }),
    }

    const res = await gatewayFetchAuth(`/listings/${id}`, session.user.token, {
      method: 'PUT',
      body: JSON.stringify(payload),
    })

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    return NextResponse.json({ listing: data })
  } catch (err) {
    console.error('[PUT /api/listings/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const { id } = await params
    const res = await gatewayFetchAuth(`/listings/${id}`, session.user.token, { method: 'DELETE' })

    if (!res.ok) return NextResponse.json({ error: 'Не найдено или нет доступа' }, { status: res.status })
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[DELETE /api/listings/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
