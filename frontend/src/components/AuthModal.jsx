'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import CustomTelegramButton from './CustomTelegramButton'

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  )
}

function YandexIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#FC3F1D" />
      <path d="M13.63 18.2h-1.88V7.98h-.78c-1.6 0-2.44.82-2.44 2.03 0 1.4.56 2.06 1.72 2.86l.96.66-2.8 4.67H6.4l2.5-4.17c-1.4-1.04-2.2-2.1-2.2-3.84 0-2.28 1.56-3.8 4.34-3.8h2.58v11.81z" fill="white" />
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

function OTPInput({ value, onChange, onComplete, error, disabled }) {
  const handleChange = (index, char) => {
    if (!/^\d?$/.test(char)) return

    const arr = value.split('')
    while (arr.length < 6) arr.push('')
    arr[index] = char
    const next = arr.join('').slice(0, 6)
    onChange(next)

    if (char && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus()
    }
    if (next.length === 6 && !arr.includes('')) {
      onComplete?.(next)
    }
  }

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !value[index] && index > 0) {
      document.getElementById(`otp-${index - 1}`)?.focus()
    }
  }

  const handlePaste = (e) => {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (pasted) {
      onChange(pasted)
      if (pasted.length === 6) onComplete?.(pasted)
      const focusIdx = Math.min(pasted.length, 5)
      document.getElementById(`otp-${focusIdx}`)?.focus()
    }
  }

  return (
    <div className="flex gap-2.5 sm:gap-3 justify-center">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          id={`otp-${i}`}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          className={`w-12 h-14 sm:w-14 sm:h-16 text-center text-2xl font-semibold font-inter rounded-btn border-2 bg-[#F7F7F7] text-text-main outline-none transition-colors disabled:opacity-50 ${
            error ? 'border-red-400' : 'border-transparent focus:border-primary'
          }`}
        />
      ))}
    </div>
  )
}

