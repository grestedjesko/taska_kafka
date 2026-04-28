import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

export async function PATCH(request, { params }) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const { id } = await params
    const { action } = await request.json()

    if (action !== 'archive' && action !== 'publish') {
      return NextResponse.json({ error: 'Неверное действие' }, { status: 400 })
    }

    const res = await gatewayFetchAuth(
      `/listings/${id}/archive?action=${action}`,
      session.user.token,
      { method: 'PATCH' },
    )

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    return NextResponse.json({ listing: data })
  } catch (err) {
    console.error('[PATCH /api/listings/[id]/archive]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
