import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetch } from '@/lib/gateway'
import { getAvatarColor } from '@/lib/auth'

export async function POST(request) {
  try {
    const { email, code, role = 'designer' } = await request.json()

    if (!email || !code) {
      return NextResponse.json({ error: 'Email и код обязательны' }, { status: 400 })
    }

    const res = await gatewayFetch('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, code, role }),
    })

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    const { access_token, user } = data

    const sessionUser = {
      id: user.id,
      email: user.email,
      name: user.name || user.username,
      avatarUrl: user.avatar_url || null,
      role: user.role,
      avatarColor: getAvatarColor(user.name || email),
      token: access_token,
    }

    const session = await getSession()
    session.user = sessionUser
    await session.save()

    return NextResponse.json({ user: sessionUser })
  } catch (err) {
    console.error('[verify-code]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
