import Link from 'next/link'

const columns = [
  {
    title: 'Платформа',
    links: ['Каталог', 'Категории', 'Отзывы', 'Рейтинг'],
  },
  {
    title: 'Компания',
    links: ['О нас', 'Блог', 'Контакты', 'Вакансии'],
  },
  {
    title: 'Поддержка',
    links: ['FAQ', 'Помощь', 'Условия', 'Конфиденциальность'],
  },
]

export default function Footer() {
  return (
    <footer className="w-full border-t border-[#E8E8E8] bg-white">
        <div className="max-w-[1400px] mx-auto pl-4 pr-0 sm:px-8 py-12">
        {/* Top: logo + columns */}
        <div className="flex flex-col md:flex-row md:justify-between gap-10">
          {/* Logo + tagline */}
          <div className="flex flex-col gap-3 max-w-[260px]">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-btn bg-primary flex-shrink-0" />
              <span className="font-inter text-[19px] font-semibold text-text-main">Таска</span>
            </Link>
            <p className="font-inter text-[14px] text-[#6B7280] leading-[1.5]">
              Платформа для поиска дизайнеров и специалистов по оформлению маркетплейсов
            </p>
          </div>

          {/* Link columns */}
          <div className="flex flex-wrap gap-x-16 gap-y-8">
            {columns.map((col) => (
              <div key={col.title} className="flex flex-col gap-4">
                <span className="font-inter text-[15px] font-semibold text-text-main">{col.title}</span>
                <ul className="flex flex-col gap-3">
                  {col.links.map((link) => (
                    <li key={link}>
                      <Link
                        href="#"
                        className="font-inter text-[14px] text-[#6B7280] hover:text-text-main transition-colors"
                      >
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-[#E8E8E8] mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="font-inter text-[13px] text-[#9CA3AF]">
            © 2026 Таска. Все права защищены.
          </span>

          {/* Social icons */}
          <div className="flex items-center gap-4">
            {/* Instagram */}
            <a href="#" aria-label="Instagram" className="text-[#9CA3AF] hover:text-text-main transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
              </svg>
            </a>
            {/* Telegram */}
            <a href="#" aria-label="Telegram" className="text-[#9CA3AF] hover:text-text-main transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </a>
            {/* Email */}
            <a href="#" aria-label="Email" className="text-[#9CA3AF] hover:text-text-main transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
