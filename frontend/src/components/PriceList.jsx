const mockPriceItems = [
  { label: '1 карточка товара (инфографика)', value: 'от 700 ₽' },
  { label: 'Пакет 5 карточек', value: 'от 3 000 ₽' },
  { label: 'Пакет 10 карточек', value: 'от 5 500 ₽' },
  { label: 'Rich-контент (1 страница)', value: 'от 1 200 ₽' },
  { label: 'Срочное выполнение (×2)', value: 'по договорённости' },
]

export default function PriceList({ priceItems }) {
  const items = priceItems && priceItems.length > 0 ? priceItems : mockPriceItems

  const formatPrice = (value) => {
    if (!value) return value
    const valueStr = String(value).trim()
    if (valueStr.includes('₽') || valueStr.includes('договорённости')) {
      return valueStr
    }
    return `${valueStr} ₽`
  }

  return (
    <div className="bg-white rounded-[20px] p-6 flex flex-col gap-5">
      <h2 className="font-inter text-[20px] font-bold text-text-main">Прайс-лист</h2>
      <div className="flex flex-col divide-y divide-[#F0F0F0]">
        {items.map((item, i) => (
          <div key={i} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
            <span className="font-inter text-[16px] text-text-main">{item.label}</span>
            <span className="font-inter text-[16px] font-semibold text-text-main flex-shrink-0">
              {formatPrice(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
