import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/lib/gateway'

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = searchParams.get('page') || '1'
    const pageSize = searchParams.get('page_size') || '20'

    const res = await gatewayFetch(`/feed/?page=${page}&page_size=${pageSize}`)
    const data = await res.json()
    return NextResponse.json(data)
  } catch (err) {
    console.error('[GET /api/feed]', err)
    return NextResponse.json({ promoted: [], regular: [], meta: {} })
  }
}
