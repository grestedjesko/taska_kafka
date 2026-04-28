'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

const ROLE_LABELS = { designer: 'Дизайнер', customer: 'Заказчик', admin: 'Админ' }
const ROLE_COLORS = {
  designer: 'bg-blue-50 text-blue-700 border-blue-200',
  customer: 'bg-purple-50 text-purple-700 border-purple-200',
  admin: 'bg-orange-50 text-orange-700 border-orange-200',
}

function RoleBadge({ role }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium ${ROLE_COLORS[role] || 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {ROLE_LABELS[role] || role}
    </span>
  )
}

function BannedBadge({ banned }) {
  if (!banned) return null
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium bg-red-50 text-red-600 border-red-200">
      Заблокирован
    </span>
  )
}

export default function AdminUsers() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(null)
  const [toast, setToast] = useState(null)
  const [search, setSearch] = useState(searchParams.get('search') || '')

  const role = searchParams.get('role') || ''
  const isBanned = searchParams.get('is_banned') || ''

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (role) params.set('role', role)
      if (isBanned !== '') params.set('is_banned', isBanned)
      if (search) params.set('search', search)
      params.set('limit', '100')
      const res = await fetch(`/api/admin/users?${params}`)
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
      }
    } finally {
      setLoading(false)
    }
  }, [role, isBanned, search])

  useEffect(() => { load() }, [load])

  const setFilter = (key, value) => {
    const p = new URLSearchParams(searchParams.toString())
    if (value) p.set(key, value); else p.delete(key)
    router.push(`/admin/users?${p}`)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setFilter('search', search)
  }

  const handleBanToggle = async (userId, currentBanned) => {
    const action = currentBanned ? 'unban' : 'ban'
    setActionLoading(`${action}-${userId}`)
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (res.ok) {
        const data = await res.json()
        setUsers(prev => prev.map(u => u.id === userId ? data.user : u))
        showToast(action === 'ban' ? 'Пользователь заблокирован' : 'Пользователь разблокирован')
      } else {
        const d = await res.json()
        showToast(d.error || 'Ошибка', 'error')
      }
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="p-8">
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg text-white text-[14px] font-medium transition-all ${toast.type === 'error' ? 'bg-red-500' : 'bg-green-500'}`}>
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[24px] font-bold text-text-main font-inter">Пользователи</h1>
        <span className="text-[13px] text-text-muted">{users.length} записей</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        {/* Role filter */}
        <div className="flex gap-2">
          {['', 'designer', 'customer', 'admin'].map(r => (
            <button
              key={r}
              onClick={() => setFilter('role', r)}
              className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
                role === r
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-text-muted border-[#EBEBEB] hover:border-primary/50'
              }`}
            >
              {r ? ROLE_LABELS[r] : 'Все роли'}
            </button>
          ))}
        </div>

        {/* Banned filter */}
        <button
          onClick={() => setFilter('is_banned', isBanned === 'true' ? '' : 'true')}
          className={`px-3 py-1.5 rounded-lg text-[13px] font-medium border transition-colors ${
            isBanned === 'true'
              ? 'bg-red-500 text-white border-red-500'
              : 'bg-white text-text-muted border-[#EBEBEB] hover:border-red-300'
          }`}
        >
          Только заблокированные
        </button>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 ml-auto">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Поиск по email, имени…"
            className="h-9 px-3 rounded-lg border border-[#EBEBEB] text-[13px] focus:outline-none focus:ring-2 focus:ring-primary/30 w-52"
          />
          <button type="submit" className="h-9 px-4 rounded-lg bg-primary text-white text-[13px] font-medium hover:bg-blue-600 transition-colors">
            Найти
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-text-muted text-[14px]">Загрузка…</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-text-muted text-[14px]">Пользователей нет</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="border-b border-[#EBEBEB] bg-[#FAFAFA]">
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">ID</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Пользователь</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Email</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Роль</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Статус</th>
                  <th className="text-left px-4 py-3 text-[12px] font-semibold text-text-muted">Регистрация</th>
                  <th className="text-right px-4 py-3 text-[12px] font-semibold text-text-muted">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-4 py-3 text-[13px] text-text-muted font-mono">#{u.id}</td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/users/${u.id}`} className="flex items-center gap-2.5 group">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-[12px] font-bold text-primary flex-shrink-0">
                          {(u.name || u.username || u.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-[13px] font-medium text-text-main group-hover:text-primary transition-colors">{u.name || u.username}</p>
                          {u.telegram && <p className="text-[11px] text-text-muted">{u.telegram}</p>}
                        </div>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-[13px] text-text-muted">{u.email}</td>
                    <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                    <td className="px-4 py-3">
                      {u.is_banned
                        ? <BannedBadge banned />
                        : <span className="text-[12px] text-green-600">Активен</span>
                      }
                    </td>
                    <td className="px-4 py-3 text-[12px] text-text-muted">{new Date(u.created_at).toLocaleDateString('ru')}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="px-3 py-1.5 rounded-lg text-[12px] font-medium border bg-[#F7F7F8] text-text-muted border-[#EBEBEB] hover:border-primary/50 hover:text-primary transition-colors"
                        >
                          Подробнее
                        </Link>
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => handleBanToggle(u.id, u.is_banned)}
                            disabled={!!actionLoading}
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors disabled:opacity-50 ${
                              u.is_banned
                                ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
                                : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                            }`}
                          >
                            {u.is_banned ? 'Разблокировать' : 'Заблокировать'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
