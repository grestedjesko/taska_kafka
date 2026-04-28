import { getIronSession } from 'iron-session'
import { cookies } from 'next/headers'

export const sessionOptions = {
  password: process.env.SESSION_SECRET || 'taskacat_super_secret_key_change_in_production_32chars',
  cookieName: 'taskacat_session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production' && process.env.SESSION_COOKIE_SECURE !== 'false',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 30, // 30 days
  },
}

export async function getSession() {
  const cookieStore = await cookies()
  return getIronSession(cookieStore, sessionOptions)
}

export async function requireAuth() {
  const session = await getSession()
  if (!session.user) {
    return { error: 'Unauthorized', status: 401 }
  }
  return { user: session.user }
}
