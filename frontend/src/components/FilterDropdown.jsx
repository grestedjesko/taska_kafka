'use client'

import { useState, useRef, useEffect } from 'react'

function ChevronDown() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ml-1">
      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}

export default function FilterDropdown({ filter, value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const isActive = value !== filter.options[0]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center h-9 px-4 rounded-btn text-[14px] font-inter transition-colors ${
          isActive
            ? 'bg-text-main text-white'
            : 'bg-white text-text-muted hover:bg-[#EBEBEB]'
        }`}
      >
        {isActive ? `${filter.label}: ${value}` : filter.label}
        <ChevronDown />
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-2 bg-white rounded-btn shadow-lg z-30 min-w-[180px] overflow-hidden">
          {filter.options.map((opt) => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false) }}
              className={`w-full text-left px-4 py-2.5 text-[14px] font-inter transition-colors flex items-center justify-between ${
                value === opt
                  ? 'text-primary font-medium bg-[#F5F7FF]'
                  : 'text-text-main hover:bg-[#F5F5F5]'
              }`}
            >
              {opt}
              {value === opt && (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="ml-2 flex-shrink-0">
                  <path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
