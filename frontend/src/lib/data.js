export const listings = [
  {
    id: 1,
    title: 'Карточки Wildberries, Ozon',
    price: 'от 700 ₽',
    seller: 'Анна К.',
    rating: 4.9,
    reviews: 47,
    tags: ['WB', 'Ozon', 'Быстрый ответ'],
    avatar: '#5CC6A0',
    workType: 'Карточки',
    priceValue: 700,
    image: '/test1.jpg',
  },
  {
    id: 2,
    title: 'Карточки Wildberries, Ozon',
    price: 'от 700 ₽',
    seller: 'Анна К.',
    rating: 4.9,
    reviews: 47,
    tags: ['WB', 'Ozon', 'Быстрый ответ'],
    avatar: '#5CC6A0',
    workType: 'Карточки',
    priceValue: 700,
    image: '/test2.jpg',
  },
  {
    id: 3,
    title: 'Карточки Wildberries, Ozon',
    price: 'от 700 ₽',
    seller: 'Анна К.',
    rating: 4.9,
    reviews: 47,
    tags: ['WB', 'Ozon', 'Быстрый ответ'],
    avatar: '#5CC6A0',
    workType: 'Карточки',
    priceValue: 700,
    image: '/test3.jpg',
  },
  {
    id: 4,
    title: 'Инфографика для маркетплейсов',
    price: 'от 1 200 ₽',
    seller: 'Светлана О.',
    rating: 5.0,
    reviews: 42,
    tags: ['WB', 'Ozon'],
    avatar: '#7C6EF0',
    workType: 'Инфографика',
    priceValue: 1200,
    image: '/test4.jpg',
  },
  {
    id: 5,
    title: 'Дизайн логотипа',
    price: 'от 1 500 ₽',
    seller: 'Дмитрий В.',
    rating: 4.8,
    reviews: 56,
    tags: ['Нейросети', 'Быстрый ответ'],
    avatar: '#F0A06E',
    workType: 'Логотипы',
    priceValue: 1500,
    image: '/test5.jpg',
  },
  {
    id: 6,
    title: 'Оформление социальных сетей',
    price: 'от 2 000 ₽',
    seller: 'Мария Л.',
    rating: 4.7,
    reviews: 31,
    tags: ['Этикетки'],
    avatar: '#E06B8F',
    workType: 'Соцсети',
    priceValue: 2000,
    image: '/test6.jpg',
  },
]


// Categories — must match backend CATEGORIES tuple and CATEGORY_LABELS dict
export const categories = [
  { label: 'Wildberries', value: 'wb' },
  { label: 'Ozon', value: 'ozon' },
  { label: 'Нейросети', value: 'neuro' },
  { label: 'Этикетки', value: 'labels' },
  { label: 'Живые обложки', value: 'live_covers' },
]

export const tabs = categories

export function applyFilters(items, activeTab, filters) {
  let result = items

  if (activeTab && activeTab.length > 0) {
    result = result.filter((l) => activeTab.includes(l.category))
  }

  if (filters.priceMin) {
    result = result.filter((l) => l.priceValue >= Number(filters.priceMin))
  }
  if (filters.priceMax) {
    result = result.filter((l) => l.priceValue <= Number(filters.priceMax))
  }

  if (!filters.priceMin && !filters.priceMax && filters.price && filters.price !== 'Любая') {
    if (filters.price === 'до 1 000 ₽') result = result.filter((l) => l.priceValue < 1000)
    else if (filters.price === '1 000 — 2 000 ₽') result = result.filter((l) => l.priceValue >= 1000 && l.priceValue <= 2000)
    else if (filters.price === 'от 2 000 ₽') result = result.filter((l) => l.priceValue >= 2000)
  }

  if (filters.rating && filters.rating !== 'Любой') {
    if (filters.rating === 'от 4.5') result = result.filter((l) => l.rating >= 4.5)
    else if (filters.rating === 'от 4.8') result = result.filter((l) => l.rating >= 4.8)
    else if (filters.rating === '5.0') result = result.filter((l) => l.rating === 5.0)
  }

  if (filters.includeWords) {
    const words = filters.includeWords.toLowerCase().split(',').map((w) => w.trim()).filter(Boolean)
    result = result.filter((l) => words.some((w) => l.title.toLowerCase().includes(w)))
  }

  if (filters.excludeWords) {
    const words = filters.excludeWords.toLowerCase().split(',').map((w) => w.trim()).filter(Boolean)
    result = result.filter((l) => !words.some((w) => l.title.toLowerCase().includes(w)))
  }

  return result
}
