import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'

const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:80'

export async function POST(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const formData = await request.formData()
    const files = formData.getAll('files')

    if (!files.length) {
      return NextResponse.json({ error: 'Нет файлов' }, { status: 400 })
    }

    const uploaded = []

    // Proxy each file to listing-service /listings/upload → S3
    for (const file of files) {
      if (!file.type?.startsWith('image/')) continue

      const body = new FormData()
      body.append('file', file, file.name)

      const res = await fetch(`${GATEWAY}/listings/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.user.token}` },
        body,
      })

      const contentType = res.headers.get('content-type') || ''
      if (!res.ok) {
        const detail = contentType.includes('application/json')
          ? (await res.json()).detail
          : `HTTP ${res.status}`
        return NextResponse.json({ error: detail || 'Ошибка загрузки' }, { status: res.status })
      }

      const data = await res.json()

      uploaded.push({ url: data.url, name: file.name })
    }

    return NextResponse.json({ files: uploaded })
  } catch (err) {
    console.error('[POST /api/upload]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
