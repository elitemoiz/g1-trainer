import React, { useMemo } from 'react'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Flame,
  Hash,
  Layers,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import type { AppRoute, QuestionCategory } from '../types/trainer'
import { useTrainerStore } from '../store/useTrainerStore'
import {
  ALL_QUESTIONS,
  CATEGORY_META,
  RULES_QUESTIONS,
  SIGN_QUESTIONS,
  getQuestionsByCategory,
} from '../data/questions'
import { SIGNS } from '../data/signs'
import { EXAM_PASS_THRESHOLD, EXAM_SECTION_COUNT, formatDuration } from '../utils/storage'

interface HomeViewProps {
  navigate: (route: AppRoute, sub?: string) => void
}

function calcSectionAccuracy(
  questionIds: string[],
  progressById: ReturnType<typeof useTrainerStore>['state']['progressById'],
) {
  let attempted = 0
  let correctTotal = 0
  let attemptsTotal = 0

  for (const id of questionIds) {
    const p = progressById[id]
    if (p && p.attempts > 0) {
      attempted += 1
      correctTotal += p.correct
      attemptsTotal += p.attempts
    }
  }

  const accuracy = attemptsTotal > 0 ? Math.round((correctTotal / attemptsTotal) * 100) : 0
  return { attempted, total: questionIds.length, accuracy }
}

