'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, usePathname } from 'next/navigation'
import { InstallButton } from '../components/InstallButton'

type AdminChildProps = { children: React.ReactNode; displayName: string }

function AdminSidebar({ displayName }: { displayName: string }) {
  const router = useRouter()
  const pathname = usePathname()

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const links = [
    { href: '/admin', label: 'Dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg> },
    { href: '/admin/users', label: 'Manage Users', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg> },
    { href: '/admin/matches', label: 'Declare Winners', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg> },
    { href: '/admin/stats', label: 'User Stats', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg> },
  ]

  return (
    <>
      <aside className="desktop-sidebar">
      <div className="sidebar__logo">
        <div style={{ width: 42, height: 42, position: 'relative', flexShrink: 0 }}>
          <Image src="/IPL-Logo.png" alt="Logo" fill sizes="42px" className="team-logo" style={{ objectFit: 'contain' }} />
        </div>
        <span>Admin Panel</span>
      </div>
      <nav className="sidebar__nav">
        {links.map(l => (
          <Link key={l.href} href={l.href} className={`sidebar__link ${pathname === l.href ? 'active' : ''}`}>
            {l.icon}{l.label}
          </Link>
        ))}
      </nav>
      <div style={{ padding: '.75rem .5rem', borderTop: '1px solid rgba(255,255,255,.05)', marginTop: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', padding: '.5rem .75rem', marginBottom: '.25rem' }}>
          <div className="avatar" style={{ minWidth: 30, width: 30, height: 30, fontSize: '.65rem' }}>
            {displayName.charAt(0).toUpperCase()}
          </div>
          <span className="sidebar__user-name">
            {displayName}
          </span>
        </div>
        <button onClick={handleLogout} className="sidebar__link" style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,.4)' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
          Logout
        </button>
      </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="bottom-nav">
        {links.map(l => (
          <Link key={l.href} href={l.href} className={`bottom-nav__item ${pathname === l.href ? 'active' : ''}`}>
            {l.icon}
            {l.label.split(' ')[0]} {/* short label */}
          </Link>
        ))}
      </nav>
    </>
  )
}

export function AdminTopbar({ title, children, displayName, username = 'admin' }: { title: string, children?: React.ReactNode, displayName: string, username?: string }) {
  const router = useRouter()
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

  return (
    <div className="admin-topbar">
      <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h2>
      <div style={{ flex: 1 }} />
      {children}
      <InstallButton 
        className="install-btn-topbar" 
        style={{ marginRight: '.5rem' }} 
      />
      <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme" style={{ background: 'var(--c-surface-2)', borderColor: 'var(--c-border)', color: 'var(--c-text)', marginLeft: children ? '.5rem' : 0 }}>
        {dark
          ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
          : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
        }
      </button>

      <div className="dropdown-container" style={{ position: 'relative' }}>
        <div 
          className="avatar" 
          title={displayName} 
          onClick={() => setDropdownOpen(!dropdownOpen)}
          style={{ cursor: 'pointer', marginLeft: '.5rem', minWidth: 32, width: 32, height: 32, fontSize: '.75rem' }}
        >
          {displayName.charAt(0).toUpperCase()}
        </div>
        {dropdownOpen && (
          <div className="user-dropdown">
            <div className="user-dropdown__header">
              <div className="user-dropdown__header-name">{displayName}</div>
              <div className="user-dropdown__header-email">@{username}</div>
            </div>
            <button onClick={handleLogout} className="user-dropdown__action danger">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              Logout
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export { AdminSidebar }
