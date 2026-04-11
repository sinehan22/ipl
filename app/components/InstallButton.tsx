'use client'

import { useState, useEffect } from 'react'

export function InstallButton({ className = '', style = {} }: { className?: string, style?: React.CSSProperties }) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Check if already installable
    if ((window as any).deferredPrompt) {
      setShow(true)
    }

    const handler = () => {
      setShow(true)
    }

    window.addEventListener('pwa-install-available', handler)
    
    // Also check if already in standalone mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setShow(false)
    }

    return () => window.removeEventListener('pwa-install-available', handler)
  }, [])

  async function handleInstall() {
    const promptEvent = (window as any).deferredPrompt
    if (!promptEvent) return

    // Show the install prompt
    promptEvent.prompt()

    // Wait for the user to respond to the prompt
    const { outcome } = await promptEvent.userChoice
    console.log(`User response to the install prompt: ${outcome}`)

    // We've used the prompt, and can't use it again, throw it away
    ;(window as any).deferredPrompt = null
    setShow(false)
  }

  if (!show) return null

  return (
    <button 
      onClick={handleInstall} 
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
      <span className="mobile-only" style={{ fontSize: 'inherit' }}>Install</span>
    </button>
  )
}
