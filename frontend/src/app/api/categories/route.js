import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/lib/gateway'

export async function GET() {
  try {
    const res = await gatewayFetch('/listings/categories')
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET /api/categories]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
