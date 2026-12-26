import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import type {
  AppRoute,
  ExamSection,
  PreparedExamQuestion,
  Question,
  QuestionCategory,
} from '../types/trainer'
import { useTrainerStore } from '../store/useTrainerStore'
import {
  ALL_QUESTIONS,
  CATEGORY_META,
  getQuestionsByCategory,
  prepareShuffledQuestion,
  shuffleArray,
} from '../data/questions'
import { OntarioSignSvg } from '../components/signs/OntarioSignSvg'
import { CHALLENGE_GRADUATION_STREAK, triggerHaptic } from '../utils/storage'

type ChallengeFilter = 'all' | 'missed' | 'bookmarked'
type ChallengeSectionFilter = 'all' | ExamSection

interface PracticeViewProps {
  mode: 'practice' | 'challenge'
  initialCategory?: QuestionCategory | 'all'
  initialChallengeFilter?: ChallengeFilter
  navigate: (route: AppRoute, sub?: string) => void
  onActiveChange: (isActive: boolean) => void
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  mode,
  initialCategory,
  initialChallengeFilter = 'all',
  navigate,
  onActiveChange,
}) => {
  const { state, recordAnswer, toggleBookmark, markMastered } = useTrainerStore()

  const [selectedCategory, setSelectedCategory] = useState<QuestionCategory | 'all' | null>(
    mode === 'challenge' ? null : (initialCategory ?? null),
  )
  const [challengeFilter, setChallengeFilter] = useState<ChallengeFilter>(initialChallengeFilter)
  const [challengeSection, setChallengeSection] = useState<ChallengeSectionFilter>('all')
  const [queue, setQueue] = useState<PreparedExamQuestion[]>([])
  const [index, setIndex] = useState(0)
  const [pickedIndex, setPickedIndex] = useState<number | null>(null)
  const [wasInChallengeBeforeAnswer, setWasInChallengeBeforeAnswer] = useState(false)
  const [sessionCorrect, setSessionCorrect] = useState(0)
  const [sessionTotal, setSessionTotal] = useState(0)
  const [sessionDone, setSessionDone] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const rulesCategoryCount = useMemo(
    () => CATEGORY_META.filter((c) => c.section === 'rules').length,
    [],
  )
  const showKeycaps = state.preferences.showKeyboardHints

  const buildQueue = useCallback(
    (questions: Question[]) => {
      // Prioritize unseen & weak items while keeping unbiased randomized order within tiers
      const prioritized = questions
        .map((q) => {
          const p = state.progressById[q.id]
          const tier = !p || p.attempts === 0 ? 0 : p.inChallengeBank ? 1 : 2
          return { q, sortKey: tier + Math.random() * 0.9 }
        })
        .sort((a, b) => a.sortKey - b.sortKey)
        .map((item) => item.q)
      setQueue(prioritized.map((q) => prepareShuffledQuestion(q)))
      setIndex(0)
      setPickedIndex(null)
      setWasInChallengeBeforeAnswer(false)
      setSessionCorrect(0)
      setSessionTotal(0)
      setSessionDone(false)
      setShowExitConfirm(false)
    },
    [state.progressById],
  )

  const challengePools = useMemo(() => {
    const missed: Question[] = []
    const bookmarked: Question[] = []
    const all: Question[] = []
    for (const q of ALL_QUESTIONS) {
      const p = state.progressById[q.id]
      if (!p) continue
      if (p.inChallengeBank) missed.push(q)
      if (p.bookmarked) bookmarked.push(q)
      if (p.inChallengeBank || p.bookmarked) all.push(q)
    }
    return { all, missed, bookmarked }
  }, [state.progressById])

  const filteredChallengePool = useMemo(() => {
    const statusPool = challengePools[challengeFilter]
    if (challengeSection === 'all') return statusPool
    return statusPool.filter((q) => q.section === challengeSection)
  }, [challengePools, challengeFilter, challengeSection])

  const challengeSectionCounts = useMemo(() => {
    const statusPool = challengePools[challengeFilter]
    const signs = statusPool.filter((q) => q.section === 'signs').length
    const rules = statusPool.filter((q) => q.section === 'rules').length
    return { all: statusPool.length, signs, rules }
  }, [challengePools, challengeFilter])

  // Auto-start when entering with a specific category or in challenge mode
  useEffect(() => {
    if (mode === 'challenge') {
      setQueue(shuffleArray(filteredChallengePool).map((q) => prepareShuffledQuestion(q)))
      setIndex(0)
      setPickedIndex(null)
      setWasInChallengeBeforeAnswer(false)
      setSessionCorrect(0)
      setSessionTotal(0)
      setSessionDone(false)
      setShowExitConfirm(false)
      return
    }
    if (initialCategory) {
      setSelectedCategory(initialCategory)
      const qs =
        initialCategory === 'all' ? ALL_QUESTIONS : getQuestionsByCategory(initialCategory)
      buildQueue(qs)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, initialCategory, challengeFilter, challengeSection])

  const inQuiz =
    (mode === 'challenge' && queue.length > 0 && !sessionDone) ||
    (mode === 'practice' && selectedCategory !== null && queue.length > 0 && !sessionDone)

  useEffect(() => {
    onActiveChange(inQuiz)
    return () => onActiveChange(false)
  }, [inQuiz, onActiveChange])

  const startCategory = (cat: QuestionCategory | 'all') => {
    setSelectedCategory(cat)
    const qs = cat === 'all' ? ALL_QUESTIONS : getQuestionsByCategory(cat)
    buildQueue(qs)
  }

  const exitQuizNow = useCallback(() => {
    setShowExitConfirm(false)
    if (mode === 'challenge') {
      navigate('home')
    } else if (initialCategory) {
      setSelectedCategory(null)
      navigate('practice')
    } else {
      setSelectedCategory(null)
    }
  }, [initialCategory, mode, navigate])

  const currentItem = queue[index]

  const handleAnswer = useCallback(
    (optIdx: number) => {
      if (!currentItem || pickedIndex !== null) return
      const isCorrect = optIdx === currentItem.correctIndex
      const prevInChallenge = Boolean(state.progressById[currentItem.question.id]?.inChallengeBank)
      setWasInChallengeBeforeAnswer(prevInChallenge)
      setPickedIndex(optIdx)
      setSessionTotal((n) => n + 1)
      if (isCorrect) setSessionCorrect((n) => n + 1)
      recordAnswer(currentItem.question.id, isCorrect)
      triggerHaptic(state.preferences.hapticsEnabled, isCorrect ? 12 : [20, 35, 20])
    },
    [
      currentItem,
      pickedIndex,
      recordAnswer,
      state.preferences.hapticsEnabled,
      state.progressById,
    ],
  )

  const handleNext = useCallback(() => {
    if (pickedIndex === null) return
    if (index < queue.length - 1) {
      setIndex((i) => i + 1)
      setPickedIndex(null)
      setWasInChallengeBeforeAnswer(false)
    } else {
      setSessionDone(true)
    }
  }, [index, pickedIndex, queue.length])

  // Keyboard shortcuts (1-4 answer, Enter next, B bookmark, Esc exit confirm)
  useEffect(() => {
    if (!inQuiz || !currentItem) return
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') {
        e.preventDefault()
        if (sessionTotal === 0) {
          exitQuizNow()
        } else {
          setShowExitConfirm((v) => !v)
        }
        return
      }
      if (showExitConfirm) return
      if (pickedIndex === null && e.key >= '1' && e.key <= '4') {
        e.preventDefault()
        handleAnswer(Number(e.key) - 1)
      } else if (pickedIndex !== null && e.key === 'Enter') {
        e.preventDefault()
        handleNext()
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleBookmark(currentItem.question.id)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    currentItem,
    exitQuizNow,
    handleAnswer,
    handleNext,
    inQuiz,
    pickedIndex,
    sessionTotal,
    showExitConfirm,
    toggleBookmark,
  ])

  const renderChallengeFilterBars = (compact = false) => (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'all', label: `All Weak & Saved (${challengePools.all.length})` },
            { id: 'missed', label: `Missed Only (${challengePools.missed.length})` },
            { id: 'bookmarked', label: `Bookmarked Only (${challengePools.bookmarked.length})` },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setChallengeFilter(f.id)}
            className={`${
              compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
            } rounded-full font-semibold border transition-colors cursor-pointer ${
              challengeFilter === f.id
                ? 'bg-amber-accent text-obsidian border-amber-accent'
                : 'bg-obsidian text-stone-secondary border-border-subtle hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-mono text-stone-muted mr-0.5">Section:</span>
        {(
          [
            { id: 'all', label: `All (${challengeSectionCounts.all})` },
            { id: 'signs', label: `Signs (${challengeSectionCounts.signs})` },
            { id: 'rules', label: `Rules (${challengeSectionCounts.rules})` },
          ] as const
        ).map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => setChallengeSection(sec.id)}
            className={`${
              compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
            } rounded-lg font-mono font-semibold border transition-colors cursor-pointer ${
              challengeSection === sec.id
                ? 'bg-surface-elevated text-amber-bright border-amber-accent/50'
                : 'bg-obsidian/70 text-stone-muted border-border-subtle hover:text-ink'
            }`}
          >
            {sec.label}
          </button>
        ))}
      </div>
    </div>
  )

  // =========================================================================
  // CATEGORY PICKER SCREEN (Practice Mode without chosen category)
  // =========================================================================
  if (mode === 'practice' && selectedCategory === null) {
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Category Practice
          </h1>
          <p className="text-sm text-stone-secondary">
            Pick a focused Ontario MTO topic or drill the full {ALL_QUESTIONS.length}-question bank
            with instant explanations after every answer.
          </p>
        </div>

        <button
          type="button"
          onClick={() => startCategory('all')}
          className="w-full text-left rounded-2xl border border-amber-accent/40 bg-amber-soft/50 hover:border-amber-accent p-5 flex items-center justify-between gap-4 transition-colors cursor-pointer"
        >
          <div className="space-y-1">
            <div className="font-mono text-xs text-amber-bright uppercase tracking-wider">
              Smart Weak-Spot Mix
            </div>
            <div className="font-display font-bold text-lg text-ink">
              All {ALL_QUESTIONS.length} Ontario G1 Questions
            </div>
            <p className="text-xs sm:text-sm text-stone-secondary">
              Prioritizes unseen and missed questions across Road Signs and all {rulesCategoryCount}{' '}
              Rules categories.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-amber-bright shrink-0" />
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {CATEGORY_META.map((cat) => {
            const qs = getQuestionsByCategory(cat.id)
            let attempted = 0
            let totalCorrect = 0
            let totalAttempts = 0
            for (const q of qs) {
              const p = state.progressById[q.id]
              if (p && p.attempts > 0) {
                attempted += 1
                totalCorrect += p.correct
                totalAttempts += p.attempts
              }
            }
            const accuracy =
              totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => startCategory(cat.id)}
                className="text-left rounded-2xl border border-border-subtle bg-surface hover:bg-surface-elevated hover:border-border-strong p-5 space-y-2.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-stone-muted">
                    {cat.section === 'signs' ? 'Part 1 • Signs' : 'Part 2 • Rules'}
                  </span>
                  <span className="text-amber-bright">{qs.length} questions</span>
                </div>
                <div className="font-display font-bold text-base text-ink">{cat.title}</div>
                <p className="text-xs text-stone-secondary">{cat.description}</p>
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-muted">
                    <span>
                      {attempted}/{qs.length} practiced
                    </span>
                    <span className={accuracy >= 80 ? 'text-pass' : 'text-stone-secondary'}>
                      {attempted > 0 ? `${accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-obsidian overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        accuracy >= 80 ? 'bg-pass' : 'bg-amber-accent'
                      }`}
                      style={{
                        width: `${qs.length > 0 ? Math.round((attempted / qs.length) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  // =========================================================================
  // CHALLENGE BANK EMPTY STATE
  // =========================================================================
  if (mode === 'challenge' && queue.length === 0) {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <Flame className="w-6 h-6 text-amber-accent" />
            <h1 className="font-display text-2xl font-bold text-ink">Challenge Bank</h1>
          </div>
          {renderChallengeFilterBars(false)}
        </div>

        <div className="rounded-3xl border border-border-subtle bg-surface p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-pass-soft border border-pass/30 text-pass flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-ink">
              {challengeSection !== 'all' && challengePools[challengeFilter].length > 0
                ? `No ${challengeSection === 'signs' ? 'Road Signs' : 'Rules'} in This Filter`
                : challengeFilter === 'bookmarked'
                  ? 'No Bookmarked Questions Yet'
                  : 'Zero Weak Spots Queued!'}
            </h2>
            <p className="text-sm text-stone-secondary max-w-md mx-auto">
              Any question you miss in a mock exam or practice session is automatically tracked here
              until you answer it right {CHALLENGE_GRADUATION_STREAK} times in a row.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            {challengeSection !== 'all' && challengePools[challengeFilter].length > 0 && (
              <button
                type="button"
                onClick={() => setChallengeSection('all')}
                className="px-5 py-3 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm cursor-pointer"
              >
                Show All Sections ({challengePools[challengeFilter].length})
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('exam')}
              className="px-5 py-3 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm cursor-pointer"
            >
              Take a Mock Exam
            </button>
            <button
              type="button"
              onClick={() => navigate('practice')}
              className="px-5 py-3 rounded-2xl bg-surface-elevated border border-border-subtle text-sm font-semibold text-ink cursor-pointer"
            >
              Browse Categories
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // SESSION COMPLETE SUMMARY
  // =========================================================================
  if (sessionDone) {
    const pct = sessionTotal > 0 ? Math.round((sessionCorrect / sessionTotal) * 100) : 0
    return (
      <div className="max-w-xl mx-auto">
        <div className="rounded-3xl border border-border-subtle bg-surface p-7 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-soft border border-amber-accent/40 text-amber-bright flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-ink">Session Complete</h2>
            <p className="font-mono text-lg text-amber-bright">
              {sessionCorrect}/{sessionTotal} correct ({pct}%)
            </p>
            <p className="text-sm text-stone-secondary">
              {pct >= 80
                ? 'Strong accuracy — above Ontario’s 80% DriveTest pass line.'
                : 'Missed questions were saved to your Challenge Bank for targeted review.'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (mode === 'challenge') {
                  setQueue(
                    shuffleArray(filteredChallengePool).map((q) => prepareShuffledQuestion(q)),
                  )
                  setIndex(0)
                  setPickedIndex(null)
                  setWasInChallengeBeforeAnswer(false)
                  setSessionCorrect(0)
                  setSessionTotal(0)
                  setSessionDone(false)
                } else if (selectedCategory) {
                  startCategory(selectedCategory)
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Practice Again</span>
            </button>
            <button
              type="button"
              onClick={exitQuizNow}
              className="px-5 py-3 rounded-2xl bg-surface-elevated border border-border-subtle text-sm font-semibold text-ink cursor-pointer"
            >
              {mode === 'challenge' ? 'Back to Dashboard' : 'All Categories'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!currentItem) return null

  const progress = state.progressById[currentItem.question.id]
  const isBookmarked = Boolean(progress?.bookmarked)
  const isAnswered = pickedIndex !== null
  const answeredCorrectly = pickedIndex === currentItem.correctIndex
  const justGraduated =
    isAnswered && answeredCorrectly && wasInChallengeBeforeAnswer && !progress?.inChallengeBank
  const activeCatMeta = CATEGORY_META.find((c) => c.id === currentItem.question.category)

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-4">
      {/* Top Quiz Header */}
      <div className="rounded-2xl border border-border-subtle bg-surface px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (sessionTotal === 0) {
                  exitQuizNow()
                } else {
                  setShowExitConfirm((v) => !v)
                }
              }}
              className="inline-flex items-center gap-1 p-1.5 -ml-1 rounded-lg text-stone-secondary hover:text-ink hover:bg-surface-elevated cursor-pointer"
              aria-label="Exit practice session"
            >
              <ArrowLeft className="w-4 h-4" />
              {showKeycaps && (
                <kbd className="hidden sm:pointer-fine:inline-flex items-center px-1 rounded bg-obsidian border border-border-subtle font-mono text-[10px] text-stone-muted">
                  Esc
                </kbd>
              )}
            </button>
            <span className="font-display font-bold text-sm text-ink">
              {mode === 'challenge'
                ? 'Challenge Bank'
                : selectedCategory === 'all'
                  ? `All ${ALL_QUESTIONS.length} Questions`
                  : activeCatMeta?.title}
            </span>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="text-pass">{sessionCorrect}✓</span>
            <span className="text-stone-muted">•</span>
            <span className="text-stone-secondary">
              {index + 1}/{queue.length}
            </span>
          </div>
        </div>

        {/* Exit Confirmation Guard */}
        {showExitConfirm && (
          <div
            role="alertdialog"
            aria-label="Exit practice confirmation"
            className="rounded-xl border border-amber-accent/40 bg-amber-soft/70 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-slide-in"
          >
            <span className="text-xs text-ink">
              Leave this drill? Your answers so far are already saved locally.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-strong text-xs font-semibold text-ink cursor-pointer"
              >
                Keep Drilling
              </button>
              <button
                type="button"
                onClick={exitQuizNow}
                className="px-3 py-1.5 rounded-lg bg-amber-accent text-obsidian text-xs font-bold cursor-pointer"
              >
                Exit
              </button>
            </div>
          </div>
        )}

        {mode === 'challenge' && renderChallengeFilterBars(true)}

        <div className="h-1.5 rounded-full bg-obsidian overflow-hidden">
          <div
            className="h-full bg-amber-accent rounded-full transition-all duration-200"
            style={{ width: `${((index + 1) / queue.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <article className="rounded-3xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-stone-muted">
            {activeCatMeta?.shortTitle ?? currentItem.question.category}
          </span>
          {justGraduated ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pass-soft border border-pass/40 text-pass font-mono text-[11px] font-semibold">
              <Sparkles className="w-3 h-3" />
              <span>Mastered ({CHALLENGE_GRADUATION_STREAK}/{CHALLENGE_GRADUATION_STREAK})</span>
            </span>
          ) : (
            progress?.inChallengeBank && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-soft border border-amber-accent/40 text-amber-bright font-mono text-[11px]">
                <Flame className="w-3 h-3" />
                <span>
                  {progress.consecutiveCorrect}/{CHALLENGE_GRADUATION_STREAK} to master
                </span>
                <span className="inline-flex items-center gap-0.5 ml-0.5" aria-hidden="true">
                  {Array.from({ length: CHALLENGE_GRADUATION_STREAK }).map((_, dotIdx) => (
                    <span
                      key={dotIdx}
                      className={`w-1.5 h-1.5 rounded-full ${
                        dotIdx < progress.consecutiveCorrect ? 'bg-pass' : 'bg-stone-muted/50'
                      }`}
                    />
                  ))}
                </span>
              </span>
            )
          )}
        </div>

        {currentItem.question.signId && (
          <div className="sign-pedestal rounded-2xl border border-border-subtle/80 py-6 px-4 flex items-center justify-center">
            <OntarioSignSvg
              signId={currentItem.question.signId}
              className="w-40 h-40 sm:w-44 sm:h-44 drop-shadow-md"
            />
          </div>
        )}

        <h2 className="font-display text-lg sm:text-xl font-bold text-ink leading-snug">
          {currentItem.question.prompt}
        </h2>

        {/* Options */}
        <div className="space-y-2.5">
          {currentItem.options.map((optText, idx) => {
            const isPicked = pickedIndex === idx
            const isCorrectOpt = idx === currentItem.correctIndex
            let style =
              'bg-surface-elevated/70 border-border-subtle text-stone-secondary hover:text-ink hover:border-border-strong'
            if (isAnswered) {
              if (isCorrectOpt) {
                style = 'bg-pass-soft/85 border-pass text-ink'
              } else if (isPicked && !isCorrectOpt) {
                style = 'bg-fail-soft/85 border-fail text-ink'
              } else {
                style = 'bg-surface-elevated/35 border-border-subtle/60 text-stone-muted opacity-65'
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleAnswer(idx)}
                className={`w-full text-left rounded-2xl border px-4 py-3.5 transition-all flex items-start gap-3 ${style} ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${
                    isAnswered && isCorrectOpt
                      ? 'bg-pass text-obsidian border-pass'
                      : isAnswered && isPicked
                        ? 'bg-fail text-obsidian border-fail'
                        : 'bg-obsidian text-stone-muted border-border-subtle'
                  }`}
                >
                  {isAnswered && isCorrectOpt ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : isAnswered && isPicked ? (
                    <XCircle className="w-4 h-4" />
                  ) : showKeycaps ? (
                    <>
                      <span className="hidden pointer-fine:inline">{idx + 1}</span>
                      <span className="pointer-fine:hidden">{String.fromCharCode(65 + idx)}</span>
                    </>
                  ) : (
                    String.fromCharCode(65 + idx)
                  )}
                </span>
                <span className="text-sm sm:text-base leading-snug">{optText}</span>
              </button>
            )
          })}
        </div>

        {/* Instant Plain-English Explanation */}
        {isAnswered && (
          <div
            className={`rounded-2xl border p-4 space-y-2.5 animate-slide-in ${
              answeredCorrectly
                ? 'bg-pass-soft/50 border-pass/35'
                : 'bg-fail-soft/50 border-fail/35'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-1.5 font-display font-bold text-sm ${
                  answeredCorrectly ? 'text-pass' : 'text-fail'
                }`}
              >
                {answeredCorrectly ? (
                  justGraduated ? (
                    <>
                      <Sparkles className="w-4 h-4" /> Mastered! Graduated from Challenge Bank
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" /> Correct!
                    </>
                  )
                ) : (
                  <>
                    <XCircle className="w-4 h-4" /> Not quite — saved to Challenge Bank
                  </>
                )}
              </span>

              {progress?.inChallengeBank && (
                <button
                  type="button"
                  onClick={() => markMastered(currentItem.question.id)}
                  className="text-xs font-semibold text-amber-bright hover:underline cursor-pointer"
                >
                  Mark Mastered
                </button>
              )}
            </div>
            <p className="text-sm text-ink/95 leading-relaxed">
              {currentItem.question.explanation}
            </p>
            <div className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-elevated/90 border border-border-subtle text-[11px] font-mono text-stone-secondary">
              MTO Ref: {currentItem.question.handbookRef}
            </div>
          </div>
        )}
      </article>

      {/* Bottom Thumb Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-obsidian/95 backdrop-blur-md pb-safe">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => toggleBookmark(currentItem.question.id)}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-amber-soft text-amber-bright border-amber-accent/50'
                : 'bg-surface-elevated text-stone-secondary border-border-subtle hover:text-ink'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
            {showKeycaps && (
              <kbd className="hidden sm:pointer-fine:inline-flex items-center px-1.5 py-0.5 rounded bg-obsidian/70 border border-border-subtle font-mono text-[10px] text-stone-muted">
                B
              </kbd>
            )}
          </button>

          <button
            type="button"
            disabled={!isAnswered}
            onClick={handleNext}
            className="flex-1 sm:flex-none sm:min-w-48 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>{index === queue.length - 1 ? 'Finish Session' : 'Next Question'}</span>
            {showKeycaps && (
              <kbd className="hidden sm:pointer-fine:inline-flex items-center px-1.5 py-0.5 rounded bg-obsidian/20 border border-obsidian/25 font-mono text-[10px] text-obsidian">
                Enter
              </kbd>
            )}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
