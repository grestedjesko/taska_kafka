import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { getAvatarColor } from '@/lib/auth'
import { gatewayFetchAuth } from '@/lib/gateway'

export async function GET() {
  try {
    const session = await getSession()
    if (!session.user) return NextResponse.json({ user: null })

    if (!session.user.token) {
      session.destroy()
      return NextResponse.json({ user: null })
    }

    const res = await gatewayFetchAuth('/auth/me', session.user.token)
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        session.destroy()
        return NextResponse.json({ user: null })
      }

      return NextResponse.json({ user: session.user })
    }

    const user = await res.json()
    const sessionUser = {
      ...session.user,
      id: user.id,
      email: user.email,
      name: user.name || user.username,
      avatarUrl: user.avatar_url || null,
      role: user.role,
      avatarColor: getAvatarColor(user.name || user.email),
    }

    session.user = sessionUser
    await session.save()

    return NextResponse.json({ user: sessionUser })
  } catch (err) {
    console.error('[me]', err)
    return NextResponse.json({ user: null })
  }
}
