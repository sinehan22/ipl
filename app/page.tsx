import Link from 'next/link'
import Image from 'next/image'
import { getSession } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function LandingPage() {
  const session = await getSession()
  if (session) {
    if (session.is_admin) redirect('/admin')
    else redirect('/home')
  }

  return (
    <div className="landing-page">
      {/* Navbar */}
      <nav className="landing-nav">
        <div className="landing-container">
          <div className="landing-nav__content">
            <div className="landing-logo">
              <Image src="/IPL-Logo.png" alt="Logo" width={40} height={40} />
              <span>IPL T20 Poll</span>
            </div>
            <div className="landing-actions">
              <Link href="/login" className="landing-btn landing-btn--outline">Log In</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero">
        <div className="landing-container">
          <div className="hero__content">
            <div className="hero__badge">Season 2026 active</div>
            <h1 className="hero__title">
              The Ultimate <span className="text-gradient">IPL Prediction</span> Experience
            </h1>
            <p className="hero__description">
              Join thousands of cricket fans. Predict match winners, track your performance, 
              and climb the leaderboard in our high-stakes 2026 IPL Poll.
            </p>
            <div className="hero__actions">
              <Link href="/login" className="landing-btn landing-btn--primary">Start Predicting Now</Link>
              <div className="hero__stats">
                <div className="stat-item">
                  <div className="stat-value">50k+</div>
                  <div className="stat-label">Active Users</div>
                </div>
                <div className="stat-divider"></div>
                <div className="stat-item">
                  <div className="stat-value">₹10L+</div>
                  <div className="stat-label">Prize Pool</div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="hero__image">
             <div className="glass-card hero__preview">
                <div className="match-preview">
                  <div className="match-preview__teams">
                    <div className="team">
                      <Image src="/CSK.avif" alt="CSK" width={60} height={60} />
                      <span>CSK</span>
                    </div>
                    <div className="vs">VS</div>
                    <div className="team">
                      <Image src="/RCB.avif" alt="RCB" width={60} height={60} />
                      <span>RCB</span>
                    </div>
                  </div>
                  <div className="match-preview__poll">
                    <div className="poll-bar-container">
                      <div className="poll-bar fill-csk" style={{ width: '65%' }}></div>
                    </div>
                    <div className="poll-labels">
                      <span>65% predicted CSK</span>
                      <span>35% predicted RCB</span>
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="landing-container">
          <div className="section-header">
            <h2 className="section-title">Why Choose IPL Poll?</h2>
            <p className="section-subtitle">Engineered for the modern cricket fan with premium analytics and real-time updates.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon icon-1">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M2 12h20" /></svg>
              </div>
              <h3 className="feature-title">Real-time Polls</h3>
              <p className="feature-text">Cast your votes until the very last second before the first ball. Instant results after every match.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon icon-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 8v4l3 3" /></svg>
              </div>
              <h3 className="feature-title">Detailed Schedule</h3>
              <p className="feature-text">Never miss a match. Access the full 2026 season calendar with venue and timing details.</p>
            </div>

            <div className="feature-card">
              <div className="feature-icon icon-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z" /></svg>
              </div>
              <h3 className="feature-title">Global Leaderboard</h3>
              <p className="feature-text">Compete with friends and rivals. Track your accuracy and earn badges for winning streaks.</p>
            </div>
          </div>
        </div>
      </section>

      {/* App Promo */}
      <section className="app-promo">
        <div className="landing-container">
          <div className="app-promo__content glass-card">
            <div className="app-promo__text">
              <h2 className="promo-title">Take the Game Everywhere</h2>
              <p className="promo-desc">Install our Progressive Web App for instant access directly from your home screen. No App Store needed.</p>
              <div className="promo-actions">
                 <div className="app-badges">
                    <span className="badge-pwa">PWA Enabled</span>
                    <span className="badge-fast">Fast & Lite</span>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container">
          <div className="footer-content">
             <div className="footer-brand">
                <Image src="/IPL-Logo.png" alt="Logo" width={32} height={32} />
                <span>IPL Poll 2026</span>
             </div>
             <p className="copyright">© 2026 IPL T20 Bidding Platform. All rights reserved.</p>
             <div className="footer-links">
                <Link href="/login">Support</Link>
                <Link href="/login">Privacy</Link>
                <Link href="/login">Admin Login</Link>
             </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

