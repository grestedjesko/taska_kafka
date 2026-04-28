import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetchAuth } from '@/lib/gateway'

async function adminGuard() {
  const session = await getSession()
  if (!session.user?.token) return { error: 'Unauthorized', status: 401 }
  if (session.user.role !== 'admin') return { error: 'Forbidden', status: 403 }
  return { token: session.user.token }
}

export async function PATCH(request, { params }) {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const { id } = await params
    const { action, reason } = await request.json()

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'action must be approve or reject' }, { status: 400 })
    }

    const qs = reason ? `?reason=${encodeURIComponent(reason)}` : ''
    const res = await gatewayFetchAuth(
      `/listings/admin/${id}/${action}${qs}`,
      guard.token,
      { method: 'PATCH' }
    )
    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })
    return NextResponse.json({ listing: data })
  } catch (err) {
    console.error('[PATCH /api/admin/listings/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}

export async function DELETE(request, { params }) {
  try {
    const guard = await adminGuard()
    if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status })

    const { id } = await params
    const res = await gatewayFetchAuth(`/listings/admin/${id}`, guard.token, { method: 'DELETE' })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })
    }
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[DELETE /api/admin/listings/[id]]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
