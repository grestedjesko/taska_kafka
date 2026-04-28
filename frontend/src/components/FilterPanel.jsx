'use client'

function Radio({ selected, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 text-left w-full py-[7px]"
    >
      <div className={`w-[22px] h-[22px] rounded-full flex items-center justify-center flex-shrink-0 border-2 transition-colors ${
        selected ? 'bg-primary border-primary' : 'bg-white border-[#CECECE]'
      }`}>
        {selected && <div className="w-[8px] h-[8px] rounded-full bg-white" />}
      </div>
      <span className={`text-[15px] font-inter leading-snug ${
        selected ? 'text-text-main font-medium' : 'text-text-main'
      }`}>{label}</span>
    </button>
  )
}

function Checkbox({ checked, onClick, label }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-3 text-left w-full py-[7px]"
    >
      <div className={`w-[22px] h-[22px] rounded-full flex items-center justify-center flex-shrink-0 border-2 transition-colors ${
        checked ? 'bg-primary border-primary' : 'bg-white border-[#CECECE]'
      }`}>
        {checked && (
          <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
            <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        )}
      </div>
      <span className="text-[15px] font-inter text-text-main leading-snug">{label}</span>
    </button>
  )
}

function Section({ title, children }) {
  return (
    <div className="px-5 py-4">
      <p className="text-[16px] font-bold text-text-main font-inter mb-2">{title}</p>
      {children}
    </div>
  )
}

const deadlineOptions = ['Неважно', 'До 3 дней', 'До 7 дней']
const pricePresets = ['Любая', 'до 1 000 ₽', '1 000 — 2 000 ₽', 'от 2 000 ₽']
const ratingOptions = ['Любой', 'от 4.5', 'от 4.8', '5.0']

export function getActiveFilterCount(filters) {
  return [
    filters.deadline !== 'Неважно',
    filters.price !== 'Любая' || !!filters.priceMin || !!filters.priceMax,
    !!filters.includeWords,
    !!filters.excludeWords,
    filters.rating !== 'Любой',
  ].filter(Boolean).length
}

export default function FilterPanel({ filters, setFilters, onApply, serviceTabs, activeTabs, setActiveTabs }) {
  const activeCount = getActiveFilterCount(filters)

  function resetAll() {
    setFilters({
      type: 'Все',
      deadline: 'Неважно',
      priceMin: '',
      priceMax: '',
      price: 'Любая',
      includeWords: '',
      excludeWords: '',
      rating: 'Любой',
    })
  }

  const isPricePresetActive = (opt) =>
    filters.price === opt && !filters.priceMin && !filters.priceMax

  return (
    <div className="bg-white rounded-2xl overflow-hidden">
      {activeCount > 0 && (
        <div className="flex justify-end px-5 pt-4">
          <button
            onClick={resetAll}
            className="text-[13px] text-primary hover:opacity-70 transition-opacity font-inter font-medium"
          >
            Сбросить всё
          </button>
        </div>
      )}

      {/* Услуга — only in mobile filter modal when serviceTabs are passed */}
      {serviceTabs && (
        <Section title="Услуга">
          <div className="flex flex-wrap gap-2">
            {serviceTabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() =>
                  setActiveTabs((prev) =>
                    prev.includes(tab.value)
                      ? prev.filter((t) => t !== tab.value)
                      : [...prev, tab.value]
                  )
                }
                className={`h-9 px-4 rounded-btn text-[14px] font-inter transition-colors ${
                  activeTabs?.includes(tab.value)
                    ? 'bg-text-main text-white font-medium'
                    : 'bg-[#F3F3F3] text-text-muted hover:bg-[#E8E8E8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </Section>
      )}

      {/* Срок */}
      <Section title="Срок">
        {deadlineOptions.map((opt) => (
          <Radio
            key={opt}
            selected={filters.deadline === opt}
            onClick={() => setFilters((p) => ({ ...p, deadline: opt }))}
            label={opt}
          />
        ))}
      </Section>

      {/* Стоимость */}
      <Section title="Стоимость">
        <div className="flex gap-2 mb-3">
          <input
            type="number"
            placeholder="от"
            value={filters.priceMin}
            onChange={(e) =>
              setFilters((p) => ({ ...p, priceMin: e.target.value, price: 'Любая' }))
            }
            className="w-full h-11 px-3 rounded-xl border border-[#E8E8E8] text-[14px] font-inter text-text-main placeholder:text-placeholder focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <input
            type="number"
            placeholder="до"
            value={filters.priceMax}
            onChange={(e) =>
              setFilters((p) => ({ ...p, priceMax: e.target.value, price: 'Любая' }))
            }
            className="w-full h-11 px-3 rounded-xl border border-[#E8E8E8] text-[14px] font-inter text-text-main placeholder:text-placeholder focus:outline-none focus:border-primary transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>
        {pricePresets.map((opt) => (
          <Radio
            key={opt}
            selected={isPricePresetActive(opt)}
            onClick={() =>
              setFilters((p) => ({ ...p, price: opt, priceMin: '', priceMax: '' }))
            }
            label={opt}
          />
        ))}
      </Section>

      {/* Слова в описании */}
      <Section title="Слова в описании">
        <input
          type="text"
          placeholder="Например: срочно, гарантия"
          value={filters.includeWords}
          onChange={(e) => setFilters((p) => ({ ...p, includeWords: e.target.value }))}
          className="w-full h-11 px-3 rounded-xl border border-[#E8E8E8] text-[14px] font-inter text-text-main placeholder:text-placeholder focus:outline-none focus:border-primary transition-colors"
        />
      </Section>

      {/* Скрыть объявления со словами */}
      <Section title="Скрыть объявления со словами">
        <input
          type="text"
          placeholder="Например: дорого, медленно"
          value={filters.excludeWords}
          onChange={(e) => setFilters((p) => ({ ...p, excludeWords: e.target.value }))}
          className="w-full h-11 px-3 rounded-xl border border-[#E8E8E8] text-[14px] font-inter text-text-main placeholder:text-placeholder focus:outline-none focus:border-primary transition-colors"
        />
      </Section>

      {/* Рейтинг */}
      <Section title="Рейтинг">
        {ratingOptions.map((opt) => (
          <Radio
            key={opt}
            selected={filters.rating === opt}
            onClick={() => setFilters((p) => ({ ...p, rating: opt }))}
            label={opt}
          />
        ))}
      </Section>

    </div>
  )
}
