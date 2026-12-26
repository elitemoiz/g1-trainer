import React, { useCallback, useEffect, useMemo, useState } from 'react'
import type { AppRoute, QuestionCategory } from './types/trainer'
import { useTrainerStore } from './store/useTrainerStore'
import { ALL_QUESTIONS, CATEGORY_META } from './data/questions'
import { AppShell } from './components/layout/AppShell'
import { HomeView } from './views/HomeView'
import { ExamView } from './views/ExamView'
import { PracticeView } from './views/PracticeView'
import { FlashcardsView } from './views/FlashcardsView'
import { ReferenceView } from './views/ReferenceView'
import { SettingsView } from './views/SettingsView'

const VALID_ROUTES: AppRoute[] = [
  'home',
  'exam',
  'practice',
  'challenge',
  'flashcards',
  'reference',
  'settings',
]

const VALID_CATEGORIES = new Set<string>(CATEGORY_META.map((c) => c.id))

function parseHashRoute(): { route: AppRoute; sub?: string } {
  if (typeof window === 'undefined') return { route: 'home' }
  const cleaned = window.location.hash.replace(/^#\/?/, '').trim()
  if (!cleaned) return { route: 'home' }
  const [first, second] = cleaned.split('/')
  if (VALID_ROUTES.includes(first as AppRoute)) {
    return { route: first as AppRoute, sub: second }
  }
  return { route: 'home' }
}

export const App: React.FC = () => {
  const { state } = useTrainerStore()
  const [navState, setNavState] = useState<{ route: AppRoute; sub?: string }>(() =>
    parseHashRoute(),
  )
  const [hideMobileNav, setHideMobileNav] = useState(false)

  useEffect(() => {
    const onHashChange = () => {
      setNavState(parseHashRoute())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((route: AppRoute, sub?: string) => {
    const targetHash =
      route === 'home' ? '#/' : sub ? `#/${route}/${sub}` : `#/${route}`
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    } else {
      setNavState({ route, sub })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [])

  const challengeCount = useMemo(() => {
    let count = 0
    for (const q of ALL_QUESTIONS) {
      const p = state.progressById[q.id]
      if (p && (p.inChallengeBank || p.bookmarked)) count += 1
    }
    return count
  }, [state.progressById])

  const initialPracticeCategory: QuestionCategory | 'all' | undefined =
    navState.route === 'practice' && navState.sub
      ? navState.sub === 'all'
        ? 'all'
        : VALID_CATEGORIES.has(navState.sub)
          ? (navState.sub as QuestionCategory)
          : undefined
      : undefined

  const initialChallengeFilter: 'all' | 'missed' | 'bookmarked' =
    navState.route === 'challenge' &&
    (navState.sub === 'missed' || navState.sub === 'bookmarked')
      ? navState.sub
      : 'all'

  return (
    <AppShell
      route={navState.route}
      navigate={navigate}
      challengeCount={challengeCount}
      hideMobileNav={hideMobileNav}
    >
      {navState.route === 'home' && <HomeView navigate={navigate} />}
      {navState.route === 'exam' && (
        <ExamView navigate={navigate} onActiveChange={setHideMobileNav} />
      )}
      {navState.route === 'practice' && (
        <PracticeView
          key={`practice-${initialPracticeCategory ?? 'picker'}`}
          mode="practice"
          initialCategory={initialPracticeCategory}
          navigate={navigate}
          onActiveChange={setHideMobileNav}
        />
      )}
      {navState.route === 'challenge' && (
        <PracticeView
          key={`challenge-${initialChallengeFilter}`}
          mode="challenge"
          initialChallengeFilter={initialChallengeFilter}
          navigate={navigate}
          onActiveChange={setHideMobileNav}
        />
      )}
      {navState.route === 'flashcards' && <FlashcardsView />}
      {navState.route === 'reference' && <ReferenceView />}
      {navState.route === 'settings' && <SettingsView />}
    </AppShell>
  )
}

export default App
