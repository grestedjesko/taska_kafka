'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import AuthModal from './AuthModal'
import Avatar from './Avatar'

function BackArrow() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5" />
      <path d="M12 19l-7-7 7-7" />
    </svg>
  )
}

function UserAvatar({ user, size = 36 }) {
  return <Avatar src={user.avatarUrl} name={user.name || user.email} size={size} />
}

function ListIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  )
}

export default function Header({ variant = 'default', compact = false, maxWidth = '1400px' }) {
  const [authOpen, setAuthOpen] = useState(false)
  const { user, loading } = useAuth()

  return (
    <>
      <header className="w-full pt-4">
        <div
          className={`mx-auto px-4 sm:px-8 ${compact ? 'h-12' : 'h-16'} flex items-center justify-between`}
          style={{ maxWidth }}
        >
          {variant === 'listing' ? (
            <Link href="/" className="flex items-center gap-2 text-text-main hover:text-text-muted transition-colors">
              <BackArrow />
              <span className="font-inter text-[16px] font-medium hidden sm:inline">Назад</span>
            </Link>
          ) : (
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-btn bg-primary flex-shrink-0" />
              <span className="font-inter text-[22px] font-semibold text-text-main">Таска</span>
            </Link>
          )}

          <div className="flex items-center gap-4">
            {variant === 'default' && !loading && user && user.role === 'admin' && (
              <Link
                href="/admin"
                className="hidden sm:flex items-center gap-2 text-[14px] font-medium text-text-muted font-inter hover:text-text-main transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                </svg>
                Панель управления
              </Link>
            )}

            {variant === 'default' && !loading && user && user.role === 'designer' && (
              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-2 text-[14px] font-medium text-text-muted font-inter hover:text-text-main transition-colors"
              >
                <ListIcon />
                Мои объявления
              </Link>
            )}

            {(!user || user.role === 'designer') && (
              <Link
                href="/profile/listing/new"
                className="hidden sm:flex items-center gap-2 text-[14px] font-medium text-text-muted font-inter whitespace-nowrap hover:text-text-main transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Разместить объявление
              </Link>
            )}

            {variant === 'default' && !loading && (
              <>
                {user ? (
                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 h-10 px-3 rounded-btn hover:bg-[#F0F0F0] transition-colors"
                  >
                    <UserAvatar user={user} size={32} />
                    <span className="font-inter text-[14px] font-medium text-text-main hidden sm:inline max-w-[120px] truncate">
                      {user.name || user.email.split('@')[0]}
                    </span>
                  </Link>
                ) : (
                  <button
                    onClick={() => setAuthOpen(true)}
                    className="flex items-center justify-center h-10 px-6 rounded-btn bg-primary text-[14px] font-medium text-white font-inter hover:bg-blue-600 transition-colors"
                  >
                    Войти
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  )
}
