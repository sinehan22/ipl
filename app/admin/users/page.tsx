'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { AdminSidebar, AdminTopbar } from '../AdminSidebar'

type User = {
  id: string
  username: string
  display_name: string
  is_active: boolean
  created_at: string
}

function Toast({ msg, type, onClose }: { msg: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) }, [onClose])
  return <div className={`toast ${type}`} style={{ bottom: '1.5rem' }}>{type === 'success' ? '✓ ' : '✕ '}{msg}</div>
}

export default function AdminUsersPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [adminUser, setAdminUser] = useState({ display_name: 'Admin', username: 'admin' })
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)
  const [newCredential, setNewCredential] = useState<{ username: string; password: string; display_name: string } | null>(null)

  // Form state
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [autoGen, setAutoGen] = useState(true)
  const [showPw, setShowPw] = useState(false)

  const loadUsers = useCallback(async () => {
    const meRes = await fetch('/api/auth/me')
    if (!meRes.ok) { router.push('/login'); return }
    const me = await meRes.json()
    if (!me.is_admin) { router.push('/home'); return }
    setAdminUser({ display_name: me.display_name, username: me.username })

    const res = await fetch('/api/admin/users')
    if (res.ok) {
      const { users } = await res.json()
      setUsers(users)
    }
    setLoading(false)
  }, [router])

  useEffect(() => { loadUsers() }, [loadUsers])

  function showToast(msg: string, type: 'success' | 'error') {
    setToast({ msg, type })
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          display_name: displayName,
          password: autoGen ? undefined : password,
        }),
      })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || 'Failed to create user', 'error'); return }
      setUsers(prev => [data.user, ...prev])
      setNewCredential({ username: data.user.username, password: data.plain_password, display_name: data.user.display_name })
      setUsername(''); setDisplayName(''); setPassword('')
      setShowForm(false)
      showToast('User created!', 'success')
    } catch {
      showToast('Network error', 'error')
    } finally {
      setCreating(false)
    }
  }

  async function toggleActive(user: User) {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !user.is_active }),
    })
    if (res.ok) {
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u))
      showToast(`User ${!user.is_active ? 'activated' : 'deactivated'}`, 'success')
    } else showToast('Failed to update user', 'error')
  }

  function buildWhatsAppMessage(u: { username: string; password: string; display_name: string }) {
    const msg = `🏏 *IPL T20 Poll 2026*\n\nHey ${u.display_name}! Your login details:\n\n👤 Username: \`${u.username}\`\n🔑 Password: \`${u.password}\`\n\n🔗 Open app: ${window.location.origin}/login\n\n_Vote for your team every match day!_ 🎉`
    return `https://wa.me/?text=${encodeURIComponent(msg)}`
  }

  return (
    <div className="admin-shell">
      <AdminSidebar displayName="Admin" />
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <div className="admin-main">
        <AdminTopbar title="Manage Users" displayName={adminUser.display_name} username={adminUser.username}>
          <button id="create-user-btn" className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Add <span className="desktop-only">User</span></span>
          </button>
        </AdminTopbar>

        <div className="admin-content">
          {/* New credentials card */}
          {newCredential && (
            <div className="card" style={{ marginBottom: '1.5rem', border: '1px solid rgba(16,185,129,.3)', background: 'rgba(16,185,129,.06)' }}>
              <div className="card-header" style={{ borderColor: 'rgba(16,185,129,.2)' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" width="18" height="18"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                <span style={{ fontWeight: 700, color: '#10b981' }}>New User Created · Share Credentials</span>
                <button onClick={() => setNewCredential(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)' }}>✕</button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div style={{ fontSize: '.7rem', color: 'var(--c-text-3)', marginBottom: '3px' }}>Username</div>
                    <code style={{ fontSize: '.85rem', fontWeight: 700, background: 'var(--c-surface-2)', padding: '.25rem .5rem', borderRadius: '.4rem', display: 'block' }}>{newCredential.username}</code>
                  </div>
                  <div style={{ flex: 1, minWidth: 120 }}>
                    <div style={{ fontSize: '.7rem', color: 'var(--c-text-3)', marginBottom: '3px' }}>Password</div>
                    <code style={{ fontSize: '.85rem', fontWeight: 700, background: 'var(--c-surface-2)', padding: '.25rem .5rem', borderRadius: '.4rem', display: 'block' }}>{newCredential.password}</code>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.25rem' }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => navigator.clipboard.writeText(`Username: ${newCredential.username}\nPassword: ${newCredential.password}`).then(() => showToast('Copied!', 'success'))}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy
                  </button>
                  <a id="share-whatsapp-btn" href={buildWhatsAppMessage(newCredential)} target="_blank" rel="noreferrer" className="wa-btn">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                    Share on WhatsApp
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Create User Form Modal */}
          {showForm && (
            <div style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(4px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
            }}>
              <div className="card" style={{ width: '100%', maxWidth: 440 }}>
                <div className="card-header">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                  <h3 style={{ margin: 0 }}>Create New User</h3>
                  <button onClick={() => setShowForm(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--c-text-3)', fontSize: '1.2rem' }}>✕</button>
                </div>
                <form onSubmit={handleCreate} className="card-body">
                  <div className="form-group">
                    <label className="form-label">Display Name *</label>
                    <input id="new-display-name" type="text" className="form-input" placeholder="e.g. Harish" value={displayName} onChange={e => setDisplayName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Username *</label>
                    <input id="new-username" type="text" className="form-input" placeholder="e.g. harish2026" value={username} onChange={e => setUsername(e.target.value)} required />
                  </div>

                  <div className="form-group">
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '.5rem', cursor: 'pointer', userSelect: 'none' }}>
                      <input id="autogen-toggle" type="checkbox" checked={autoGen} onChange={e => setAutoGen(e.target.checked)} />
                      Auto-generate password
                    </label>
                  </div>

                  {!autoGen && (
                    <div className="form-group">
                      <label className="form-label">Password *</label>
                      <div className="password-field">
                        <input
                          id="new-password"
                          type={showPw ? 'text' : 'password'}
                          className="form-input"
                          placeholder="Min 6 characters"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          required={!autoGen}
                          minLength={6}
                        />
                        <button type="button" className="password-field__toggle" onClick={() => setShowPw(p => !p)}>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                            {showPw ? <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></> : <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>}
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '.5rem', marginTop: '.25rem' }}>
                    <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowForm(false)}>Cancel</button>
                    <button id="submit-create-user" type="submit" className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={creating}>
                      {creating ? <span className="loading-spinner" /> : null}
                      {creating ? 'Creating…' : 'Create User'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Users Table */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}>
              <div className="loading-spinner" style={{ borderTopColor: 'var(--c-primary)', borderColor: 'var(--c-border)', width: 36, height: 36, borderWidth: 3 }} />
            </div>
          ) : users.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: '2.5rem', marginBottom: '.5rem' }}>👥</div>
              <h3>No Users Yet</h3>
              <p>Create users to allow them to participate in polls</p>
            </div>
          ) : (
            <div className="card">
              <div className="card-header" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700 }}>All Users</span>
                <span className="pill">{users.length} total</span>
              </div>
              <div className="desktop-table">
                <table className="stats-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem' }}>
                            <div className="avatar">{user.display_name.charAt(0).toUpperCase()}</div>
                            <span style={{ fontWeight: 600 }}>{user.display_name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--c-text-3)', fontSize: '.8rem' }}>{user.username}</td>
                        <td>
                          {user.is_active
                            ? <span className="badge badge-open">Active</span>
                            : <span className="badge badge-closed">Inactive</span>}
                        </td>
                        <td style={{ color: 'var(--c-text-3)', fontSize: '.75rem' }}>
                          {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                        </td>
                        <td>
                          <button
                            className={`btn btn-sm ${user.is_active ? 'btn-ghost' : 'btn-primary'}`}
                            onClick={() => toggleActive(user)}
                          >
                            {user.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Mobile Cards View */}
              <div className="mobile-cards">
                {users.map((user, i) => (
                  <div key={user.id} style={{ display: 'flex', flexDirection: 'column', padding: '1rem', borderTop: i === 0 ? 'none' : '1px solid var(--c-border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '.6rem' }}>
                        <div className="avatar" style={{ width: 32, height: 32, fontSize: '.9rem' }}>{user.display_name.charAt(0).toUpperCase()}</div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '.95rem' }}>{user.display_name}</div>
                          <div style={{ color: 'var(--c-text-3)', fontSize: '.75rem' }}>@{user.username}</div>
                        </div>
                      </div>
                      <div>
                        {user.is_active
                          ? <span className="badge badge-open">Active</span>
                          : <span className="badge badge-closed">Inactive</span>}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ color: 'var(--c-text-3)', fontSize: '.75rem' }}>
                        Joined {new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                      </div>
                      <button
                        className={`btn btn-sm ${user.is_active ? 'btn-ghost' : 'btn-primary'}`}
                        onClick={() => toggleActive(user)}
                        style={{ minWidth: 90 }}
                      >
                        {user.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
