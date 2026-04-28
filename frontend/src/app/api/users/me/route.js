import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { getAvatarColor } from '@/lib/auth'
import { gatewayFetchAuth } from '@/lib/gateway'

export async function PUT(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const body = await request.json()

    const res = await gatewayFetchAuth('/auth/me', session.user.token, {
      method: 'PUT',
      body: JSON.stringify({
        name:       body.name,
        avatar_url: body.avatarUrl,
        telegram:   body.telegram,
        role:       body.role,
      }),
    })

    const updated = await res.json()
    if (!res.ok) return NextResponse.json({ error: updated.detail || 'Ошибка' }, { status: res.status })

    const sessionUser = {
      ...session.user,
      name:      updated.name,
      avatarUrl: updated.avatar_url || null,
      avatarColor: getAvatarColor(updated.name || updated.email),
    }

    session.user = sessionUser
    await session.save()

    return NextResponse.json({ user: sessionUser })
  } catch (err) {
    console.error('[PUT /api/users/me]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
