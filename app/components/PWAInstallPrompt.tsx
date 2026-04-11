'use client'

import { useState } from 'react'
import { usePWA } from '../context/PWAContext'
import Image from 'next/image'

export function PWAInstallPrompt() {
  const { isInstallable, install } = usePWA()
  const [dismissed, setDismissed] = useState(false)

  if (!isInstallable || dismissed) return null

  return (
    <div className="pwa-banner">
      <div className="pwa-banner__content">
        <div className="pwa-banner__logo">
          <Image src="/IPL-Logo.png" alt="Logo" width={32} height={32} />
        </div>
        <div className="pwa-banner__text">
          <div className="pwa-banner__title">IPL T20 Poll</div>
          <div className="pwa-banner__sub">Install for the best experience</div>
        </div>
        <div className="pwa-banner__actions">
          <button className="pwa-banner__btn-close" onClick={() => setDismissed(true)}>Not now</button>
          <button className="pwa-banner__btn-install" onClick={install}>Install</button>
        </div>
      </div>
    </div>
  )
}
