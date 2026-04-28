import { NextResponse } from 'next/server'
import { gatewayFetch } from '@/lib/gateway'

export async function GET() {
  try {
    const res = await gatewayFetch('/promotions/plans')
    const plans = await res.json()
    return NextResponse.json({ plans: Array.isArray(plans) ? plans : [] })
  } catch (err) {
    console.error('[GET /api/promotions/plans]', err)
    return NextResponse.json({ plans: [] })
  }
}
