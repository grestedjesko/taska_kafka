export function formatDisplayPrice(basePrice) {
  if (!basePrice) return 'по договорённости'
  const num = parseInt(basePrice)
  return isNaN(num) ? 'по договорённости' : `от ${num.toLocaleString('ru-RU')} ₽`
}
