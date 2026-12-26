import type {
  ExamAnswerRecord,
  ExamAttempt,
  QuestionProgress,
  SignCardStatus,
  TrainerPreferences,
  TrainerState,
} from '../types/trainer'

export const STORAGE_KEY = 'g1_trainer_state_v1'
export const EXAM_SECTION_COUNT = 20
export const EXAM_PASS_THRESHOLD = 16
export const CHALLENGE_GRADUATION_STREAK = 2

export const DEFAULT_PREFERENCES: TrainerPreferences = {
  hapticsEnabled: true,
  showTimerInExam: false,
  showKeyboardHints: true,
}

export function createInitialState(): TrainerState {
  return {
    version: 1,
    progressById: {},
    cardStatusBySignId: {},
    examHistory: [],
    preferences: { ...DEFAULT_PREFERENCES },
  }
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function sanitizeProgress(raw: unknown): QuestionProgress | null {
  if (!isPlainObject(raw)) return null
  const attempts = typeof raw.attempts === 'number' && Number.isFinite(raw.attempts) ? Math.max(0, Math.floor(raw.attempts)) : 0
  const correct = typeof raw.correct === 'number' && Number.isFinite(raw.correct) ? Math.max(0, Math.floor(raw.correct)) : 0
  const wrong = typeof raw.wrong === 'number' && Number.isFinite(raw.wrong) ? Math.max(0, Math.floor(raw.wrong)) : 0
  const consecutiveCorrect =
    typeof raw.consecutiveCorrect === 'number' && Number.isFinite(raw.consecutiveCorrect)
      ? Math.max(0, Math.floor(raw.consecutiveCorrect))
      : 0
  const lastAnsweredAt = typeof raw.lastAnsweredAt === 'string' ? raw.lastAnsweredAt : ''
  const inChallengeBank = Boolean(raw.inChallengeBank)
  const bookmarked = Boolean(raw.bookmarked)
  return {
    attempts,
    correct,
    wrong,
    consecutiveCorrect,
    lastAnsweredAt,
    inChallengeBank,
    bookmarked,
  }
}

function sanitizeAttempt(raw: unknown): ExamAttempt | null {
  if (!isPlainObject(raw)) return null
  if (typeof raw.id !== 'string' || typeof raw.completedAt !== 'string') return null
  if (
    typeof raw.signsScore !== 'number' ||
    !Number.isFinite(raw.signsScore) ||
    typeof raw.rulesScore !== 'number' ||
    !Number.isFinite(raw.rulesScore)
  ) {
    return null
  }
  const signsTotal =
    typeof raw.signsTotal === 'number' && Number.isFinite(raw.signsTotal) && raw.signsTotal >= 1
      ? Math.floor(raw.signsTotal)
      : EXAM_SECTION_COUNT
  const rulesTotal =
    typeof raw.rulesTotal === 'number' && Number.isFinite(raw.rulesTotal) && raw.rulesTotal >= 1
      ? Math.floor(raw.rulesTotal)
      : EXAM_SECTION_COUNT
  const signsScore = Math.max(0, Math.min(signsTotal, Math.floor(raw.signsScore)))
  const rulesScore = Math.max(0, Math.min(rulesTotal, Math.floor(raw.rulesScore)))
  const signsPassed = signsScore >= Math.ceil(signsTotal * 0.8)
  const rulesPassed = rulesScore >= Math.ceil(rulesTotal * 0.8)
  const answers: ExamAnswerRecord[] = Array.isArray(raw.answers)
    ? raw.answers
        .filter((a): a is Record<string, unknown> => isPlainObject(a) && typeof a.questionId === 'string')
        .map((a) => {
          const selectedIndex = typeof a.selectedIndex === 'number' ? a.selectedIndex : -1
          const correctIndex = typeof a.correctIndex === 'number' ? a.correctIndex : 0
          return {
            questionId: String(a.questionId),
            section: a.section === 'signs' ? 'signs' : 'rules',
            selectedIndex,
            correctIndex,
            isCorrect: typeof a.isCorrect === 'boolean' ? a.isCorrect : selectedIndex === correctIndex,
          }
        })
    : []

  return {
    id: raw.id,
    completedAt: raw.completedAt,
    signsScore,
    rulesScore,
    signsTotal,
    rulesTotal,
    signsPassed,
    rulesPassed,
    overallPassed: signsPassed && rulesPassed,
    durationSec: typeof raw.durationSec === 'number' && Number.isFinite(raw.durationSec) ? Math.max(0, Math.floor(raw.durationSec)) : 0,
    answers,
  }
}

export function validateAndNormalizeState(raw: unknown): TrainerState {
  if (!isPlainObject(raw)) {
    throw new Error('Backup data must be a JSON object.')
  }
  if (raw.version !== 1) {
    throw new Error('Unsupported backup version. Expected G1 Drive Ontario v1 format.')
  }
  if (!isPlainObject(raw.progressById) || !isPlainObject(raw.cardStatusBySignId) || !Array.isArray(raw.examHistory)) {
    throw new Error('Backup data is missing required study progress fields.')
  }

  const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

  const progressById: Record<string, QuestionProgress> = {}
  for (const [qId, val] of Object.entries(raw.progressById)) {
    if (UNSAFE_KEYS.has(qId)) continue
    const clean = sanitizeProgress(val)
    if (clean) progressById[qId] = clean
  }

  const cardStatusBySignId: Record<string, SignCardStatus> = {}
  for (const [signId, status] of Object.entries(raw.cardStatusBySignId)) {
    if (UNSAFE_KEYS.has(signId)) continue
    if (status === 'unseen' || status === 'learning' || status === 'known') {
      cardStatusBySignId[signId] = status
    }
  }

  const examHistory: ExamAttempt[] = []
  for (const item of raw.examHistory) {
    const clean = sanitizeAttempt(item)
    if (clean) examHistory.push(clean)
  }

  const rawPrefs = isPlainObject(raw.preferences) ? raw.preferences : {}
  const preferences: TrainerPreferences = {
    hapticsEnabled:
      typeof rawPrefs.hapticsEnabled === 'boolean' ? rawPrefs.hapticsEnabled : DEFAULT_PREFERENCES.hapticsEnabled,
    showTimerInExam:
      typeof rawPrefs.showTimerInExam === 'boolean' ? rawPrefs.showTimerInExam : DEFAULT_PREFERENCES.showTimerInExam,
    showKeyboardHints:
      typeof rawPrefs.showKeyboardHints === 'boolean'
        ? rawPrefs.showKeyboardHints
        : DEFAULT_PREFERENCES.showKeyboardHints,
  }

  return {
    version: 1,
    progressById,
    cardStatusBySignId,
    examHistory: examHistory.slice(0, 50),
    preferences,
  }
}

export function loadState(): TrainerState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialState()
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed: unknown = JSON.parse(raw)
    return validateAndNormalizeState(parsed)
  } catch {
    return createInitialState()
  }
}

