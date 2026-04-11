'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { InstallButton } from '../components/InstallButton'

/* ─── Types ───────────────────────────────────────────────── */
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
  voted_at: string
  app_users: { display_name: string; username: string }
}

type MatchWithVotes = Match & { votes: Vote[]; myVote: string | null }

/* ─── Team Short Names ────────────────────────────────────── */
function shortTeam(name: string) {
  const MAP: Record<string, string> = {
    'Royal Challengers Bengaluru': 'RCB',
    'Kolkata Knight Riders': 'KKR',
    'Sunrisers Hyderabad': 'SRH',
    'Rajasthan Royals': 'RR',
    'Delhi Capitals': 'DC',
    'Lucknow Super Giants': 'LSG',
    'Chennai Super Kings': 'CSK',
    'Mumbai Indians': 'MI',
    'Punjab Kings': 'PBKS',
    'Gujarat Titans': 'GT',
  }
  return MAP[name] || name.split(' ').map(w => w[0]).join('')
}

/* ─── Poll Status Logic ───────────────────────────────────── */
function getPollStatus(match: Match) {
  const now = new Date()
  const matchDate = match.match_date // YYYY-MM-DD
  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now)
  const matchStart = new Date(`${matchDate}T${match.start_time}+05:30`)
  const isToday = matchDate === todayIST

  if (!isToday && matchDate < todayIST) return 'past'
  if (!isToday && matchDate > todayIST) return 'upcoming'
  if (now >= matchStart) return 'closed'
  return 'open'
}

