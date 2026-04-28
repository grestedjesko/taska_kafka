/**
 * Клиент для обращения к API Gateway (nginx → микросервисы).
 * Все Next.js API routes используют этот модуль вместо Prisma.
 */

const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:80'

export async function gatewayFetch(path, options = {}) {
  const url = `${GATEWAY}${path}`
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  return res
}

/** Передаём JWT из сессии во все запросы к микросервисам */
export async function gatewayFetchAuth(path, token, options = {}) {
  return gatewayFetch(path, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })
}