export function saveState(state: TrainerState): void {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Storage quota or private mode failure — fail gracefully without crashing UI
  }
}

export function recordAnswerInState(
  state: TrainerState,
  questionId: string,
  isCorrect: boolean,
  timestamp = new Date().toISOString(),
): TrainerState {
  const prev: QuestionProgress = state.progressById[questionId] ?? {
    attempts: 0,
    correct: 0,
    wrong: 0,
    consecutiveCorrect: 0,
    lastAnsweredAt: '',
    inChallengeBank: false,
    bookmarked: false,
  }

  const consecutiveCorrect = isCorrect ? prev.consecutiveCorrect + 1 : 0
  let inChallengeBank = prev.inChallengeBank

  if (!isCorrect) {
    inChallengeBank = true
  } else if (prev.inChallengeBank && consecutiveCorrect >= CHALLENGE_GRADUATION_STREAK) {
    inChallengeBank = false
  }

  return {
    ...state,
    progressById: {
      ...state.progressById,
      [questionId]: {
        ...prev,
        attempts: prev.attempts + 1,
        correct: prev.correct + (isCorrect ? 1 : 0),
        wrong: prev.wrong + (isCorrect ? 0 : 1),
        consecutiveCorrect,
        lastAnsweredAt: timestamp,
        inChallengeBank,
      },
    },
  }
}

export function toggleBookmarkInState(state: TrainerState, questionId: string): TrainerState {
  const prev: QuestionProgress = state.progressById[questionId] ?? {
    attempts: 0,
    correct: 0,
    wrong: 0,
    consecutiveCorrect: 0,
    lastAnsweredAt: '',
    inChallengeBank: false,
    bookmarked: false,
  }

  return {
    ...state,
    progressById: {
      ...state.progressById,
      [questionId]: {
        ...prev,
        bookmarked: !prev.bookmarked,
      },
    },
  }
}

