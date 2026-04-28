import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

async function adminGuard() {
  const session = await getSession()
  if (!session.user?.token) return { error: 'Unauthorized', status: 401 }
  if (session.user.role !== 'admin') return { error: 'Forbidden', status: 403 }
  return { token: session.user.token }
}

export async function GET(request, { params }) {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const { id } = await params
    const res = await gatewayFetchAuth(`/auth/admin/users/${id}`, guard.token)
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Не найден' }, { status: res.status })
    return NextResponse.json({ user: data })
  } catch (err) {
    console.error('[GET /api/admin/users/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function PATCH(request, { params }) {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const { id } = await params
    const { action } = await request.json()

    if (!['ban', 'unban'].includes(action)) {
      return NextResponse.json({ error: 'action must be ban or unban' }, { status: 400 })
    }

    const res = await gatewayFetchAuth(
      `/auth/admin/users/${id}/${action}`,
      guard.token,
      { method: 'PATCH' }
    )
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })
    return NextResponse.json({ user: data })
  } catch (err) {
    console.error('[PATCH /api/admin/users/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
