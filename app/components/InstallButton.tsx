'use client'

import { usePWA } from '../context/PWAContext'

export function InstallButton({ className = '', style = {} }: { className?: string, style?: React.CSSProperties }) {
  const { isInstallable, install } = usePWA()

  if (!isInstallable) return null

  return (
    <button 
      onClick={install} 
      className={className || 'btn btn-accent'} 
      style={{ 
        display: 'inline-flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        gap: '6px',
        ...style 
      }}
      title="Install App"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18" style={{ flexShrink: 0 }}>
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      <span className="desktop-only" style={{ fontSize: 'inherit' }}>Install App</span>
    </button>
  )
}
