'use client'

import { useEffect, useState, useCallback, use } from 'react'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { AdminSidebar, AdminTopbar } from '../AdminSidebar'
import { Suspense } from 'react'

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

type Vote = {
  user_id: string
  voted_team: string
  app_users: { display_name: string; username: string }
}

type MatchWithVotes = Match & { votes: Vote[] }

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

function Toast({ msg, type, onClose }: { msg: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t) }, [onClose])
  return <div className={`toast ${type}`} style={{ bottom: '1.5rem' }}>{type === 'success' ? '✓ ' : '✕ '}{msg}</div>
}

function MatchesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const focusMatch = searchParams.get('focus') ? parseInt(searchParams.get('focus')!) : null

  const [matches, setMatches] = useState<MatchWithVotes[]>([])
  const [loading, setLoading] = useState(true)
  const [declaring, setDeclaring] = useState<number | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [adminUser, setAdminUser] = useState({ display_name: 'Admin', username: 'admin' })
  const [filter, setFilter] = useState<'all' | 'pending' | 'declared'>('all')

  const loadData = useCallback(async () => {
    const meRes = await fetch('/api/auth/me')
    if (!meRes.ok) { router.push('/login'); return }
    const me = await meRes.json()
    if (!me.is_admin) { router.push('/home'); return }
    setAdminUser({ display_name: me.display_name, username: me.username })

    const matchRes = await fetch('/api/matches')
    if (!matchRes.ok) { setLoading(false); return }
    const { matches: allMatches } = await matchRes.json()

    // Load votes for past/today matches only
    const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
    const enriched: MatchWithVotes[] = await Promise.all(
      allMatches.map(async (m: Match) => {
        if (m.match_date > todayIST) return { ...m, votes: [] }
        const vRes = await fetch(`/api/poll?match_no=${m.match_no}`)
        if (!vRes.ok) return { ...m, votes: [] }
        const { votes } = await vRes.json()
        return { ...m, votes }
      })
    )

    setMatches(enriched)
    setLoading(false)
  }, [router])

  useEffect(() => { loadData() }, [loadData])

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
  }

  async function declareWinner(matchNo: number, winner: string) {
    setDeclaring(matchNo)
    try {
      const res = await fetch('/api/admin/declare-winner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ match_no: matchNo, winner }),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || 'Failed', 'error'); return }
      setMatches(prev => prev.map(m => m.match_no === matchNo ? { ...m, winner } : m))
      showToast(`Winner declared: ${shortTeam(winner)} 🏆`, 'success')
    } catch {
      showToast('Network error', 'error')
    } finally {
      setDeclaring(null)
    }
  }

  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

  const filteredMatches = matches.filter(m => {
    const started = new Date() >= new Date(`${m.match_date}T${m.start_time}+05:30`)
    if (filter === 'pending') return started && !m.winner
    if (filter === 'declared') return !!m.winner
    return true
  })

  return (
    <div className="admin-shell">
      <AdminSidebar displayName="Admin" />
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <div className="admin-main">
        <AdminTopbar title="Declare Winners" displayName={adminUser.display_name} username={adminUser.username} />

        <div className="admin-content">
          {/* Filter tabs */}
          <div style={{ display: 'flex', gap: '.4rem', marginBottom: '1.25rem' }}>
            {(['all', 'pending', 'declared'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-ghost'}`}
                style={{ textTransform: 'capitalize' }}
              >
                {f === 'pending' ? '⏳ Pending' : f === 'declared' ? '🏆 Declared' : '📋 All'}
              </button>
            ))}
          </div>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: 'var(--c-primary)', borderColor: 'var(--c-border)', width: 36, height: 36, borderWidth: 3 }} />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '.75rem' }}>
              {filteredMatches.map(match => {
                const started = new Date() >= new Date(`${match.match_date}T${match.start_time}+05:30`)
                const isToday = match.match_date === todayIST
                const isFocused = focusMatch === match.match_no
                const homeVoters = match.votes?.filter(v => v.voted_team === match.home_team) ?? []
                const awayVoters = match.votes?.filter(v => v.voted_team === match.away_team) ?? []
                const drawVoters = match.votes?.filter(v => v.voted_team === 'Draw') ?? []
                const total = match.votes?.length ?? 0
                const dateStr = new Date(match.match_date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
                const startIST = new Date(`${match.match_date}T${match.start_time}+05:30`).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })

                return (
                  <div key={match.match_no} className="card" style={{ border: isFocused ? '2px solid var(--c-accent)' : '', boxShadow: isFocused ? '0 0 0 4px rgba(245,158,11,.15)' : '' }}>
                    <div className="card-header" style={{ justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '.9rem' }}>
                          <span>#{match.match_no} ·</span>
                          <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={20} height={20} className="team-logo" />
                          <span>{shortTeam(match.home_team)} vs</span>
                          <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={20} height={20} className="team-logo" />
                          <span>{shortTeam(match.away_team)}</span>
                        </div>
                        <div style={{ fontSize: '.72rem', color: 'var(--c-text-3)', marginTop: '2px' }}>
                          {dateStr} · {startIST} · {match.venue.split(',')[0]}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center', flexShrink: 0 }}>
                        {match.winner && <span className="winner-badge">🏆 {shortTeam(match.winner)}</span>}
                        {!match.winner && started && <span className="badge badge-closed">Awaiting Result</span>}
                        {!started && <span className="badge badge-upcoming">Not Started</span>}
                      </div>
                    </div>

                    <div className="card-body">
                      {/* Poll summary */}
                      <div style={{ display: 'flex', gap: '.75rem', marginBottom: '.75rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 120, background: 'var(--c-surface-2)', borderRadius: '.6rem', padding: '.5rem .75rem', border: '1px solid var(--c-border)' }}>
                          <div style={{ fontSize: '.65rem', color: 'var(--c-text-3)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={14} height={14} className="team-logo" />
                            {shortTeam(match.home_team)} (Home)
                          </div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{homeVoters.length}</div>
                          <div style={{ fontSize: '.68rem', color: 'var(--c-text-3)' }}>
                            {homeVoters.map(v => v.app_users?.display_name).join(', ') || '—'}
                          </div>
                        </div>
                        <div style={{ flex: 1, minWidth: 120, background: 'var(--c-surface-2)', borderRadius: '.6rem', padding: '.5rem .75rem', border: '1px solid var(--c-border)' }}>
                           <div style={{ fontSize: '.65rem', color: 'var(--c-text-3)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={14} height={14} className="team-logo" />
                            {shortTeam(match.away_team)} (Away)
                          </div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{awayVoters.length}</div>
                          <div style={{ fontSize: '.68rem', color: 'var(--c-text-3)' }}>
                            {awayVoters.map(v => v.app_users?.display_name).join(', ') || '—'}
                          </div>
                        </div>
                        <div style={{ flexBasis: 80, minWidth: 70, background: 'var(--c-surface-2)', borderRadius: '.6rem', padding: '.5rem .75rem', border: '1px solid var(--c-border)', textAlign: 'center' }}>
                          <div style={{ fontSize: '.65rem', color: 'var(--c-text-3)', marginBottom: '2px' }}>Total</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{total}</div>
                        </div>
                      </div>

                      {/* Declare winner buttons — only if match started */}
                      {started && (
                        <div>
                          <div style={{ fontSize: '.75rem', color: 'var(--c-text-3)', marginBottom: '.5rem', fontWeight: 600 }}>
                            {match.winner ? '✅ Winner declared — update below:' : '🏆 Declare Winner:'}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '.5rem' }}>
                            <button
                              id={`declare-home-${match.match_no}`}
                              className={`btn ${match.winner === match.home_team ? 'btn-accent' : 'btn-ghost'}`}
                              onClick={() => declareWinner(match.match_no, match.home_team)}
                              disabled={declaring === match.match_no}
                            >
                              {declaring === match.match_no ? <span className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : '🏆'}
                              {shortTeam(match.home_team)} Won
                              {match.winner === match.home_team && ' ✓'}
                            </button>
                            <button
                              id={`declare-draw-${match.match_no}`}
                              className={`btn ${match.winner === 'Draw' ? 'btn-accent' : 'btn-ghost'}`}
                              onClick={() => declareWinner(match.match_no, 'Draw')}
                              disabled={declaring === match.match_no}
                            >
                              🤝 Draw
                              {match.winner === 'Draw' && ' ✓'}
                            </button>
                            <button
                              id={`declare-away-${match.match_no}`}
                              className={`btn ${match.winner === match.away_team ? 'btn-accent' : 'btn-ghost'}`}
                              onClick={() => declareWinner(match.match_no, match.away_team)}
                              disabled={declaring === match.match_no}
                            >
                              {declaring === match.match_no ? <span className="loading-spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : '🏆'}
                              {shortTeam(match.away_team)} Won
                              {match.winner === match.away_team && ' ✓'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}

              {filteredMatches.length === 0 && (
                <div className="empty-state">
                  <div style={{ fontSize: '2.5rem' }}>🏟️</div>
                  <p style={{ marginTop: '.5rem' }}>No matches match this filter</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdminMatchesPage() {
  return (
    <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}><div className="loading-spinner" /></div>}>
      <MatchesContent />
    </Suspense>
  )
}
