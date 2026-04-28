import { NextResponse } from 'next/server'
import { validateTelegramAuth, getAvatarColor } from '@/lib/auth'
import { getSession } from '@/lib/session'
import { gatewayFetch } from '@/lib/gateway'
import crypto from 'crypto'

function derivePassword(email) {
  const secret = process.env.OTP_BRIDGE_SECRET || 'otp_bridge_secret_change_me'
  return crypto.createHmac('sha256', secret).update(email.toLowerCase()).digest('hex')
}

export async function POST(request) {
  try {
    const data = await request.json()

    if (!validateTelegramAuth(data)) {
      return NextResponse.json({ error: 'Неверная подпись Telegram' }, { status: 400 })
    }

    const email = `tg_${data.id}@telegram.local`
    const name = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.username || 'Пользователь'
    const username = data.username || `tg_${data.id}`
    const password = derivePassword(email)

    // Пробуем логин, иначе — регистрация
    let authData = null
    const loginRes = await gatewayFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })

    if (loginRes.ok) {
      authData = await loginRes.json()
    } else {
      const regRes = await gatewayFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email, username, password,
          name,
          role: 'customer',
        }),
      })
      if (!regRes.ok) throw new Error('Registration failed')
      authData = await regRes.json()
    }

    // Обновляем профиль: avatar + telegram
    if (authData.access_token && (data.photo_url || data.username)) {
      gatewayFetch('/auth/me', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${authData.access_token}` },
        body: JSON.stringify({
          name,
          avatar_url: data.photo_url || null,
          telegram: data.username ? `@${data.username}` : null,
        }),
      }).catch(() => {})
    }

    const { access_token, user } = authData
    const sessionUser = {
      id: user.id,
      email: user.email,
      name: user.name || name,
      avatarUrl: user.avatar_url || data.photo_url || null,
      role: user.role,
      avatarColor: getAvatarColor(user.name || email),
      token: access_token,
    }

    const session = await getSession()
    session.user = sessionUser
    await session.save()

    return NextResponse.json({ user: sessionUser })
  } catch (err) {
    console.error('[telegram-auth]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
