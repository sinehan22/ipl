'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AdminSidebar, AdminTopbar } from './AdminSidebar'

type Match = {
  match_no: number
  match_date: string
  match_day: string
  start_time: string
  home_team: string
  away_team: string
  venue: string
  winner: string | null
}

type Stats = {
  id: string
  display_name: string
  username: string
  correct: number
  polled: number
  total_declared: number
}

function shortTeam(name: string) {
  const MAP: Record<string, string> = {
    'Royal Challengers Bengaluru': 'RCB', 'Kolkata Knight Riders': 'KKR',
    'Sunrisers Hyderabad': 'SRH', 'Rajasthan Royals': 'RR',
    'Delhi Capitals': 'DC', 'Lucknow Super Giants': 'LSG',
    'Chennai Super Kings': 'CSK', 'Mumbai Indians': 'MI',
    'Punjab Kings': 'PBKS', 'Gujarat Titans': 'GT',
  }
  return MAP[name] || name.split(' ').map((w: string) => w[0]).join('')
}

function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
  return (
    <div className="card" style={{ padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <div style={{ width: 44, height: 44, borderRadius: '.75rem', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: '.75rem', color: 'var(--c-text-3)', marginTop: '.15rem' }}>{label}</div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const router = useRouter()
  const [matches, setMatches] = useState<Match[]>([])
  const [stats, setStats] = useState<Stats[]>([])
  const [loading, setLoading] = useState(true)
  const [adminUser, setAdminUser] = useState({ display_name: 'Admin', username: 'admin' })

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch('/api/auth/me')
      if (!meRes.ok) { router.push('/login'); return }
      const me = await meRes.json()
      if (!me.is_admin) { router.push('/home'); return }
      setAdminUser({ display_name: me.display_name, username: me.username })

      const [matchRes, statsRes] = await Promise.all([
        fetch('/api/matches'),
        fetch('/api/admin/stats'),
      ])
      if (matchRes.ok) {
        const { matches: m } = await matchRes.json()
        setMatches(m)
      }
      if (statsRes.ok) {
        const { stats: s } = await statsRes.json()
        setStats(s)
      }
    } catch {}
    finally { setLoading(false) }
  }, [router])

  useEffect(() => { loadData() }, [loadData])

  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const todayMatches = matches.filter(m => m.match_date === todayIST)
  const completedMatches = matches.filter(m => m.winner)
  const pendingWinners = matches.filter(m => {
    const start = new Date(`${m.match_date}T${m.start_time}+05:30`)
    return !m.winner && new Date() >= start
  })

  return (
    <div className="admin-shell">
      <AdminSidebar displayName="Admin" />

      <div className="admin-main">
        <AdminTopbar title="Dashboard" displayName={adminUser.display_name} username={adminUser.username} />

        <div className="admin-content">
          {/* Mobile nav items */}
          <div style={{ display: 'flex', gap: '.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <Link href="/admin/users" className="btn btn-ghost btn-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
              Manage Users
            </Link>
            <Link href="/admin/matches" className="btn btn-ghost btn-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              Declare Winners
            </Link>
            <Link href="/admin/stats" className="btn btn-ghost btn-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
              User Stats
            </Link>
          </div>

          {/* Stat cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <StatCard label="Today's Matches" value={todayMatches.length} icon="🏏" color="rgba(26,86,219,.15)" />
            <StatCard label="Winners Declared" value={completedMatches.length} icon="🏆" color="rgba(245,158,11,.15)" />
            <StatCard label="Pending Results" value={pendingWinners.length} icon="⏳" color="rgba(239,68,68,.15)" />
            <StatCard label="Total Players" value={stats.length} icon="👥" color="rgba(16,185,129,.15)" />
          </div>

          {/* Pending winner declarations */}
          {pendingWinners.length > 0 && (
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ marginBottom: '.75rem', display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                <span style={{ color: '#ef4444' }}>⏳</span> Pending Result Declaration
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                {pendingWinners.map(m => (
                  <div key={m.match_no} className="card" style={{ padding: '.75rem 1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.5rem' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '.9rem' }}>
                        {shortTeam(m.home_team)} vs {shortTeam(m.away_team)}
                      </div>
                      <div style={{ fontSize: '.72rem', color: 'var(--c-text-3)' }}>Match #{m.match_no}</div>
                    </div>
                    <Link href={`/admin/matches?focus=${m.match_no}`} className="btn btn-accent btn-sm">
                      Declare
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top scorers */}
          {stats.length > 0 && (
            <div>
              <h3 style={{ marginBottom: '.75rem' }}>🏅 Top Predictors</h3>
              <div className="card">
                <div className="desktop-table">
                  <table className="stats-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Name</th>
                      <th>Correct</th>
                      <th>Polled</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...stats].sort((a, b) => b.correct - a.correct).slice(0, 5).map((s, i) => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 700, color: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#b45309' : 'var(--c-text-3)' }}>
                          {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                        </td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                            <div className="avatar">{s.display_name.charAt(0).toUpperCase()}</div>
                            {s.display_name}
                          </div>
                        </td>
                        <td style={{ fontWeight: 700, color: 'var(--c-success)' }}>{s.correct}</td>
                        <td style={{ color: 'var(--c-text-3)' }}>{s.polled}</td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>

                {/* Mobile Cards View */}
                <div className="mobile-cards">
                  {[...stats].sort((a, b) => b.correct - a.correct).slice(0, 5).map((s, i) => (
                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', padding: '1rem', borderTop: i === 0 ? 'none' : '1px solid var(--c-border)' }}>
                      <div style={{ width: 30, fontSize: '.9rem', fontWeight: 700, color: i === 0 ? '#f59e0b' : i === 1 ? '#94a3b8' : i === 2 ? '#b45309' : 'var(--c-text-3)' }}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem', flex: 1, minWidth: 0 }}>
                        <div className="avatar" style={{ width: 32, height: 32, fontSize: '.9rem' }}>{s.display_name.charAt(0).toUpperCase()}</div>
                        <div style={{ fontWeight: 600, fontSize: '.9rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {s.display_name}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, color: 'var(--c-success)', fontSize: '1rem' }}>{s.correct} <span style={{ fontSize: '.7rem', color: 'var(--c-text-3)', fontWeight: 500 }}>correct</span></div>
                        <div style={{ color: 'var(--c-text-3)', fontSize: '.7rem' }}>{s.polled} polled</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
