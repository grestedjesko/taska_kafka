import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

async function adminGuard() {
  const session = await getSession()
  if (!session.user?.token) return { error: 'Unauthorized', status: 401 }
  if (session.user.role !== 'admin') return { error: 'Forbidden', status: 403 }
  return { token: session.user.token }
}

export async function GET(request) {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const { searchParams } = new URL(request.url)
    const params = new URLSearchParams()
    if (searchParams.get('role'))      params.set('role', searchParams.get('role'))
    if (searchParams.get('is_banned')) params.set('is_banned', searchParams.get('is_banned'))
    if (searchParams.get('search'))    params.set('search', searchParams.get('search'))
    if (searchParams.get('limit'))     params.set('limit', searchParams.get('limit'))
    if (searchParams.get('offset'))    params.set('offset', searchParams.get('offset'))

    const res = await gatewayFetchAuth(`/auth/admin/users?${params}`, guard.token)
    const data = await res.json()
    return NextResponse.json({ users: data })
  } catch (err) {
    console.error('[GET /api/admin/users]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
