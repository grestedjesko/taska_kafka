import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

async function adminGuard() {
  const session = await getSession()
  if (!session.user?.token) return { error: 'Unauthorized', status: 401 }
  if (session.user.role !== 'admin') return { error: 'Forbidden', status: 403 }
  return { token: session.user.token }
}

export async function GET() {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const res = await gatewayFetchAuth('/moderation/admin/stats', guard.token)
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET /api/admin/moderation/stats]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
