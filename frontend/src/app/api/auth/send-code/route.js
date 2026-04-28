import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/lib/gateway'

export async function POST(request) {
  try {
    const { email } = await request.json()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Введите корректный email' }, { status: 400 })
    }

    const res = await gatewayFetch('/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    return NextResponse.json(data)
  } catch (err) {
    console.error('[send-code]', err)
    return NextResponse.json({ error: 'Не удалось отправить код' }, { status: 500 })
  }
}
