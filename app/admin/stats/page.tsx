'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AdminSidebar, AdminTopbar } from '../AdminSidebar'

type Stat = {
  id: string
  display_name: string
  username: string
  correct: number
  polled: number
  total_declared: number
}

export default function AdminStatsPage() {
  const router = useRouter()
  const [stats, setStats] = useState<Stat[]>([])
  const [totalDeclared, setTotalDeclared] = useState(0)
  const [loading, setLoading] = useState(true)
  const [adminUser, setAdminUser] = useState({ display_name: 'Admin', username: 'admin' })
  const [sortBy, setSortBy] = useState<'correct' | 'polled' | 'name'>('correct')

  const loadStats = useCallback(async () => {
    const meRes = await fetch('/api/auth/me')
    if (!meRes.ok) { router.push('/login'); return }
    const me = await meRes.json()
    if (!me.is_admin) { router.push('/home'); return }
    setAdminUser({ display_name: me.display_name, username: me.username })

    const res = await fetch('/api/admin/stats')
    if (res.ok) {
      const { stats: s, total_declared } = await res.json()
      setStats(s)
      setTotalDeclared(total_declared)
    }
    setLoading(false)
  }, [router])

  useEffect(() => { loadStats() }, [loadStats])

  const sorted = [...stats].sort((a, b) => {
    if (sortBy === 'correct') return b.correct - a.correct || b.polled - a.polled
    if (sortBy === 'polled') return b.polled - a.polled
    return a.display_name.localeCompare(b.display_name)
  })

  function getMedal(index: number) {
    if (index === 0) return '🥇'
    if (index === 1) return '🥈'
    if (index === 2) return '🥉'
    return `#${index + 1}`
  }

  function getAccuracyColor(correct: number, polled: number) {
    if (polled === 0) return 'var(--c-text-3)'
    const pct = correct / polled
    if (pct >= 0.7) return '#10b981'
    if (pct >= 0.5) return '#f59e0b'
    return '#ef4444'
  }

  return (
    <div className="admin-shell">
      <AdminSidebar displayName="Admin" />

      <div className="admin-main">
        <AdminTopbar title="User Stats" displayName={adminUser.display_name} username={adminUser.username} />

        <div className="admin-content">
          {/* Summary */}
          <div style={{ background: 'linear-gradient(135deg,#1a1f36,#0f172a)', borderRadius: '1rem', padding: '1.25rem', marginBottom: '1.5rem', color: '#fff' }}>
            <div style={{ fontSize: '.75rem', opacity: .6, marginBottom: '.25rem' }}>Matches with Declared Winner</div>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{totalDeclared}</div>
            <div style={{ fontSize: '.75rem', opacity: .5, marginTop: '.25rem' }}>IPL T20 2026 Season</div>
          </div>

          {/* Sort tabs */}
          <div style={{ display: 'flex', gap: '.4rem', marginBottom: '1rem' }}>
            <span style={{ fontSize: '.75rem', color: 'var(--c-text-3)', alignSelf: 'center', marginRight: '.25rem' }}>Sort:</span>
            {([['correct', 'Correct'], ['polled', 'Most Voted'], ['name', 'Name']] as const).map(([key, label]) => (
              <button key={key} className={`btn btn-sm ${sortBy === key ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setSortBy(key)}>
                {label}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: 'var(--c-primary)', borderColor: 'var(--c-border)', width: 36, height: 36, borderWidth: 3 }} />
            </div>
          ) : sorted.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2.5rem' }}>📊</div>
              <p style={{ marginTop: '.5rem' }}>No stats yet — create users and declare winners</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
              {sorted.map((stat, i) => {
                const accuracy = stat.polled > 0 ? Math.round(stat.correct / stat.polled * 100) : 0
                const correctPct = totalDeclared > 0 ? stat.correct / totalDeclared * 100 : 0

                return (
                  <div key={stat.id} className="card" style={{ padding: '1rem 1.25rem', border: i === 0 && sortBy === 'correct' ? '1px solid rgba(245,158,11,.4)' : '' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      {/* Rank */}
                      <div style={{
                        width: 38, height: 38, borderRadius: '.6rem', flexShrink: 0,
                        background: i === 0 ? 'linear-gradient(135deg,#f59e0b,#f97316)' : i === 1 ? 'linear-gradient(135deg,#94a3b8,#64748b)' : i === 2 ? 'linear-gradient(135deg,#b45309,#92400e)' : 'var(--c-surface-2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: i < 3 ? '1.2rem' : '.75rem', fontWeight: 700, color: i >= 3 ? 'var(--c-text-3)' : '#fff',
                        border: i >= 3 ? '1px solid var(--c-border)' : ''
                      }}>
                        {getMedal(i)}
                      </div>

                      {/* Name & username */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{stat.display_name}</div>
                        <div style={{ fontSize: '.72rem', color: 'var(--c-text-3)' }}>@{stat.username}</div>
                      </div>

                      {/* Score */}
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: '1.1rem', fontWeight: 800, color: getAccuracyColor(stat.correct, stat.polled) }}>
                          {stat.correct}/{totalDeclared}
                        </div>
                        <div style={{ fontSize: '.68rem', color: 'var(--c-text-3)' }}>
                          {stat.polled} polled · {accuracy}% acc
                        </div>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div style={{ marginTop: '.75rem' }}>
                      <div className="poll-result-bar-bg">
                        <div
                          className="poll-result-bar-fill"
                          style={{
                            width: `${correctPct}%`,
                            background: i === 0 ? 'linear-gradient(90deg,#f59e0b,#f97316)' : 'linear-gradient(90deg,var(--c-primary),#7c3aed)'
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.65rem', color: 'var(--c-text-3)', marginTop: '3px' }}>
                        <span>Correct predictions</span>
                        <span>{stat.correct} / {totalDeclared} matches</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
