import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'

export async function POST() {
  try {
    const session = await getSession()
    session.destroy()
    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('[logout]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
