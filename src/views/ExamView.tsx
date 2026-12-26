import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Grid2x2,
  RotateCcw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import type { AppRoute, ExamAttempt, PreparedExamQuestion } from '../types/trainer'
import { useTrainerStore } from '../store/useTrainerStore'
import { ALL_QUESTIONS, CATEGORY_META, buildDriveTestExam } from '../data/questions'
import { OntarioSignSvg } from '../components/signs/OntarioSignSvg'
import {
  EXAM_PASS_THRESHOLD,
  EXAM_SECTION_COUNT,
  formatDuration,
  scoreDriveTestExam,
  triggerHaptic,
} from '../utils/storage'

interface ExamViewProps {
  navigate: (route: AppRoute, sub?: string) => void
  onActiveChange: (isActive: boolean) => void
}

type ExamStage = 'intro' | 'part1-signs' | 'intermission' | 'part2-rules' | 'results'
type ReviewFilter = 'all' | 'missed' | 'signs' | 'rules'

export const ExamView: React.FC<ExamViewProps> = ({ navigate, onActiveChange }) => {
  const { state, saveExamAttempt, toggleBookmark } = useTrainerStore()
  const [stage, setStage] = useState<ExamStage>('intro')
  const [examData, setExamData] = useState<{
    signs: PreparedExamQuestion[]
    rules: PreparedExamQuestion[]
  } | null>(null)
  const [partIndex, setPartIndex] = useState(0)
  const [selectedByQId, setSelectedByQId] = useState<Record<string, number>>({})
  const [showNavGrid, setShowNavGrid] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)
  const [latestAttempt, setLatestAttempt] = useState<ExamAttempt | null>(null)
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all')
  const [unansweredWarning, setUnansweredWarning] = useState(false)
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const rulesCategoryCount = useMemo(
    () => CATEGORY_META.filter((c) => c.section === 'rules').length,
    [],
  )
  const passPercent = Math.round((EXAM_PASS_THRESHOLD / EXAM_SECTION_COUNT) * 100)

  const isRunning = stage === 'part1-signs' || stage === 'part2-rules'
  const showKeycaps = state.preferences.showKeyboardHints

  useEffect(() => {
    onActiveChange(stage !== 'intro' && stage !== 'results')
    return () => onActiveChange(false)
  }, [stage, onActiveChange])

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRunning])

  const startNewExam = useCallback(() => {
    const built = buildDriveTestExam(state.progressById)
    setExamData(built)
    setSelectedByQId({})
    setPartIndex(0)
    setElapsedSec(0)
    setLatestAttempt(null)
    setShowNavGrid(false)
    setUnansweredWarning(false)
    setShowExitConfirm(false)
    setStage('part1-signs')
  }, [state.progressById])

  const currentList = useMemo(() => {
    if (!examData) return []
    return stage === 'part1-signs' ? examData.signs : examData.rules
  }, [examData, stage])

  const currentItem = currentList[partIndex]

  const currentUnansweredCount = useMemo(() => {
    return currentList.filter((item) => selectedByQId[item.question.id] === undefined).length
  }, [currentList, selectedByQId])

  const selectOption = useCallback(
    (optIdx: number) => {
      if (!currentItem) return
      triggerHaptic(state.preferences.hapticsEnabled, 10)
      setSelectedByQId((prev) => ({
        ...prev,
        [currentItem.question.id]: optIdx,
      }))
      setUnansweredWarning(false)
    },
    [currentItem, state.preferences.hapticsEnabled],
  )

  const finishPartOrExam = useCallback(
    (force = false) => {
      if (!examData) return
      if (!force && currentUnansweredCount > 0) {
        setUnansweredWarning(true)
        return
      }
      setUnansweredWarning(false)
      setShowNavGrid(false)
      setShowExitConfirm(false)

      if (stage === 'part1-signs') {
        setStage('intermission')
        setPartIndex(0)
        return
      }

      if (stage === 'part2-rules') {
        const allItems = [...examData.signs, ...examData.rules]
        const records = allItems.map((item) => {
          const selected = selectedByQId[item.question.id] ?? -1
          return {
            questionId: item.question.id,
            section: item.question.section,
            selectedIndex: selected,
            correctIndex: item.correctIndex,
            isCorrect: selected === item.correctIndex,
          }
        })
        const attempt = scoreDriveTestExam(records, elapsedSec)
        saveExamAttempt(attempt)
        setLatestAttempt(attempt)
        setReviewFilter(attempt.overallPassed ? 'all' : 'missed')
        setStage('results')
      }
    },
    [currentUnansweredCount, elapsedSec, examData, saveExamAttempt, selectedByQId, stage],
  )

  const goNext = useCallback(() => {
    if (partIndex < currentList.length - 1) {
      setPartIndex((i) => i + 1)
      setUnansweredWarning(false)
    } else {
      finishPartOrExam(false)
    }
  }, [partIndex, currentList.length, finishPartOrExam])

  const goPrev = useCallback(() => {
    if (partIndex > 0) {
      setPartIndex((i) => i - 1)
      setUnansweredWarning(false)
    }
  }, [partIndex])

  // Keyboard shortcuts during active exam & intermission
  useEffect(() => {
    if (!isRunning && stage !== 'intermission') return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') {
        e.preventDefault()
        setShowExitConfirm((v) => !v)
        return
      }
      if (showExitConfirm || !isRunning || !currentItem) return
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault()
        selectOption(Number(e.key) - 1)
      } else if (e.key === 'Enter') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      } else if (e.key === 'ArrowRight' && partIndex < currentList.length - 1) {
        e.preventDefault()
        setPartIndex((i) => i + 1)
        setUnansweredWarning(false)
      } else if (e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggleBookmark(currentItem.question.id)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    currentItem,
    currentList.length,
    goNext,
    goPrev,
    isRunning,
    partIndex,
    selectOption,
    showExitConfirm,
    stage,
    toggleBookmark,
  ])

  // =========================================================================
  // INTRO SCREEN
  // =========================================================================
  if (stage === 'intro') {
    return (
      <div className="max-w-2xl mx-auto space-y-5">
        <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-soft border border-amber-accent/35 text-xs font-semibold text-amber-bright">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Official DriveTest Format</span>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              Ontario G1 Mock Exam
            </h1>
            <p className="text-sm sm:text-base text-stone-secondary leading-relaxed">
              Simulates the real Ontario DriveTest knowledge test without ads or fake countdown
              timers. Questions are drawn fresh from our {ALL_QUESTIONS.length}-question bank with
              zero duplicate road signs inside a single test.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface-elevated border border-border-subtle p-4 space-y-1">
              <div className="font-mono text-xs text-amber-bright">PART 1 • {EXAM_SECTION_COUNT} QUESTIONS</div>
              <div className="font-display font-bold text-base text-ink">Road Signs</div>
              <p className="text-xs text-stone-secondary">
                Pass mark:{' '}
                <strong className="text-ink">
                  {EXAM_PASS_THRESHOLD}/{EXAM_SECTION_COUNT} ({passPercent}%)
                </strong>
                . Every sign rendered in crisp local SVG.
              </p>
            </div>
            <div className="rounded-2xl bg-surface-elevated border border-border-subtle p-4 space-y-1">
              <div className="font-mono text-xs text-amber-bright">PART 2 • {EXAM_SECTION_COUNT} QUESTIONS</div>
              <div className="font-display font-bold text-base text-ink">Rules of the Road</div>
              <p className="text-xs text-stone-secondary">
                Pass mark:{' '}
                <strong className="text-ink">
                  {EXAM_PASS_THRESHOLD}/{EXAM_SECTION_COUNT} ({passPercent}%)
                </strong>
                . Balanced across all {rulesCategoryCount} Ontario rules categories.
              </p>
            </div>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-stone-secondary">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-pass shrink-0 mt-0.5" />
              <span>Untimed just like DriveTest (optional elapsed clock available in Settings).</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-pass shrink-0 mt-0.5" />
              <span>
                Answers are revealed at the end with full explanations; missed questions
                automatically enter your Challenge Bank.
              </span>
            </li>
            <li className="hidden pointer-fine:flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-pass shrink-0 mt-0.5" />
              <span>
                Desktop shortcuts:{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-obsidian border border-border-subtle font-mono text-xs">1–4</kbd> pick answer,{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-obsidian border border-border-subtle font-mono text-xs">Enter</kbd> next,{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-obsidian border border-border-subtle font-mono text-xs">B</kbd> bookmark,{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-obsidian border border-border-subtle font-mono text-xs">Esc</kbd> exit.
              </span>
            </li>
          </ul>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={startNewExam}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-base transition-colors cursor-pointer"
            >
              <span>Begin Part 1: Road Signs</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-5 py-3.5 rounded-2xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-sm font-semibold text-stone-secondary hover:text-ink transition-colors cursor-pointer"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // INTERMISSION BETWEEN PART 1 (SIGNS) AND PART 2 (RULES)
  // =========================================================================
  if (stage === 'intermission' && examData) {
    const answeredSigns = examData.signs.filter((s) => selectedByQId[s.question.id] !== undefined).length
    return (
      <div className="max-w-xl mx-auto space-y-4">
        {showExitConfirm && (
          <div className="rounded-2xl border border-fail/40 bg-fail-soft/75 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slide-in">
            <p className="text-xs sm:text-sm text-ink">
              Exit this mock exam? Your in-progress answers won&apos;t be scored.
            </p>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-strong text-xs font-semibold text-ink cursor-pointer"
              >
                Keep Going
              </button>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="px-3 py-1.5 rounded-xl bg-fail text-obsidian text-xs font-bold cursor-pointer"
              >
                Exit Exam
              </button>
            </div>
          </div>
        )}
        <div className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-amber-soft border border-amber-accent/40 text-amber-bright flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="font-mono text-xs text-amber-bright uppercase tracking-wider">
              Part 1 Complete
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Road Signs Locked In ({answeredSigns}/{examData.signs.length})
            </h2>
            <p className="text-sm text-stone-secondary">
              Ready for Part 2: {examData.rules.length} Rules of the Road questions. Both sections
              will be graded independently at the end.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setPartIndex(examData.signs.length - 1)
                setStage('part1-signs')
              }}
              className="px-5 py-3 rounded-2xl bg-surface-elevated border border-border-subtle text-sm font-semibold text-stone-secondary hover:text-ink transition-colors cursor-pointer"
            >
              Review Part 1
            </button>
            <button
              type="button"
              onClick={() => {
                setPartIndex(0)
                setStage('part2-rules')
              }}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-base transition-colors cursor-pointer"
            >
              <span>Start Part 2: Rules of the Road</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // RESULTS & FULL QUESTION-BY-QUESTION REVIEW
  // =========================================================================
  if (stage === 'results' && examData && latestAttempt) {
    const allPrepared = [...examData.signs, ...examData.rules]
    const missedCount = latestAttempt.answers.filter((a) => !a.isCorrect).length

    const filteredReview = allPrepared
      .map((prepared, idx) => {
        const record = latestAttempt.answers[idx]
        return { prepared, record, number: idx + 1 }
      })
      .filter(({ prepared, record }) => {
        if (reviewFilter === 'missed') return !record.isCorrect
        if (reviewFilter === 'signs') return prepared.question.section === 'signs'
        if (reviewFilter === 'rules') return prepared.question.section === 'rules'
        return true
      })

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Overall Verdict Banner */}
        <section
          className={`rounded-3xl border p-6 sm:p-7 space-y-5 ${
            latestAttempt.overallPassed
              ? 'border-pass/40 bg-pass-soft/50'
              : 'border-fail/40 bg-fail-soft/50'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              {latestAttempt.overallPassed ? (
                <CheckCircle2 className="w-9 h-9 text-pass shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-9 h-9 text-fail shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <div
                  className={`font-mono text-xs font-bold uppercase tracking-wider ${
                    latestAttempt.overallPassed ? 'text-pass' : 'text-fail'
                  }`}
                >
                  {latestAttempt.overallPassed
                    ? 'DriveTest G1 Result • Passed Both Sections'
                    : 'DriveTest G1 Result • Did Not Pass'}
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  {latestAttempt.overallPassed
                    ? 'You Passed the Mock Exam!'
                    : 'Not Quite — Keep Sharpening Weak Spots'}
                </h1>
                <p className="text-sm text-stone-secondary">
                  {latestAttempt.overallPassed
                    ? `You cleared the ${EXAM_PASS_THRESHOLD}/${EXAM_SECTION_COUNT} (80%) bar on both Road Signs and Rules of the Road.`
                    : latestAttempt.signsPassed !== latestAttempt.rulesPassed
                      ? `DriveTest requires ${EXAM_PASS_THRESHOLD}/${EXAM_SECTION_COUNT} on EACH section independently. On the real DriveTest, you would only retake the failed section (${
                          !latestAttempt.signsPassed ? 'Road Signs' : 'Rules of the Road'
                        }).`
                      : `You need at least ${EXAM_PASS_THRESHOLD}/${EXAM_SECTION_COUNT} on both Road Signs and Rules of the Road.`}
                </p>
              </div>
            </div>
            <div className="font-mono text-xs text-stone-secondary shrink-0">
              Time: {formatDuration(latestAttempt.durationSec)}
            </div>
          </div>

          {/* Independent Section Breakdown Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                title: 'Part 1: Road Signs',
                score: latestAttempt.signsScore,
                total: latestAttempt.signsTotal,
                passed: latestAttempt.signsPassed,
              },
              {
                title: 'Part 2: Rules of the Road',
                score: latestAttempt.rulesScore,
                total: latestAttempt.rulesTotal,
                passed: latestAttempt.rulesPassed,
              },
            ].map((sec) => (
              <div
                key={sec.title}
                className="rounded-2xl border border-border-subtle bg-surface/90 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs text-stone-secondary font-medium">{sec.title}</div>
                  <div className="font-display text-2xl font-bold text-ink font-mono mt-0.5">
                    {sec.score}/{sec.total}{' '}
                    <span className="text-sm font-normal text-stone-muted">
                      ({Math.round((sec.score / sec.total) * 100)}%)
                    </span>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full font-mono text-xs font-bold border ${
                    sec.passed
                      ? 'bg-pass-soft text-pass border-pass/40'
                      : 'bg-fail-soft text-fail border-fail/40'
                  }`}
                >
                  {sec.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 pt-1">
            {missedCount > 0 && (
              <button
                type="button"
                onClick={() => navigate('challenge', 'missed')}
                className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm transition-colors cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                <span>Drill {missedCount} Missed Questions</span>
              </button>
            )}
            <button
              type="button"
              onClick={startNewExam}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-ink font-semibold text-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Take Fresh Mock Exam</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-4 py-3 rounded-2xl text-sm font-medium text-stone-secondary hover:text-ink cursor-pointer"
            >
              Dashboard
            </button>
          </div>
        </section>

        {/* Review Filter Bar */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display font-bold text-lg text-ink">Question-by-Question Review</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${allPrepared.length})` },
                  { id: 'missed', label: `Missed (${missedCount})` },
                  { id: 'signs', label: `Signs (${examData.signs.length})` },
                  { id: 'rules', label: `Rules (${examData.rules.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    reviewFilter === tab.id
                      ? 'bg-amber-accent text-obsidian border-amber-accent'
                      : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredReview.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-6 text-center text-sm text-stone-secondary">
              Zero missed questions in this exam — spotless run!
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReview.map(({ prepared, record, number }) => {
                const bookmarked = Boolean(state.progressById[prepared.question.id]?.bookmarked)
                return (
                  <article
                    key={prepared.question.id}
                    className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-elevated text-stone-secondary">
                          Q{number}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-obsidian border border-border-subtle text-stone-muted">
                          {prepared.question.section === 'signs' ? 'Part 1 • Signs' : 'Part 2 • Rules'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            record.isCorrect ? 'text-pass' : 'text-fail'
                          }`}
                        >
                          {record.isCorrect ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" /> Incorrect
                            </>
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(prepared.question.id)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                          bookmarked
                            ? 'bg-amber-soft text-amber-bright border-amber-accent/50'
                            : 'bg-surface-elevated text-stone-muted border-border-subtle hover:text-ink'
                        }`}
                        title={bookmarked ? 'Remove bookmark' : 'Bookmark for Challenge Bank'}
                      >
                        <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 items-start">
                      {prepared.question.signId && (
                        <div className="sign-pedestal rounded-2xl p-3 border border-border-subtle shrink-0 mx-auto sm:mx-0">
                          <OntarioSignSvg signId={prepared.question.signId} className="w-24 h-24" />
                        </div>
                      )}
                      <div className="space-y-2.5 flex-1">
                        <p className="font-medium text-sm sm:text-base text-ink leading-snug">
                          {prepared.question.prompt}
                        </p>
                        <div className="space-y-1.5 text-xs sm:text-sm">
                          {!record.isCorrect && (
                            <div className="rounded-xl bg-fail-soft/70 border border-fail/30 px-3 py-2 text-fail">
                              <span className="font-semibold">Your answer: </span>
                              {record.selectedIndex >= 0
                                ? prepared.options[record.selectedIndex]
                                : 'Unanswered'}
                            </div>
                          )}
                          <div className="rounded-xl bg-pass-soft/70 border border-pass/30 px-3 py-2 text-pass">
                            <span className="font-semibold">Correct answer: </span>
                            {prepared.options[prepared.correctIndex]}
                          </div>
                        </div>
                        <div className="rounded-xl bg-surface-elevated/80 border border-border-subtle px-3.5 py-2.5 text-xs sm:text-sm text-stone-secondary leading-relaxed space-y-2">
                          <p>{prepared.question.explanation}</p>
                          <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-obsidian border border-border-subtle text-[11px] font-mono text-stone-muted">
                            MTO Ref: {prepared.question.handbookRef}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    )
  }

  // =========================================================================
  // ACTIVE EXAM QUESTION CANVAS (PART 1 OR PART 2)
  // =========================================================================
  if (!currentItem) return null

  const selectedOpt = selectedByQId[currentItem.question.id]
  const isBookmarked = Boolean(state.progressById[currentItem.question.id]?.bookmarked)
  const isLastInPart = partIndex === currentList.length - 1
  const sectionLabel =
    stage === 'part1-signs' ? 'Part 1 of 2 • Road Signs' : 'Part 2 of 2 • Rules of the Road'

  return (
    <div className="max-w-2xl mx-auto pb-24 space-y-4">
      {/* Compact Exam Status Bar */}
      <div className="rounded-2xl border border-border-subtle bg-surface px-4 py-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowExitConfirm((v) => !v)}
              aria-label="Exit mock exam"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-stone-secondary hover:text-ink hover:border-border-strong transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span className="hidden sm:inline font-medium">Exit</span>
              {showKeycaps && (
                <kbd className="hidden sm:pointer-fine:inline-flex items-center px-1 rounded bg-obsidian border border-border-subtle font-mono text-[10px] text-stone-muted">
                  Esc
                </kbd>
              )}
            </button>
            <span className="font-mono font-semibold text-amber-bright truncate">
              {sectionLabel}
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {state.preferences.showTimerInExam && (
              <span className="inline-flex items-center gap-1 font-mono text-stone-secondary">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(elapsedSec)}
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowNavGrid((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-elevated border border-border-subtle text-stone-secondary hover:text-ink font-mono cursor-pointer"
            >
              <Grid2x2 className="w-3.5 h-3.5" />
              <span>
                {partIndex + 1}/{currentList.length}
              </span>
              {showNavGrid ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Exit Confirmation Guard */}
        {showExitConfirm && (
          <div
            role="alertdialog"
            aria-label="Exit mock exam confirmation"
            className="rounded-xl border border-fail/40 bg-fail-soft/75 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-slide-in"
          >
            <span className="text-xs text-ink">
              Exit mock exam? Unsubmitted answers for this run will be discarded.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-3 py-1.5 rounded-lg bg-surface-elevated border border-border-strong text-xs font-semibold text-ink cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="px-3 py-1.5 rounded-lg bg-fail text-obsidian text-xs font-bold cursor-pointer"
              >
                Exit Exam
              </button>
            </div>
          </div>
        )}

        {/* Progress Bar */}
        <div className="h-1.5 rounded-full bg-obsidian overflow-hidden">
          <div
            className="h-full bg-amber-accent rounded-full transition-all duration-200"
            style={{ width: `${((partIndex + 1) / currentList.length) * 100}%` }}
          />
        </div>

        {/* Collapsible Question Navigator */}
        {showNavGrid && (
          <div className="pt-2 border-t border-border-subtle grid grid-cols-5 sm:grid-cols-10 gap-1.5">
            {currentList.map((item, idx) => {
              const answered = selectedByQId[item.question.id] !== undefined
              const isCurrent = idx === partIndex
              const saved = Boolean(state.progressById[item.question.id]?.bookmarked)
              return (
                <button
                  key={item.question.id}
                  type="button"
                  onClick={() => {
                    setPartIndex(idx)
                    setShowNavGrid(false)
                  }}
                  className={`h-8 rounded-lg font-mono text-xs font-semibold border transition-colors relative cursor-pointer ${
                    isCurrent
                      ? 'bg-amber-accent text-obsidian border-amber-accent'
                      : answered
                        ? 'bg-surface-elevated text-ink border-border-strong'
                        : 'bg-obsidian text-stone-muted border-border-subtle hover:text-ink'
                  }`}
                >
                  {idx + 1}
                  {saved && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-amber-bright" />
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Question Card */}
      <article className="rounded-3xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-5">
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

        {/* Answer Choices */}
        <div className="space-y-2.5" role="radiogroup" aria-label="Answer choices">
          {currentItem.options.map((optText, idx) => {
            const isSelected = selectedOpt === idx
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => selectOption(idx)}
                className={`w-full text-left rounded-2xl border px-4 py-3.5 transition-all flex items-start gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-soft/80 border-amber-accent text-ink shadow-sm'
                    : 'bg-surface-elevated/70 border-border-subtle text-stone-secondary hover:text-ink hover:border-border-strong'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 border ${
                    isSelected
                      ? 'bg-amber-accent text-obsidian border-amber-accent'
                      : 'bg-obsidian text-stone-muted border-border-subtle'
                  }`}
                >
                  {showKeycaps ? (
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

        {/* Unanswered Guard Warning */}
        {unansweredWarning && (
          <div className="rounded-2xl border border-amber-accent/50 bg-amber-soft px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slide-in">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-amber-bright">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                You still have <strong>{currentUnansweredCount}</strong> unanswered question
                {currentUnansweredCount === 1 ? '' : 's'} in this section.
              </span>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const firstBlank = currentList.findIndex(
                    (it) => selectedByQId[it.question.id] === undefined,
                  )
                  if (firstBlank >= 0) setPartIndex(firstBlank)
                  setUnansweredWarning(false)
                }}
                className="px-3 py-1.5 rounded-xl bg-surface-elevated border border-border-strong text-xs font-semibold text-ink cursor-pointer"
              >
                Jump to Blank
              </button>
              <button
                type="button"
                onClick={() => finishPartOrExam(true)}
                className="px-3 py-1.5 rounded-xl bg-amber-accent text-obsidian text-xs font-bold cursor-pointer"
              >
                Submit Anyway
              </button>
            </div>
          </div>
        )}
      </article>

      {/* Fixed Bottom Thumb Action Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-obsidian/95 backdrop-blur-md pb-safe">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={goPrev}
            disabled={partIndex === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-elevated border border-border-subtle text-sm font-semibold text-ink disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            onClick={() => toggleBookmark(currentItem.question.id)}
            aria-label="Bookmark question"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-amber-soft text-amber-bright border-amber-accent/50'
                : 'bg-surface-elevated text-stone-secondary border-border-subtle hover:text-ink'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
            <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
            {showKeycaps && (
              <kbd className="hidden sm:pointer-fine:inline-flex items-center px-1.5 py-0.5 rounded bg-obsidian/70 border border-border-subtle font-mono text-[10px] text-stone-muted">
                B
              </kbd>
            )}
          </button>

          <button
            type="button"
            onClick={goNext}
            className="flex-1 sm:flex-none sm:min-w-44 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm transition-colors cursor-pointer"
          >
            <span>
              {isLastInPart
                ? stage === 'part1-signs'
                  ? 'Finish Part 1'
                  : 'Submit Exam'
                : 'Next Question'}
            </span>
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
