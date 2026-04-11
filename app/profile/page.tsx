'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function ProfilePage() {
  const router = useRouter()
  const [displayName, setDisplayName] = useState('')
  const [originalDisplayName, setOriginalDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [originalUsername, setOriginalUsername] = useState('')
  const [userId, setUserId] = useState('')
  const [dark, setDark] = useState(true)
  const [loading, setLoading] = useState(true)

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Visibility toggles
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  // Feedback
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Dropdown state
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
      const res = await fetch('/api/auth/me')
      if (!res.ok) { router.push('/login'); return }
      const me = await res.json()
      if (me.is_admin) { router.push('/admin'); return }
      setUserId(me.id)
      setDisplayName(me.display_name)
      setOriginalDisplayName(me.display_name)
      setUsername(me.username)
      setOriginalUsername(me.username)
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!displayName.trim()) {
      setError('Display name should not be empty')
      return
    }
    if (!username.trim()) {
      setError('Username should not be empty')
      return
    }

    const isPasswordChange = currentPassword || newPassword || confirmPassword
    if (isPasswordChange) {
      if (!currentPassword) { setError('Current password is required'); return }
      if (!newPassword || !confirmPassword) { setError('New passwords cannot be empty'); return }
      if (newPassword !== confirmPassword) { setError('New passwords do not match'); return }
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/update-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName.trim(),
          username: username.trim(),
          currentPassword,
          newPassword,
          confirmPassword
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to update profile')
      } else {
        setSuccess('Profile updated successfully! ✅')
        setOriginalDisplayName(displayName.trim())
        setOriginalUsername(username.trim())
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      }
    } catch {
      setError('Network error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return null

  const hasChanges = displayName.trim() !== originalDisplayName || username.trim() !== originalUsername || !!currentPassword || !!newPassword || !!confirmPassword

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
          <Link href="/schedule" className="sidebar__link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            Schedule
          </Link>
          <Link href="/profile" className="sidebar__link active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
            Profile
          </Link>
        </nav>
        <div style={{ padding: '.75rem .5rem', borderTop: '1px solid rgba(255,255,255,.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.5rem .75rem', marginBottom: '.25rem' }}>
            <div className="avatar" style={{ width: 30, height: 30, fontSize: '.65rem' }}>
              {displayName.charAt(0).toUpperCase()}
            </div>
            <span className="sidebar__user-name">{displayName}</span>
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

        <main className="page-content" style={{ maxWidth: 500 }}>
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ fontSize: '1.5rem' }}>Profile Settings 👤</h1>
            <p style={{ fontSize: '.8rem', color: 'var(--c-text-3)', marginTop: '.2rem' }}>Manage your account and security</p>
          </div>

          <div className="match-card" style={{ padding: '1.25rem', marginBottom: '1.5rem', width: '100%', maxWidth: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', minWidth: 0 }}>
              <div className="avatar" style={{ width: 60, height: 60, fontSize: '1.5rem', flexShrink: 0 }}>{displayName.charAt(0).toUpperCase()}</div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{displayName}</div>
                <div style={{ fontSize: '.85rem', color: 'var(--c-text-3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Member since 2026</div>
              </div>
            </div>

            <form onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }}>
              <h3 style={{ fontSize: '.9rem', marginBottom: '1rem', opacity: 0.8 }}>Account Identity</h3>

              <div className="form-group">
                <label className="form-label">Display Name</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="Enter display name"
                  />
                  {displayName.trim() !== originalDisplayName && (
                    <div style={{ fontSize: '.65rem', color: 'var(--c-accent)', marginTop: '4px' }}>
                      Your display name will be updated across the app.
                    </div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Username</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    className="form-input"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    placeholder="Enter username"
                  />
                  {username.trim() !== originalUsername && (
                    <div style={{ fontSize: '.65rem', color: 'var(--c-accent)', marginTop: '4px' }}>
                      Be aware that your username will be changed...
                    </div>
                  )}
                </div>
              </div>

              <div className="divider" style={{ margin: '1.5rem 0' }}>Security</div>

              <div className="form-group">
                <label className="form-label">Current Password</label>
                <div className="password-field">
                  <input
                    type={showCurrent ? "text" : "password"}
                    className="form-input"
                    placeholder="Verify current password"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                  />
                  <button type="button" className="password-field__toggle" onClick={() => setShowCurrent(!showCurrent)}>
                    {showCurrent ?
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg> :
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    }
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">New Password</label>
                <div className="password-field">
                  <input
                    type={showNew ? "text" : "password"}
                    className="form-input"
                    placeholder="New password"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button type="button" className="password-field__toggle" onClick={() => setShowNew(!showNew)}>
                    {showNew ?
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg> :
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    }
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <div className="password-field">
                  <input
                    type={showConfirm ? "text" : "password"}
                    className="form-input"
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <button type="button" className="password-field__toggle" onClick={() => setShowConfirm(!showConfirm)}>
                    {showConfirm ?
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg> :
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                    }
                  </button>
                </div>
              </div>

              {error && (
                <div style={{ background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.2)', color: '#ef4444', padding: '.75rem', borderRadius: '.6rem', fontSize: '.8rem', marginBottom: '1rem' }}>
                  {error}
                </div>
              )}

              {success && (
                <div style={{ background: 'rgba(16,185,129,.1)', border: '1px solid rgba(16,185,129,.2)', color: '#10b981', padding: '.75rem', borderRadius: '.6rem', fontSize: '.8rem', marginBottom: '1rem' }}>
                  {success}
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary btn-full"
                disabled={submitting || !hasChanges}
                style={{ padding: '.8rem', opacity: (!hasChanges && !submitting) ? 0.5 : 1, cursor: (!hasChanges && !submitting) ? 'not-allowed' : 'pointer' }}
                onClick={(e: any) => handleSubmit(e)}
              >
                {submitting ? 'Updating...' : 'Save Profile Changes'}
              </button>
            </form>
          </div>
        </main>

        {/* Bottom Nav */}
        <nav className="bottom-nav">
          <Link href="/home" className="bottom-nav__item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
            Today
          </Link>
          <Link href="/schedule" className="bottom-nav__item">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            Schedule
          </Link>
          <Link href="/profile" className="bottom-nav__item active">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
            Profile
          </Link>
        </nav>
      </div>
    </div>
  )
}
