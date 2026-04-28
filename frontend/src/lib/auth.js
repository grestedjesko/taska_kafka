import crypto from 'crypto'

export function validateTelegramAuth(data) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN
  if (!botToken) return false

  const { hash, ...fields } = data
  const checkString = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join('\n')

  const secretKey = crypto.createHash('sha256').update(botToken).digest()
  const hmac = crypto.createHmac('sha256', secretKey).update(checkString).digest('hex')

  if (hmac !== hash) return false

  const authDate = Number(data.auth_date)
  const now = Math.floor(Date.now() / 1000)
  if (now - authDate > 86400) return false

  return true
}

export function getAvatarColor(name) {
  const colors = ['#5CC6A0', '#7C6EF0', '#F0A06E', '#E06B8F', '#4EA8DE', '#F5C26B']
  if (!name) return colors[0]
  const idx = name.charCodeAt(0) % colors.length
  return colors[idx]
}
