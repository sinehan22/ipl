'use client'

import { useState, useEffect } from 'react'
import { usePWA } from '../context/PWAContext'
import Image from 'next/image'

export function PWAInstallPrompt() {
  const { isInstallable, install } = usePWA()
  const [dismissed, setDismissed] = useState(true) // Start dismissed to avoid flicker

  useEffect(() => {
    const isDismissed = sessionStorage.getItem('pwa-prompt-dismissed')
    if (!isDismissed) {
      setDismissed(false)
    }
  }, [])

  const handleDismiss = () => {
    setDismissed(true)
    sessionStorage.setItem('pwa-prompt-dismissed', 'true')
  }

  if (!isInstallable || dismissed) return null

  return (
    <div className="pwa-banner">
      <div className="pwa-banner__content">
        <div className="pwa-banner__logo">
          <Image src="/IPL-Logo.png" alt="Logo" width={32} height={32} />
        </div>
        <div className="pwa-banner__text">
          <div className="pwa-banner__title">IPL T20 Poll App</div>
          <div className="pwa-banner__sub">Install for real-time score updates</div>
        </div>
        <div className="pwa-banner__actions">
          <button className="pwa-banner__btn-close" onClick={handleDismiss}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
          <button className="pwa-banner__btn-install" onClick={install}>Install</button>
        </div>
      </div>
    </div>
  )
}
