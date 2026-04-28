import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

export async function GET() {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const res = await gatewayFetchAuth('/listings/my', session.user.token)
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ listings: [] })

    return NextResponse.json({ listings: data })
  } catch (err) {
    console.error('[GET /api/listings/my]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
