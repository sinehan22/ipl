'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { InstallButton } from '../components/InstallButton'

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

type MatchWithVotes = Match & { votes: Vote[] | null; myVote: string | null; status: string }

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

function getStatus(match: Match) {
  const now = new Date()
  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const matchStart = new Date(`${match.match_date}T${match.start_time}+05:30`)
  const isToday = match.match_date === todayIST

  if (!isToday && match.match_date < todayIST) return 'past'
  if (!isToday && match.match_date > todayIST) return 'upcoming'
  if (now >= matchStart) return 'closed'
  return 'open'
}

export default function SchedulePage() {
  const router = useRouter()
  const [matches, setMatches] = useState<MatchWithVotes[]>([])
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [dark, setDark] = useState(true)
  const [expandedMatch, setExpandedMatch] = useState<number | null>(null)
  const [dropdownOpen, setDropdownOpen] = useState(false)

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

  useEffect(() => {
    const t = localStorage.getItem('theme') || 'dark'
    setDark(t === 'dark')
    document.documentElement.setAttribute('data-theme', t)
  }, [])

  const loadData = useCallback(async () => {
    try {
      const meRes = await fetch('/api/auth/me')
      if (!meRes.ok) { router.push('/login'); return }
      const me = await meRes.json()
      if (me.is_admin) { router.push('/admin'); return }
      setUserId(me.id)
      setDisplayName(me.display_name)
      setUsername(me.username)

      const matchRes = await fetch('/api/matches')
      if (!matchRes.ok) return
      const { matches: allMatches } = await matchRes.json()

      const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

      // Build match list — only load votes for past/today matches
      const enriched: MatchWithVotes[] = await Promise.all(
        allMatches.map(async (m: Match) => {
          const status = getStatus(m)
          if (status === 'upcoming') return { ...m, votes: null, myVote: null, status }
          const vRes = await fetch(`/api/poll?match_no=${m.match_no}`)
          if (!vRes.ok) return { ...m, votes: [], myVote: null, status }
          const { votes } = await vRes.json()
          const myVote = votes.find((v: Vote) => v.user_id === me.id)?.voted_team ?? null
          return { ...m, votes, myVote, status }
        })
      )
      setMatches(enriched)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [router])

  useEffect(() => { loadData() }, [loadData])

  function toggleTheme() {
    const next = dark ? 'light' : 'dark'
    setDark(!dark)
    localStorage.setItem('theme', next)
    document.documentElement.setAttribute('data-theme', next)
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  // Group by month/week
  const grouped: Record<string, MatchWithVotes[]> = {}
  matches.forEach(m => {
    const key = new Date(m.match_date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })
    if (!grouped[key]) grouped[key] = []
    grouped[key].push(m)
  })

  return (
    <div className="app-shell">
      {/* Desktop sidebar */}
      <aside className="desktop-sidebar">
        <div className="sidebar__logo">
          <div style={{ width: 42, height: 42, position: 'relative', flexShrink: 0 }}>
            <Image src="/IPL-Logo.png" alt="Logo" fill sizes="42px" className="team-logo" style={{ objectFit: 'contain' }} />
          </div>
          <span>IPL T20 Poll</span>
        </div>
        <nav className="sidebar__nav">
          <Link href="/home" className="sidebar__link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            Today&apos;s Matches
          </Link>
          <Link href="/schedule" className="sidebar__link active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            Schedule
          </Link>
          <Link href="/profile" className="sidebar__link">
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

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100svh' }}>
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
          <div style={{ marginBottom: '1.25rem' }}>
            <h1 style={{ fontSize: '1.3rem' }}>Full Schedule 📅</h1>
            <p style={{ fontSize: '.8rem', color: 'var(--c-text-3)', marginTop: '.2rem' }}>IPL T20 2026 — All Matches</p>
          </div>

          {loading && (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: 'var(--c-primary)', borderColor: 'var(--c-border)', width: 36, height: 36, borderWidth: 3 }} />
            </div>
          )}

          {!loading && Object.entries(grouped).map(([month, monthMatches]) => (
            <div key={month} style={{ marginBottom: '1.5rem' }}>
              <div className="section-title">{month}</div>
              {monthMatches.map(match => {
                const isExpanded = expandedMatch === match.match_no
                const homeVoters = match.votes?.filter(v => v.voted_team === match.home_team) ?? []
                const awayVoters = match.votes?.filter(v => v.voted_team === match.away_team) ?? []
                const drawVoters = match.votes?.filter(v => v.voted_team === 'Draw') ?? []
                const total = match.votes?.length ?? 0
                const startIST = new Date(`${match.match_date}T${match.start_time}+05:30`)
                  .toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
                const dateStr = new Date(match.match_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

                return (
                  <div key={match.match_no} className={`match-card ${match.status === 'upcoming' ? '' : 'clickable'}`} style={{ cursor: match.status === 'upcoming' ? 'default' : 'pointer' }}>
                    <div
                      className="match-card__header"
                      onClick={() => match.status !== 'upcoming' && setExpandedMatch(isExpanded ? null : match.match_no)}
                    >
                      <span className="match-card__meta">
                        {dateStr} · {match.match_day} · {startIST}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.4rem' }}>
                        {match.myVote && <span className="badge" style={{ background: 'rgba(16,185,129,.15)', color: '#10b981', border: '1px solid rgba(16,185,129,.2)', fontSize: '.6rem' }}>✓ Voted</span>}
                        {match.winner && <span className="winner-badge" style={{ fontSize: '.6rem', padding: '.15rem .4rem' }}>🏆 {match.winner === 'Draw' ? 'Draw' : shortTeam(match.winner)}</span>}
                        {match.status === 'open' && <span className="badge badge-open">● Open</span>}
                        {match.status === 'closed' && <span className="badge badge-closed">Closed</span>}
                        {match.status === 'upcoming' && <span className="badge badge-upcoming">Upcoming</span>}
                        <span className="match-card__no">#{match.match_no}</span>
                      </div>
                    </div>

                    <div
                      className="match-card__body"
                      style={{ paddingBottom: match.status === 'upcoming' ? '.75rem' : undefined }}
                      onClick={() => match.status !== 'upcoming' && setExpandedMatch(isExpanded ? null : match.match_no)}
                    >
                      <div className="match-card__teams" style={{ margin: '.5rem 0 1rem' }}>
                        <div className="team-name">
                          <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={56} height={56} className="team-logo" style={{ margin: '0 auto 6px' }} />
                          <div style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--c-primary)', letterSpacing: '-0.02em' }}>{shortTeam(match.home_team)}</div>
                          <div style={{ fontSize: '.7rem', color: 'var(--c-text-3)' }}>{match.home_team}</div>
                        </div>
                        <div className="vs-badge" style={{ width: 38, height: 38, fontSize: '.75rem' }}>VS</div>
                        <div className="team-name">
                          <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="Logo" width={56} height={56} className="team-logo" style={{ margin: '0 auto 6px' }} />
                          <div style={{ fontSize: '1.25rem', fontWeight: 900, color: '#7c3aed', letterSpacing: '-0.02em' }}>{shortTeam(match.away_team)}</div>
                          <div style={{ fontSize: '.7rem', color: 'var(--c-text-3)' }}>{match.away_team}</div>
                        </div>
                      </div>
                      <div className="match-card__venue">{match.venue}</div>

                      {match.status !== 'upcoming' && !isExpanded && total > 0 && (
                        <div style={{ textAlign: 'center', fontSize: '.72rem', color: 'var(--c-text-3)', marginTop: '.25rem' }}>
                          {total} {total === 1 ? 'vote' : 'votes'} · Tap to view
                        </div>
                      )}
                    </div>

                    {/* Expanded Votes Panel */}
                    {isExpanded && match.status !== 'upcoming' && (
                      <div style={{ padding: '0 1rem 1rem', borderTop: '1px solid var(--c-border)' }}>
                        {total === 0 ? (
                          <div style={{ textAlign: 'center', padding: '.75rem 0', fontSize: '.8rem', color: 'var(--c-text-3)' }}>
                            No votes cast
                          </div>
                        ) : (
                          <>
                            {/* Bars */}
                            <div style={{ marginTop: '.75rem', marginBottom: '.5rem' }}>
                              <div className="poll-result-row">
                                <div className="poll-result-label">
                                  <span>{shortTeam(match.home_team)}{match.winner === match.home_team ? ' 🏆' : ''}</span>
                                  <span style={{ fontWeight: 700 }}>{homeVoters.length}</span>
                                </div>
                                <div className="poll-result-bar-bg">
                                  <div className="poll-result-bar-fill home" style={{ width: `${total > 0 ? homeVoters.length / total * 100 : 0}%` }} />
                                </div>
                              </div>
                              <div className="poll-result-row" style={{ marginTop: '.35rem' }}>
                                <div className="poll-result-label">
                                  <span>{shortTeam(match.away_team)}{match.winner === match.away_team ? ' 🏆' : ''}</span>
                                  <span style={{ fontWeight: 700 }}>{awayVoters.length}</span>
                                </div>
                                <div className="poll-result-bar-bg">
                                  <div className="poll-result-bar-fill away" style={{ width: `${total > 0 ? awayVoters.length / total * 100 : 0}%` }} />
                                </div>
                              </div>

                              {match.winner === 'Draw' && (
                                <div style={{ textAlign: 'center', padding: '4px', background: 'var(--c-surface-2)', borderRadius: '4px', fontSize: '.68rem', color: 'var(--c-text-3)', marginTop: '8px', border: '1px dashed var(--c-border)' }}>
                                  🤝 Match Drawn — No points awarded
                                </div>
                              )}
                            </div>

                            {/* Voters grid */}
                            <div className="voters-grid">
                              <div>
                                <div className="voters-col__title" style={{ color: '#31c5f4', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                                  <Image src={`/${shortTeam(match.home_team)}${shortTeam(match.home_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={14} height={14} className="team-logo" />
                                  {shortTeam(match.home_team)}
                                </div>
                                {homeVoters.length === 0
                                  ? <span style={{ fontSize: '.72rem', color: 'var(--c-text-3)' }}>—</span>
                                  : homeVoters.map((v, i) => (
                                    <span key={i} className="voter-chip" style={{ borderColor: v.user_id === userId ? 'var(--c-primary)' : '' }}>
                                      {v.user_id === userId ? '⭐ ' : ''}{v.app_users?.display_name}
                                    </span>
                                  ))}
                              </div>
                              <div>
                                <div className="voters-col__title" style={{ color: '#7c3aed', display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'center' }}>
                                  <Image src={`/${shortTeam(match.away_team)}${shortTeam(match.away_team) === 'RR' ? '.webp' : '.avif'}`} alt="L" width={14} height={14} className="team-logo" />
                                  {shortTeam(match.away_team)}
                                </div>
                                {awayVoters.length === 0
                                  ? <span style={{ fontSize: '.72rem', color: 'var(--c-text-3)' }}>—</span>
                                  : awayVoters.map((v, i) => (
                                    <span key={i} className="voter-chip" style={{ borderColor: v.user_id === userId ? '#7c3aed' : '' }}>
                                      {v.user_id === userId ? '⭐ ' : ''}{v.app_users?.display_name}
                                    </span>
                                  ))}
                              </div>

                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </main>

        {/* Bottom Nav */}
        <nav className="bottom-nav">
          <Link href="/home" className="bottom-nav__item" id="schedule-nav-home">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            Today
          </Link>
          <Link href="/schedule" className="bottom-nav__item active" id="schedule-nav-schedule">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            Schedule
          </Link>
        </nav>
      </div>
    </div>
  )
}
