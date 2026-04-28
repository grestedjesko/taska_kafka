const mockDescription = `Создам карточки товаров для Wildberries и Ozon, которые реально продают. Занимаюсь дизайном карточек для маркетплейсов более 3 лет. За это время помогла более 200 продавцам увеличить конверсию. Делаю инфографику, rich-контент, обложки и полные страницы брендзоны.`

export default function Description({ description }) {
  const text = description || mockDescription

  const paragraphs = text.split('\n').filter(Boolean)

  return (
    <div className="bg-white rounded-[20px] p-6 flex flex-col gap-4">
      <h2 className="font-inter text-[20px] font-bold text-text-main">Описание</h2>
      <div className="flex flex-col gap-3">
        {paragraphs.map((para, i) => (
          <p key={i} className="font-inter text-[16px] text-text-muted leading-[1.65]">
            {para}
          </p>
        ))}
      </div>
    </div>
  )
}