export function markMasteredInState(state: TrainerState, questionId: string): TrainerState {
  const prev = state.progressById[questionId]
  if (!prev) return state
  return {
    ...state,
    progressById: {
      ...state.progressById,
      [questionId]: {
        ...prev,
        inChallengeBank: false,
        consecutiveCorrect: Math.max(prev.consecutiveCorrect, CHALLENGE_GRADUATION_STREAK),
      },
    },
  }
}

export function scoreDriveTestExam(
  answers: ExamAnswerRecord[],
  durationSec: number,
  completedAt = new Date().toISOString(),
  id = `exam_${Date.now()}`,
): ExamAttempt {
  const signsAnswers = answers.filter((a) => a.section === 'signs')
  const rulesAnswers = answers.filter((a) => a.section === 'rules')
  const signsScore = signsAnswers.filter((a) => a.isCorrect).length
  const rulesScore = rulesAnswers.filter((a) => a.isCorrect).length
  const signsTotal = signsAnswers.length || EXAM_SECTION_COUNT
  const rulesTotal = rulesAnswers.length || EXAM_SECTION_COUNT
  const signsPassLine = Math.ceil(signsTotal * 0.8)
  const rulesPassLine = Math.ceil(rulesTotal * 0.8)
  const signsPassed = signsScore >= signsPassLine
  const rulesPassed = rulesScore >= rulesPassLine

  return {
    id,
    completedAt,
    signsScore,
    rulesScore,
    signsTotal,
    rulesTotal,
    signsPassed,
    rulesPassed,
    overallPassed: signsPassed && rulesPassed,
    durationSec: Math.max(0, Math.floor(durationSec)),
    answers,
  }
}

export function recordExamAttemptInState(state: TrainerState, attempt: ExamAttempt): TrainerState {
  let nextState = state
  for (const ans of attempt.answers) {
    nextState = recordAnswerInState(nextState, ans.questionId, ans.isCorrect, attempt.completedAt)
  }
  return {
    ...nextState,
    examHistory: [attempt, ...nextState.examHistory].slice(0, 50),
  }
}

export function setSignCardStatusInState(
  state: TrainerState,
  signId: string,
  status: SignCardStatus,
): TrainerState {
  return {
    ...state,
    cardStatusBySignId: {
      ...state.cardStatusBySignId,
      [signId]: status,
    },
  }
}

export function exportBackupJson(state: TrainerState): string {
  return JSON.stringify(state, null, 2)
}

export function importBackupJson(raw: string): TrainerState {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('That file does not contain valid JSON.')
  }
  return validateAndNormalizeState(parsed)
}

const SYNC_PREFIX = 'G1ON1:'

function utf8ToBase64(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64')
  }
  const bytes = new TextEncoder().encode(str)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToUtf8(b64: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8')
  }
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export function exportSyncCode(state: TrainerState): string {
  // Compact payload: keep full progress, card statuses, prefs, and last 15 exam summaries
  const compact: TrainerState = {
    ...state,
    examHistory: state.examHistory.slice(0, 15).map((e) => ({
      ...e,
      answers: e.answers.slice(0, 40),
    })),
  }
  const b64 = utf8ToBase64(JSON.stringify(compact))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '')
  return `${SYNC_PREFIX}${b64}`
}

export function importSyncCode(rawCode: string): TrainerState {
  const trimmed = rawCode.trim()
  if (!trimmed.startsWith(SYNC_PREFIX)) {
    throw new Error('Sync code must start with "G1ON1:".')
  }
  const compactBody = trimmed.slice(SYNC_PREFIX.length).replace(/\s+/g, '')
  if (!compactBody) {
    throw new Error('Sync code is incomplete or corrupted. Make sure you copied the entire string.')
  }
  const body = compactBody.replace(/-/g, '+').replace(/_/g, '/')
  const padded = body + '='.repeat((4 - (body.length % 4)) % 4)
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(padded)) {
    throw new Error('Sync code is incomplete or corrupted. Make sure you copied the entire string.')
  }
  try {
    const json = base64ToUtf8(padded)
    return importBackupJson(json)
  } catch (err) {
    if (err instanceof Error && err.message.toLowerCase().includes('backup')) {
      throw err
    }
    throw new Error('Sync code is incomplete or corrupted. Make sure you copied the entire string.')
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const mins = Math.floor(s / 60)
  const rem = s % 60
  return `${mins}:${String(rem).padStart(2, '0')}`
}

export function triggerHaptic(enabled: boolean, pattern: number | number[] = 12): void {
  if (!enabled) return
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignore unsupported environments
    }
  }
}