/* ─── Countdown Hook ──────────────────────────────────────── */
function useCountdown(matchDate: string, startTime: string) {
  const [remaining, setRemaining] = useState('')

  useEffect(() => {
    const target = new Date(`${matchDate}T${startTime}+05:30`)
    const tick = () => {
      const diff = target.getTime() - Date.now()
      if (diff <= 0) { setRemaining('00:00:00'); return }
      const h = Math.floor(diff / 3600000)
      const m = Math.floor((diff % 3600000) / 60000)
      const s = Math.floor((diff % 60000) / 1000)
      setRemaining(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [matchDate, startTime])

  return remaining
}

/* ─── Theme Toggle ────────────────────────────────────────── */
function ThemeToggle() {
  const [dark, setDark] = useState(true)
  useEffect(() => {
    const t = localStorage.getItem('theme') || 'dark'
    setDark(t === 'dark')
    document.documentElement.setAttribute('data-theme', t)
  }, [])
  function toggle() {
    const next = dark ? 'light' : 'dark'
    setDark(!dark)
    localStorage.setItem('theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }
  return (
    <button className="theme-toggle" onClick={toggle} title="Toggle theme" aria-label="Toggle theme">
      {dark
        ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
        : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
      }
    </button>
  )
}

/* ─── Toast ───────────────────────────────────────────────── */
function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
  return <div className={`toast ${type}`}>{type === 'success' ? '✓ ' : '✕ '}{msg}</div>
}

/* ─── Single Match Card ───────────────────────────────────── */
function MatchCard({
  match,
  userId,
  onVoted,
}: {
  match: MatchWithVotes
  userId: string
  onVoted: (matchNo: number, team: string) => void
}) {
  const [status, setStatus] = useState<string>(() => getPollStatus(match))
  const countdown = useCountdown(match.match_date, match.start_time)

  // Force status update when countdown ends
  useEffect(() => {
    if (countdown === '00:00:00' && status === 'open') {
      setStatus('closed')
    }
  }, [countdown, status])

  const [voting, setVoting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const homeVoters = match.votes.filter(v => v.voted_team === match.home_team)
  const awayVoters = match.votes.filter(v => v.voted_team === match.away_team)
  const drawVoters = match.votes.filter(v => v.voted_team === 'Draw')
  const total = match.votes.length

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  async function castVote(team: string) {
    if (voting || status !== 'open') return
    setVoting(true)
    try {
      const res = await fetch('/api/poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ match_no: match.match_no, voted_team: team }),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || 'Vote failed', 'error'); return }
      onVoted(match.match_no, team)
      showToast('Vote recorded! 🏏', 'success')
    } catch {
      showToast('Network error', 'error')
    } finally {
      setVoting(false)
    }
  }

  const startIST = new Date(`${match.match_date}T${match.start_time}+05:30`)
    .toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })

  return (
    <div className="match-card">
      {toast && <Toast msg={toast.msg} type={toast.type} />}

      {/* Header */}
      <div className="match-card__header">
        <span className="match-card__meta">
          {match.match_day} · {startIST} IST
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
          {status === 'open' && <span className="badge badge-open">● Open</span>}
          {status === 'closed' && <span className="badge badge-closed">● Closed</span>}
          {status === 'past' && <span className="badge badge-done">Completed</span>}
          {status === 'upcoming' && <span className="badge badge-upcoming">Upcoming</span>}
          <span className="match-card__no">#{match.match_no}</span>
        </div>
      </div>

      {/* Countdown */}
      {status === 'open' ? (
        <div style={{ background: 'linear-gradient(135deg, rgba(26, 86, 219, 0.1), rgba(124, 58, 237, 0.05))', padding: '1.25rem 1rem', borderBottom: '1px solid var(--glass-border)', textAlign: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '.4rem' }}>
            <span style={{ fontSize: '.8rem', color: 'var(--c-text-2)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 600 }}>Poll Closes In</span>
            <span style={{ fontSize: '2.5rem', fontWeight: 900, fontFamily: "'Bebas Neue', monospace", letterSpacing: '.06em', color: 'var(--c-text)', textShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
              {countdown}
            </span>
          </div>
        </div>
      ) : status === 'closed' && !match.winner ? (
        <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '.75rem 1rem', borderBottom: '1px solid var(--glass-border)', textAlign: 'center' }}>
          <span style={{ fontSize: '.9rem', color: '#ef4444', fontWeight: 600 }}>Voting is closed for this match</span>
        </div>
      ) : null}

      <div className="match-card__body">
        {/* Teams */}
        <div className="match-card__teams" style={{ margin: '1rem 0 1.5rem' }}>
          <div className="team-name">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={64} height={64} className="team-logo" />
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--c-primary)', letterSpacing: '-0.02em' }}>{shortTeam(match.home_team)}</div>
            </div>
            <div style={{ fontSize: '.75rem', opacity: .7, marginTop: '4px' }}>{match.home_team}</div>
          </div>
          <div className="vs-badge" style={{ width: 44, height: 44, fontSize: '.8rem' }}>VS</div>
          <div className="team-name">
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={64} height={64} className="team-logo" />
              <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#7c3aed', letterSpacing: '-0.02em' }}>{shortTeam(match.away_team)}</div>
            </div>
            <div style={{ fontSize: '.75rem', opacity: .7, marginTop: '4px' }}>{match.away_team}</div>
          </div>
        </div>

        <div className="match-card__venue">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
          {match.venue}
        </div>

        {/* Winner banner */}
        {match.winner && (
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '.75rem' }}>
            <span className="winner-badge">🏆 {shortTeam(match.winner)} Won</span>
          </div>
        )}

        {/* Poll buttons */}
        {status === 'open' && (
          <div className="poll-row">
            <button
              id={`vote-home-${match.match_no}`}
              className={`poll-btn ${match.myVote === match.home_team ? 'selected' : ''}`}
              onClick={() => castVote(match.home_team)}
              disabled={voting}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={32} height={32} className="team-logo" />
                <span>{voting && match.myVote !== match.home_team ? '…' : shortTeam(match.home_team)}</span>
              </div>
              {match.myVote === match.home_team && ' ✓'}
            </button>
            <button
              id={`vote-away-${match.match_no}`}
              className={`poll-btn ${match.myVote === match.away_team ? 'selected' : ''}`}
              onClick={() => castVote(match.away_team)}
              disabled={voting}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={32} height={32} className="team-logo" />
                <span>{voting && match.myVote !== match.away_team ? '…' : shortTeam(match.away_team)}</span>
              </div>
              {match.myVote === match.away_team && ' ✓'}
            </button>
          </div>
        )}

        {/* Results bars (after poll closes or voted) */}
        {(status !== 'upcoming' && total > 0) && (
          <div className="poll-results">
            <div className="divider" style={{ margin: '.75rem 0 .5rem', fontSize: '.65rem' }}>Poll Results · {total} {total === 1 ? 'vote' : 'votes'}</div>

            <div className="poll-result-row">
              <div className="poll-result-label">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={16} height={16} className="team-logo" />
                  <span>{shortTeam(match.home_team)}{match.winner === match.home_team ? ' 🏆' : ''}</span>
                </div>
                <span style={{ fontWeight: 700 }}>{homeVoters.length} ({total > 0 ? Math.round(homeVoters.length / total * 100) : 0}%)</span>
              </div>
              <div className="poll-result-bar-bg">
                <div className="poll-result-bar-fill home" style={{ width: `${total > 0 ? homeVoters.length / total * 100 : 0}%` }} />
              </div>
            </div>

            <div className="poll-result-row">
              <div className="poll-result-label">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={16} height={16} className="team-logo" />
                  <span>{shortTeam(match.away_team)}{match.winner === match.away_team ? ' 🏆' : ''}</span>
                </div>
                <span style={{ fontWeight: 700 }}>{awayVoters.length} ({total > 0 ? Math.round(awayVoters.length / total * 100) : 0}%)</span>
              </div>
              <div className="poll-result-bar-bg">
                <div className="poll-result-bar-fill away" style={{ width: `${total > 0 ? awayVoters.length / total * 100 : 0}%` }} />
              </div>
            </div>

            {match.winner === 'Draw' && (
              <div style={{ textAlign: 'center', padding: '6px', background: 'var(--c-surface-2)', borderRadius: '8px', fontSize: '.75rem', color: 'var(--c-text-3)', marginTop: '12px', border: '1px dashed var(--c-border)' }}>
                🤝 Result: Match Drawn — No points awarded.
              </div>
            )}

            {/* Voters columns */}
            {total > 0 && (
              <div className="voters-grid" style={{ marginTop: '.75rem' }}>
                <div>
                  <div className="voters-col__title" style={{ color: '#31c5f4', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                    <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={14} height={14} className="team-logo" />
                    {shortTeam(match.home_team)}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                    {homeVoters.length === 0
                      ? <span style={{ fontSize: '.72rem', color: 'var(--c-text-3)', padding: '4px' }}>None</span>
                      : homeVoters.map(v => (
                        <span key={v.user_id} className="voter-chip" style={{ borderColor: v.user_id === userId ? 'var(--c-primary)' : '' }}>
                          {v.user_id === userId ? '⭐ ' : ''}{v.app_users?.display_name || v.app_users?.username}
                        </span>
                      ))
                    }
                  </div>
                </div>
                <div>
                  <div className="voters-col__title" style={{ color: '#7c3aed', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                    <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={14} height={14} className="team-logo" />
                    {shortTeam(match.away_team)}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
                    {awayVoters.length === 0
                      ? <span style={{ fontSize: '.72rem', color: 'var(--c-text-3)', padding: '4px' }}>None</span>
                      : awayVoters.map(v => (
                        <span key={v.user_id} className="voter-chip" style={{ borderColor: v.user_id === userId ? '#7c3aed' : '' }}>
                          {v.user_id === userId ? '⭐ ' : ''}{v.app_users?.display_name || v.app_users?.username}
                        </span>
                      ))
                    }
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

        {/* No votes and poll closed — just show empty */}
        {status !== 'upcoming' && total === 0 && status !== 'open' && (
          <div style={{ textAlign: 'center', padding: '.5rem 0', fontSize: '.8rem', color: 'var(--c-text-3)' }}>
            No votes were cast for this match
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Bottom Nav ──────────────────────────────────────────── */
function BottomNav({ active }: { active: 'home' | 'schedule' | 'profile' }) {
  return (
    <nav className="bottom-nav" role="navigation" aria-label="Main navigation">
      <Link href="/home" className={`bottom-nav__item ${active === 'home' ? 'active' : ''}`} id="nav-home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
        Today
      </Link>
      <Link href="/schedule" className={`bottom-nav__item ${active === 'schedule' ? 'active' : ''}`} id="nav-schedule">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
        Schedule
      </Link>
    </nav>
  )
}

/* ─── Desktop Sidebar ─────────────────────────────────────── */
function DesktopSidebar({ active, displayName }: { active: string; displayName: string }) {
  const router = useRouter()
  const pathname = usePathname()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <aside className="desktop-sidebar">
      <div className="sidebar__logo">
        <div style={{ width: 42, height: 42, position: 'relative', flexShrink: 0 }}>
          <Image src="/IPL-Logo.png" alt="Logo" fill sizes="42px" className="team-logo" style={{ objectFit: 'contain' }} />
        </div>
        <span>IPL T20 Poll</span>
      </div>
      <nav className="sidebar__nav">
        <Link href="/home" className={`sidebar__link ${pathname === '/home' ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
          Today&apos;s Matches
        </Link>
        <Link href="/schedule" className={`sidebar__link ${pathname === '/schedule' ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
          Schedule
        </Link>
        <Link href="/profile" className={`sidebar__link ${pathname === '/profile' ? 'active' : ''}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
          Profile
        </Link>
      </nav>
      <div style={{ padding: '.75rem .5rem', borderTop: '1px solid rgba(255,255,255,.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.5rem .75rem', marginBottom: '.25rem' }}>
          <div className="avatar" style={{ width: 30, height: 30, fontSize: '.65rem' }}>
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span className="sidebar__user-name">
            {displayName}
          </span>
        </div>
        <button onClick={handleLogout} className="sidebar__link" style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          Logout
        </button>
      </div>
    </aside>
  )
}

/* ─── Home Page ───────────────────────────────────────────── */
export default function HomePage() {
  const router = useRouter()
  const [matches, setMatches] = useState<MatchWithVotes[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [dark, setDark] = useState(true)
  const [dropdownOpen, setDropdownOpen] = useState(false)

  useEffect(() => {
    const t = localStorage.getItem('theme') || 'dark'
    setDark(t === 'dark')
    document.documentElement.setAttribute('data-theme', t)
  }, [])

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownOpen && !(event.target as Element).closest('.dropdown-container')) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [dropdownOpen])

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const loadData = useCallback(async () => {
    try {
      // Fetch session info
      const meRes = await fetch('/api/auth/me')
      if (!meRes.ok) { router.push('/login'); return }
      const me = await meRes.json()
      if (me.is_admin) { router.push('/admin'); return }
      setUserId(me.id)
      setDisplayName(me.display_name)
      setUsername(me.username)

      // Fetch today's matches
      const matchRes = await fetch('/api/matches')
      if (!matchRes.ok) return
      const { matches: allMatches } = await matchRes.json()

      // Filter today's matches (IST)
      const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
      const todayMatches = allMatches.filter((m: Match) => m.match_date === todayIST)

      // Fetch votes for each today's match
      const withVotes: MatchWithVotes[] = await Promise.all(
        todayMatches.map(async (m: Match) => {
          const vRes = await fetch(`/api/poll?match_no=${m.match_no}`)
          if (!vRes.ok) return { ...m, votes: [], myVote: null }
          const { votes } = await vRes.json()
          const myVote = votes.find((v: Vote) => v.user_id === me.id)?.voted_team ?? null
          return { ...m, votes, myVote }
        })
      )

      setMatches(withVotes)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => { loadData() }, [loadData])

  function handleVoted(matchNo: number, team: string) {
    setMatches(prev => prev.map(m => {
      if (m.match_no !== matchNo) return m
      const existing = m.votes.find(v => v.user_id === userId)
      let newVotes = m.votes
      if (existing) {
        newVotes = m.votes.map(v =>
          v.user_id === userId ? { ...v, voted_team: team } : v
        )
      } else {
        newVotes = [...m.votes, {
          user_id: userId,
          voted_team: team,
          voted_at: new Date().toISOString(),
          app_users: { display_name: displayName, username: '' },
        }]
      }
      return { ...m, votes: newVotes, myVote: team }
    }))
  }

  function toggleTheme() {
    const next = dark ? 'light' : 'dark'
    setDark(!dark)
    localStorage.setItem('theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }

  return (
    <div className="app-shell">
      <DesktopSidebar active="home" displayName={displayName} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100svh' }}>
        {/* Top Nav */}
        <header className="topnav">
          <div className="topnav__brand">
            <div style={{ width: 42, height: 42, position: 'relative', flexShrink: 0 }}>
              <Image src="/IPL-Logo.png" alt="Logo" fill sizes="42px" className="team-logo" style={{ objectFit: 'contain' }} />
            </div>
            <span>IPL T20 Poll</span>
          </div>
          <div className="topnav__spacer" />
          <div className="topnav__actions">
            <InstallButton 
              className="install-btn-topbar" 
              style={{ marginRight: '.5rem' }} 
            />
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
              {dark
                ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
                : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              }
            </button>
            {displayName && (
              <div className="dropdown-container" style={{ position: 'relative' }}>
                <div
                  className="avatar"
                  title={displayName}
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  style={{ cursor: 'pointer' }}
                >
                  {displayName.charAt(0).toUpperCase()}
                </div>
                {dropdownOpen && (
                  <div className="user-dropdown">
                    <div className="user-dropdown__header">
                      <div className="user-dropdown__header-name">{displayName}</div>
                      <div className="user-dropdown__header-email">@{username}</div>
                    </div>
                    <Link href="/profile" className="user-dropdown__action" onClick={() => setDropdownOpen(false)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                      Profile
                    </Link>
                    <button onClick={handleLogout} className="user-dropdown__action danger">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="page-content">
          {/* Greeting */}
          <div style={{ marginBottom: '1.25rem' }}>
            <h1 style={{ fontSize: '1.3rem' }}>
              Today&apos;s Matches 🏏
            </h1>
            <p style={{ fontSize: '.8rem', color: 'var(--c-text-3)', marginTop: '.2rem' }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}
            </p>
          </div>

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: 'var(--c-primary)', borderColor: 'var(--c-border)', width: 36, height: 36, borderWidth: 3 }} />
            </div>
          )}

          {!loading && matches.length === 0 && (
            <div className="empty-state">
              <div style={{ fontSize: '3rem', marginBottom: '.5rem' }}>🏟️</div>
              <h3 style={{ color: 'var(--c-text-2)', marginBottom: '.4rem' }}>No Matches Today</h3>
              <p>Check the schedule for upcoming matches</p>
              <Link href="/schedule" className="btn btn-primary btn-sm" style={{ marginTop: '1rem', display: 'inline-flex' }}>
                View Schedule
              </Link>
            </div>
          )}

          {!loading && matches.map(match => (
            <MatchCard
              key={match.match_no}
              match={match}
              userId={userId}
              onVoted={handleVoted}
            />
          ))}
        </main>

        <BottomNav active="home" />
      </div>
    </div>
  )
}