export default function AuthModal({ isOpen, onClose }) {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email') // 'email' | 'code'
  const [selectedRole, setSelectedRole] = useState('designer')
  const [error, setError] = useState(null)
  const [isLoadingEmail, setIsLoadingEmail] = useState(false)
  const [isLoadingYandex, setIsLoadingYandex] = useState(false)
  const [isLoadingTelegram, setIsLoadingTelegram] = useState(false)

  const anyLoading = isLoadingEmail || isLoadingYandex || isLoadingTelegram

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') handleClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen])

  const handleClose = useCallback(() => {
    onClose()
    setTimeout(() => {
      setEmail('')
      setCode('')
      setStep('email')
      setSelectedRole('designer')
      setError(null)
    }, 200)
  }, [onClose])

  const handleEmailSubmit = async () => {
    if (!email) { setError('Введите email адрес'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Введите корректный email адрес'); return }

    setIsLoadingEmail(true)
    setError(null)

    try {
      const res = await fetch('/api/auth/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (data.dev_code) {
        setError(`[DEV] Код: ${data.dev_code}`)
      }
      setStep('code')
    } catch (err) {
      setError(err.message || 'Не удалось отправить код')
    } finally {
      setIsLoadingEmail(false)
    }
  }

  const handleVerifyCode = async (codeToVerify) => {
    const final = codeToVerify || code
    if (!final || final.length < 6) { setError('Введите 6-значный код из письма'); return }

    setIsLoadingEmail(true)
    setError(null)

    try {
      const res = await fetch('/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: final, role: selectedRole }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      login(data.user)
      handleClose()
    } catch (err) {
      setError(err.message || 'Неверный код или срок действия истёк')
    } finally {
      setIsLoadingEmail(false)
    }
  }

  const handleYandexLogin = async () => {
    setIsLoadingYandex(true)
    setError(null)
    try {
      window.location.href = '/api/auth/yandex'
    } catch (err) {
      setError(err.message || 'Не удалось авторизоваться через Яндекс')
      setIsLoadingYandex(false)
    }
  }

  const handleTelegramAuth = async (widgetData) => {
    setIsLoadingTelegram(true)
    setError(null)

    try {
      const res = await fetch('/api/auth/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(widgetData),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      login(data.user)
      handleClose()
    } catch (err) {
      setError(err.message || 'Не удалось авторизоваться через Telegram')
    } finally {
      setIsLoadingTelegram(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !anyLoading) {
      if (step === 'email' && email) handleEmailSubmit()
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex animate-fadeIn bg-gradient-to-br from-[#5b8cff] via-[#3557CD] to-[#3557CD] lg:bg-none lg:bg-white">
      {/* Left side — gradient panel (hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden rounded-[20px] m-3">
        <div className="absolute inset-0 bg-gradient-to-br from-[#5b8cff] via-[#3557CD] to-[#3557CD]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="relative z-10 flex flex-col justify-end p-10 pb-12">
          <p className="text-white/70 text-[14px] font-inter mb-3">Доступно после регистрации</p>
          <h2 className="text-white text-[28px] sm:text-[32px] font-bold font-inter leading-tight">
            {selectedRole === 'customer'
              ? 'Публикация заданий, поиск исполнителей и управление проектами'
              : 'Публикация объявлений, прямое общение с клиентами и управление портфолио'}
          </h2>
        </div>
      </div>

      {/* Right side — login form */}
      <div className="w-full lg:w-1/2 flex flex-col items-center justify-center relative overflow-y-auto">
        <div className="lg:hidden absolute inset-x-0 top-0 bottom-0 flex flex-col">
          <div className="flex-1 min-h-[60px]" />
          <div className="bg-white rounded-t-[24px] flex-shrink-0" style={{ minHeight: 'calc(100% - 60px)' }} />
        </div>

        <button
          onClick={handleClose}
          className="absolute top-3 right-3 lg:top-5 lg:right-5 w-9 h-9 flex items-center justify-center rounded-full bg-white/20 lg:bg-[#F3F3F3] text-white lg:text-text-muted hover:bg-white/30 lg:hover:bg-[#E8E8E8] transition-colors z-10"
        >
          <CloseIcon />
        </button>

        <div className="relative z-[1] w-full sm:max-w-[420px] px-6 sm:px-6 lg:px-8 py-6 lg:py-12">
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-btn bg-primary flex-shrink-0" />
            <span className="font-inter text-[19px] font-semibold text-text-main">Таска</span>
          </div>

          {step === 'email' && (
            <div className="relative flex mb-7 p-1 bg-[#F0F0F0] rounded-btn overflow-hidden">
              {/* sliding pill */}
              <div
                className="absolute bg-primary rounded-[13px] shadow-sm pointer-events-none"
                style={{
                  top: '4px',
                  bottom: '4px',
                  left: '4px',
                  width: 'calc(50% - 4px)',
                  transition: 'transform 0.38s cubic-bezier(0.34, 1.4, 0.64, 1)',
                  transform: selectedRole === 'customer' ? 'translateX(100%)' : 'translateX(0)',
                }}
              />
              <button
                type="button"
                onClick={() => setSelectedRole('designer')}
                className={`relative z-10 flex-1 h-10 text-[14px] font-semibold font-inter transition-colors duration-300 ${
                  selectedRole === 'designer' ? 'text-white' : 'text-text-muted hover:text-text-main'
                }`}
              >
                Я дизайнер
              </button>
              <button
                type="button"
                onClick={() => setSelectedRole('customer')}
                className={`relative z-10 flex-1 h-10 text-[14px] font-semibold font-inter transition-colors duration-300 ${
                  selectedRole === 'customer' ? 'text-white' : 'text-text-muted hover:text-text-main'
                }`}
              >
                Я заказчик
              </button>
            </div>
          )}

          <h2 className="font-inter text-[28px] sm:text-[32px] font-bold text-text-main mb-8">
            {step === 'email' ? 'Вход' : 'Введите код'}
          </h2>

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 rounded-btn p-3">
              <p className="text-red-600 text-[13px] text-center font-inter">{error}</p>
            </div>
          )}

          {step === 'email' ? (
            <>
              <div className="mb-4">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-text-muted">
                    <MailIcon />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(null) }}
                    onKeyDown={handleKeyDown}
                    placeholder="Email"
                    disabled={anyLoading}
                    autoFocus
                    className="w-full h-[52px] pl-12 pr-4 bg-[#F7F7F7] border border-transparent rounded-btn text-text-main text-[15px] font-inter placeholder:text-placeholder outline-none focus:border-primary/40 transition-colors disabled:opacity-50"
                  />
                </div>
              </div>

              <button
                onClick={handleEmailSubmit}
                disabled={anyLoading || !email}
                className="w-full h-[52px] rounded-btn bg-primary text-white text-[15px] font-semibold font-inter hover:bg-primary/90 transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed mb-5"
              >
                {isLoadingEmail ? (
                  <span className="flex items-center justify-center gap-2"><Spinner />Отправка...</span>
                ) : (
                  'Получить код для входа'
                )}
              </button>

              <div className="relative mb-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#EBEBEB]" />
                </div>
                <div className="relative flex justify-center">
                  <span className="px-3 bg-white text-text-muted text-[13px] font-inter">или</span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handleYandexLogin}
                  disabled={anyLoading}
                  className="w-full h-[52px] bg-white hover:bg-[#F5F5F5] border border-card-border text-text-main px-6 rounded-btn font-inter font-medium text-[15px] transition-all duration-150 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                >
                  {isLoadingYandex ? (
                    <><Spinner /><span>Загрузка...</span></>
                  ) : (
                    <><YandexIcon /><span>Войти через Яндекс</span></>
                  )}
                </button>

                <CustomTelegramButton
                  onAuth={handleTelegramAuth}
                  onError={(msg) => setError(msg)}
                  disabled={anyLoading}
                />
              </div>

              <p className="mt-6 text-text-muted text-[12px] text-center leading-relaxed font-inter">
                Нажимая на кнопку, вы соглашаетесь с{' '}
                <a href="/terms" className="text-text-main underline underline-offset-2 hover:text-primary transition-colors">офертой</a>{' '}
                и{' '}
                <a href="/privacy" className="text-text-main underline underline-offset-2 hover:text-primary transition-colors">политикой конфиденциальности</a>
              </p>
            </>
          ) : (
            <div className="space-y-5">
              <div className="text-center space-y-1.5">
                <p className="text-text-muted text-[15px] font-inter">
                  Код отправлен на <span className="text-text-main font-medium">{email}</span>
                </p>
                <p className="text-text-muted/70 text-[13px] font-inter">Если нет письма — проверьте папку «Спам»</p>
              </div>

              <div className="py-2">
                <OTPInput
                  value={code}
                  onChange={(v) => { setCode(v); setError(null) }}
                  onComplete={handleVerifyCode}
                  error={!!error}
                  disabled={isLoadingEmail}
                />
              </div>

              {isLoadingEmail && (
                <div className="flex items-center justify-center gap-2 text-text-muted">
                  <Spinner />
                  <span className="text-[13px] font-inter">Проверка кода...</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => { setStep('email'); setCode(''); setError(null) }}
                  className="text-text-muted text-[14px] font-inter hover:text-text-main transition-colors"
                >
                  Назад
                </button>
                <button
                  onClick={handleEmailSubmit}
                  disabled={isLoadingEmail}
                  className="text-primary text-[14px] font-inter font-medium hover:text-primary/80 transition-colors disabled:opacity-50"
                >
                  Отправить повторно
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