export const HomeView: React.FC<HomeViewProps> = ({ navigate }) => {
  const { state, canInstallPwa, promptPwaInstall, isStandalone } = useTrainerStore()

  const signsStats = useMemo(
    () => calcSectionAccuracy(SIGN_QUESTIONS.map((q) => q.id), state.progressById),
    [state.progressById],
  )

  const rulesStats = useMemo(
    () => calcSectionAccuracy(RULES_QUESTIONS.map((q) => q.id), state.progressById),
    [state.progressById],
  )

  const challengeBreakdown = useMemo(() => {
    let missed = 0
    let bookmarked = 0
    let total = 0
    for (const q of ALL_QUESTIONS) {
      const p = state.progressById[q.id]
      if (!p) continue
      if (p.inChallengeBank) missed += 1
      if (p.bookmarked) bookmarked += 1
      if (p.inChallengeBank || p.bookmarked) total += 1
    }
    return { missed, bookmarked, total }
  }, [state.progressById])

  const knownCardsCount = useMemo(
    () => SIGNS.filter((s) => state.cardStatusBySignId[s.id] === 'known').length,
    [state.cardStatusBySignId],
  )

  const recentExams = state.examHistory.slice(0, 4)
  const passPercent = Math.round((EXAM_PASS_THRESHOLD / EXAM_SECTION_COUNT) * 100)

  const openCategory = (catId: QuestionCategory) => {
    navigate('practice', catId)
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Install Banner (Only when browser exposes native PWA prompt) */}
      {canInstallPwa && (
        <div className="rounded-2xl border border-amber-accent/35 bg-amber-soft/75 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-accent/15 text-amber-bright flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">
                Install G1 Ontario for full-screen offline study
              </p>
              <p className="text-xs text-stone-secondary">
                Works 100% offline in Airplane Mode with zero ads and local progress tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void promptPwaInstall()}
            className="px-4 py-2 rounded-xl bg-amber-accent hover:bg-amber-bright text-obsidian font-semibold text-sm transition-colors shrink-0 cursor-pointer"
          >
            Install App
          </button>
        </div>
      )}

      {/* Hero DriveTest Mock Exam Card */}
      <section className="rounded-3xl border border-border-subtle bg-surface p-5 sm:p-7 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-elevated border border-border-subtle text-xs font-medium text-amber-bright">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Ontario MTO Handbook • 2026 Verified</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Authentic DriveTest G1 Exam Simulator
            </h1>
            <p className="text-sm sm:text-base text-stone-secondary leading-relaxed">
              Untimed {EXAM_SECTION_COUNT * 2}-question exam split cleanly into{' '}
              <span className="text-ink font-medium">{EXAM_SECTION_COUNT} Road Signs</span> +{' '}
              <span className="text-ink font-medium">{EXAM_SECTION_COUNT} Rules of the Road</span>.
              Graded independently against the official{' '}
              <span className="font-mono text-amber-bright">
                {EXAM_PASS_THRESHOLD}/{EXAM_SECTION_COUNT} ({passPercent}%)
              </span>{' '}
              pass bar per section.
            </p>
            <p className="text-xs text-stone-muted font-mono">
              Bank: {ALL_QUESTIONS.length} verified questions • {SIGNS.length} custom local SVG signs
              {isStandalone ? ' • Installed PWA' : ''}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 shrink-0 md:min-w-60">
            <button
              type="button"
              onClick={() => navigate('exam')}
              className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-base transition-colors shadow-lg shadow-amber-accent/15 cursor-pointer"
            >
              <ClipboardCheck className="w-5 h-5" />
              <span>Start Mock Exam</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigate('flashcards')}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                <Layers className="w-4 h-4 text-amber-accent" />
                <span>Sign Cards ({SIGNS.length})</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('reference')}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                <Hash className="w-4 h-4 text-amber-accent" />
                <span>Numbers Sheet</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dual DriveTest Readiness Bars */}
        <div className="mt-6 pt-5 border-t border-border-subtle space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-stone-muted">
            <span>Section Readiness</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-0.5 h-3 bg-ink/80 rounded-full" />
              <span>{passPercent}% official pass line</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            { label: 'Part 1: Road Signs Readiness', stats: signsStats },
            { label: 'Part 2: Rules of the Road Readiness', stats: rulesStats },
          ].map((part) => {
            const meetsBar = part.stats.attempted > 0 && part.stats.accuracy >= passPercent
            return (
              <div key={part.label} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-stone-secondary">{part.label}</span>
                  <span className="font-mono font-semibold text-ink">
                    {part.stats.attempted > 0 ? (
                      <>
                        <span className={meetsBar ? 'text-pass' : 'text-amber-bright'}>
                          {part.stats.accuracy}%
                        </span>
                        <span className="text-stone-muted font-normal">
                          {' '}
                          ({part.stats.attempted}/{part.stats.total} seen)
                        </span>
                      </>
                    ) : (
                      <span className="text-stone-muted">0/{part.stats.total} seen</span>
                    )}
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      meetsBar ? 'bg-pass' : 'bg-amber-accent'
                    }`}
                    style={{ width: `${part.stats.accuracy}%` }}
                  />
                  {/* Official Pass Threshold Marker */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-ink/80"
                    style={{ left: `${passPercent}%` }}
                    title={`${passPercent}% official DriveTest pass mark`}
                  />
                </div>
              </div>
            )
          })}
          </div>
        </div>
      </section>

      {/* Challenge Bank + Flashcards Quick Row */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => navigate('challenge')}
          className={`text-left rounded-2xl border p-5 transition-colors cursor-pointer flex items-center justify-between gap-4 ${
            challengeBreakdown.total > 0
              ? 'border-amber-accent/40 bg-amber-soft/50 hover:border-amber-accent'
              : 'border-border-subtle bg-surface hover:border-border-strong'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Flame
                className={`w-5 h-5 ${
                  challengeBreakdown.total > 0 ? 'text-amber-bright' : 'text-stone-muted'
                }`}
              />
              <h2 className="font-display font-bold text-base text-ink">Challenge Bank</h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-surface-elevated border border-border-subtle text-amber-bright">
                {challengeBreakdown.total}
              </span>
            </div>
            {challengeBreakdown.total > 0 ? (
              <p className="text-xs text-stone-secondary">
                {challengeBreakdown.missed} weak spot{challengeBreakdown.missed === 1 ? '' : 's'} +{' '}
                {challengeBreakdown.bookmarked} bookmarked. Get 2 right in a row to graduate a weak
                question out.
              </p>
            ) : (
              <p className="text-xs text-stone-secondary">
                Zero weak spots queued — missed or bookmarked questions automatically appear here.
              </p>
            )}
          </div>
          <ArrowRight className="w-5 h-5 text-stone-secondary shrink-0" />
        </button>

        <button
          type="button"
          onClick={() => navigate('flashcards')}
          className="text-left rounded-2xl border border-border-subtle bg-surface hover:border-border-strong p-5 transition-colors cursor-pointer flex items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-accent" />
              <h2 className="font-display font-bold text-base text-ink">
                Road Sign Flashcards
              </h2>
              <span className="font-mono text-xs px-2 py-0.5 rounded-full bg-surface-elevated border border-border-subtle text-stone-secondary">
                {knownCardsCount}/{SIGNS.length} known
              </span>
            </div>
            <p className="text-xs text-stone-secondary">
              Swipe and flip all {SIGNS.length} crisp local vector Ontario signs with shape/colour
              memory cues.
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-stone-secondary shrink-0" />
        </button>
      </section>

      {/* 6 Category Practice Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-ink">Practice by Category</h2>
            <p className="text-xs text-stone-secondary">
              Instant plain-English explanations after every answer • {ALL_QUESTIONS.length} total
              questions
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('practice')}
            className="text-xs font-semibold text-amber-bright hover:underline cursor-pointer"
          >
            All Categories →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CATEGORY_META.map((cat) => {
            const qs = getQuestionsByCategory(cat.id)
            const stats = calcSectionAccuracy(
              qs.map((q) => q.id),
              state.progressById,
            )
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => openCategory(cat.id)}
                className="text-left rounded-2xl border border-border-subtle bg-surface hover:bg-surface-elevated hover:border-border-strong p-4 transition-colors flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-stone-muted">
                      {cat.section === 'signs' ? 'Part 1 • Signs' : 'Part 2 • Rules'}
                    </span>
                    <span className="font-mono text-xs text-amber-bright">{qs.length} Qs</span>
                  </div>
                  <h3 className="font-display font-bold text-sm text-ink group-hover:text-amber-bright transition-colors flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-amber-accent shrink-0" />
                    <span>{cat.title}</span>
                  </h3>
                  <p className="text-xs text-stone-secondary line-clamp-2">{cat.description}</p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-stone-muted">
                    <span>
                      {stats.attempted}/{stats.total} practiced
                    </span>
                    <span className={stats.accuracy >= 80 ? 'text-pass' : 'text-stone-secondary'}>
                      {stats.attempted > 0 ? `${stats.accuracy}%` : '—'}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-obsidian overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        stats.accuracy >= 80 ? 'bg-pass' : 'bg-amber-accent'
                      }`}
                      style={{
                        width: `${
                          stats.total > 0 ? Math.round((stats.attempted / stats.total) * 100) : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Recent Exam History */}
      <section className="space-y-3">
        <h2 className="font-display font-bold text-lg text-ink">Recent Mock Exams</h2>
        {recentExams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-subtle bg-surface/50 px-5 py-6 text-center space-y-2">
            <p className="text-sm text-stone-secondary">
              No mock exams completed yet. Take your first {EXAM_SECTION_COUNT * 2}-question DriveTest
              simulation to track section-by-section readiness.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentExams.map((attempt) => {
              const dateLabel = new Date(attempt.completedAt).toLocaleDateString('en-CA', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
              return (
                <div
                  key={attempt.id}
                  className="rounded-2xl border border-border-subtle bg-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    {attempt.overallPassed ? (
                      <CheckCircle2 className="w-5 h-5 text-pass shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-fail shrink-0" />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-display font-bold text-sm ${
                            attempt.overallPassed ? 'text-pass' : 'text-fail'
                          }`}
                        >
                          {attempt.overallPassed ? 'PASSED' : 'DID NOT PASS'}
                        </span>
                        <span className="text-xs text-stone-muted">• {dateLabel}</span>
                        <span className="text-xs font-mono text-stone-muted">
                          • {formatDuration(attempt.durationSec)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-xs font-mono">
                        <span
                          className={`px-2 py-0.5 rounded-md border ${
                            attempt.signsPassed
                              ? 'bg-pass-soft text-pass border-pass/30'
                              : 'bg-fail-soft text-fail border-fail/30'
                          }`}
                        >
                          Signs {attempt.signsScore}/{attempt.signsTotal}{' '}
                          {attempt.signsPassed ? 'PASS' : 'FAIL'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border ${
                            attempt.rulesPassed
                              ? 'bg-pass-soft text-pass border-pass/30'
                              : 'bg-fail-soft text-fail border-fail/30'
                          }`}
                        >
                          Rules {attempt.rulesScore}/{attempt.rulesTotal}{' '}
                          {attempt.rulesPassed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
