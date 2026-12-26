import React from 'react'
import {
  BookOpen,
  ClipboardCheck,
  Flame,
  Hash,
  Home,
  Layers,
  Settings,
  WifiOff,
} from 'lucide-react'
import type { AppRoute } from '../../types/trainer'
import { useTrainerStore } from '../../store/useTrainerStore'

interface AppShellProps {
  route: AppRoute
  navigate: (route: AppRoute, sub?: string) => void
  challengeCount: number
  hideMobileNav?: boolean
  children: React.ReactNode
}

function BrandShieldIcon() {
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#16181C" stroke="#2A2E37" strokeWidth="1.5" />
      <path
        d="M8.5 7.5 H27.5 Q29 7.5 29 9 V17.5 C29 24 23.5 28 18 30 C12.5 28 7 24 7 17.5 V9 Q7 7.5 8.5 7.5 Z"
        fill="#1E2127"
        stroke="#F59E0B"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <text
        x="18"
        y="21.5"
        textAnchor="middle"
        fontFamily="Space Grotesk Variable, system-ui, sans-serif"
        fontWeight="800"
        fontSize="11.5"
        fill="#ECEAE4"
      >
        G1
      </text>
    </svg>
  )
}

export const AppShell: React.FC<AppShellProps> = ({
  route,
  navigate,
  challengeCount,
  hideMobileNav = false,
  children,
}) => {
  const { isOnline } = useTrainerStore()

  const desktopNav: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { id: 'exam', label: 'Mock Exam', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'practice', label: 'Practice', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'flashcards', label: 'Sign Cards', icon: <Layers className="w-4 h-4" /> },
    { id: 'reference', label: 'Numbers', icon: <Hash className="w-4 h-4" /> },
  ]

  const mobileNav: Array<{ id: AppRoute; label: string; icon: React.ReactNode }> = [
    { id: 'home', label: 'Home', icon: <Home className="w-5 h-5" /> },
    { id: 'practice', label: 'Practice', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'flashcards', label: 'Signs', icon: <Layers className="w-5 h-5" /> },
    { id: 'reference', label: 'Numbers', icon: <Hash className="w-5 h-5" /> },
    { id: 'settings', label: 'More', icon: <Settings className="w-5 h-5" /> },
  ]

  return (
    <div className="min-h-dvh flex flex-col bg-obsidian text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-border-subtle/80 bg-obsidian/92 backdrop-blur-md pt-safe md:pt-0">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <BrandShieldIcon />
            <div className="leading-tight">
              <div className="font-display font-bold text-sm sm:text-base tracking-tight text-ink group-hover:text-amber-bright transition-colors">
                G1 Drive Ontario
              </div>
              <div className="text-[11px] text-stone-muted hidden sm:block">
                MTO Handbook Trainer
              </div>
            </div>
          </button>

          {/* Desktop Primary Nav */}
          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            {desktopNav.map((item) => {
              const active = route === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigate(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-surface-elevated text-amber-bright border border-border-strong'
                      : 'text-stone-secondary hover:text-ink hover:bg-surface'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2">
            {!isOnline && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-surface-elevated border border-border-subtle text-stone-secondary"
                title="Running offline from local cache"
              >
                <WifiOff className="w-3.5 h-3.5 text-amber-accent" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => navigate('challenge')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                route === 'challenge'
                  ? 'bg-amber-accent text-obsidian border-amber-accent'
                  : challengeCount > 0
                    ? 'bg-amber-soft text-amber-bright border-amber-accent/40 hover:border-amber-accent'
                    : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
              }`}
              title="Open Challenge Bank (missed & bookmarked questions)"
            >
              <Flame className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Challenge</span>
              <span className="font-mono">{challengeCount}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('settings')}
              aria-label="Settings and offline backup"
              className={`hidden md:inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors cursor-pointer ${
                route === 'settings'
                  ? 'bg-surface-elevated text-amber-bright border-border-strong'
                  : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full mx-auto px-4 pt-5 ${
          hideMobileNav ? 'pb-8' : 'pb-24 md:pb-10'
        }`}
      >
        {children}
      </main>

      {/* Mobile Bottom Thumb Navigation */}
      {!hideMobileNav && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-obsidian/95 backdrop-blur-md pb-safe"
        >
          <div className="grid grid-cols-5 h-15 max-w-lg mx-auto">
            {mobileNav.map((item) => {
              const active =
                route === item.id || (item.id === 'practice' && route === 'challenge')
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigate(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                    active ? 'text-amber-bright' : 'text-stone-muted hover:text-stone-secondary'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </div>
  )
}
