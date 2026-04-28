'use client'

import { useEffect, useState } from 'react'

function TelegramIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" fill="#29A9EA"/>
    </svg>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

export default function CustomTelegramButton({ onAuth, onError, disabled = false }) {
  const [isLoading, setIsLoading] = useState(false)
  const [scriptLoaded, setScriptLoaded] = useState(false)

  useEffect(() => {
    if (window.TelegramLogin) {
      setScriptLoaded(true)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://telegram.org/js/telegram-widget.js?22'
    script.async = true

    script.onload = () => {
      const checkLogin = setInterval(() => {
        if (window.Telegram?.Login) {
          window.TelegramLogin = window.Telegram.Login
          setScriptLoaded(true)
          clearInterval(checkLogin)
        }
      }, 100)
      setTimeout(() => clearInterval(checkLogin), 5000)
    }

    script.onerror = () => {
      onError?.('Не удалось загрузить скрипт Telegram')
    }

    document.body.appendChild(script)
  }, [onError])

  const handleClick = () => {
    if (!window.TelegramLogin) {
      onError?.('Telegram авторизация недоступна')
      return
    }

    setIsLoading(true)

    const botId = process.env.NEXT_PUBLIC_TELEGRAM_BOT_ID || '8516455217'

    window.TelegramLogin.auth(
      { bot_id: botId, request_access: true, lang: 'ru' },
      (data) => {
        setIsLoading(false)
        if (!data) {
          onError?.('Авторизация через Telegram отменена')
          return
        }
        onAuth(data)
      }
    )
  }

  return (
    <button
      onClick={handleClick}
      disabled={disabled || isLoading || !scriptLoaded}
      className="w-full h-[52px] bg-white hover:bg-[#F5F5F5] border border-card-border text-text-main px-6 rounded-btn font-inter font-medium text-[15px] transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
    >
      {isLoading ? (
        <>
          <Spinner />
          <span>Загрузка...</span>
        </>
      ) : (
        <>
          <TelegramIcon />
          <span>Войти через Telegram</span>
        </>
      )}
    </button>
  )
}
