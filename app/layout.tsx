import type { Metadata, Viewport } from 'next'
import './globals.css'
import { PWAProvider } from './context/PWAContext'
import { PWAInstallPrompt } from './components/PWAInstallPrompt'

export const metadata: Metadata = {
  metadataBase: new URL('https://ipl-infra.vercel.app'),
  title: 'IPL T20 Poll 2026',
  description: 'Predict match winners and track your stats — IPL T20 2026 Poll App',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'IPL T20 Poll',
    statusBarStyle: 'black-translucent',
  },
  icons: {
    icon: '/IPL-Logo.png',
    apple: '/IPL-Logo.png',
  },
  openGraph: {
    title: 'IPL T20 Poll 2026',
    description: 'Predict match winners and track your stats — IPL T20 2026 Poll App',
    images: [{ url: '/IPL-Logo.png' }],
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#1a56db',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                var t = localStorage.getItem('theme') || 'dark';
                document.documentElement.setAttribute('data-theme', t);
              })();
            `,
          }}
        />
      </head>
      <body>
        <PWAProvider>
          <PWAInstallPrompt />
          {children}
        </PWAProvider>
      </body>
    </html>
  )
}
