import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/lib/gateway'

export async function POST(request, { params }) {
  try {
    const { id } = await params
    gatewayFetch(`/listings/${id}/respond`, { method: 'POST' }).catch(() => {})
    return new NextResponse(null, { status: 204 })
  } catch {
    return new NextResponse(null, { status: 204 })
  }
}
