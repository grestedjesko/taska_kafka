import { NextResponse } from 'next/server'
import { getSession } from '@/lib/session'
import { gatewayFetch, gatewayFetchAuth } from '@/lib/gateway'

/** GET /api/promotions?listingId=123 — промо для конкретного объявления */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const listingId = searchParams.get('listingId')
    if (!listingId) return NextResponse.json({ promotions: [] })

    const res = await gatewayFetch(`/promotions/listing/${listingId}`)
    const data = await res.json()
    return NextResponse.json({ promotions: Array.isArray(data) ? data : [] })
  } catch (err) {
    console.error('[GET /api/promotions]', err)
    return NextResponse.json({ promotions: [] })
  }
}

/**
 * POST /api/promotions — купить продвижение
 *
 * Body:
 *   { listingId, plan: "boost" }
 *   { listingId, plan: "tier", dailyBudget: number, durationDays: number }
 *   { listingId, plan: "tier", daily_budget_rub: number, duration_days: number }
 */
export async function POST(request) {
  try {
    const session = await getSession()
    if (!session.user?.token) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 })
    }

    const body = await request.json()
    const { listingId, plan, category } = body
    const dailyBudget = body.dailyBudget ?? body.daily_budget_rub
    const durationDays = body.durationDays ?? body.duration_days
    if (!listingId || !plan) {
      return NextResponse.json({ error: 'listingId и plan обязательны' }, { status: 400 })
    }

    const tierDailyBudget = dailyBudget == null || dailyBudget === ''
      ? body.price_per_day ?? 213
      : dailyBudget
    const tierDurationDays = durationDays == null || durationDays === ''
      ? (body.duration_h ? Math.round(parseInt(body.duration_h) / 24) : 7)
      : durationDays
    const resolvedDailyBudget = plan === 'tier' ? parseInt(tierDailyBudget) : undefined
    const resolvedDurationDays = plan === 'tier' ? parseInt(tierDurationDays) : undefined

    const payload = {
      listing_id: String(listingId),
      ...(category && { category }),
      plan,
      ...(plan === 'tier' && {
        daily_budget_rub: resolvedDailyBudget,
        duration_days: resolvedDurationDays,
      }),
    }

    const res = await gatewayFetchAuth('/promotions/buy', session.user.token, {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    const data = await res.json()
    if (!res.ok) return NextResponse.json({ error: data.detail || 'Ошибка' }, { status: res.status })

    return NextResponse.json({ promotion: data }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/promotions]', err)
    return NextResponse.json({ error: 'Ошибка сервера' }, { status: 500 })
  }
}
