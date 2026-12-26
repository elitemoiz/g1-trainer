export type ExamSection = 'signs' | 'rules'

export type QuestionCategory =
  | 'road-signs'
  | 'right-of-way'
  | 'demerit-points'
  | 'g1-restrictions'
  | 'speed-highways'
  | 'weather-emergencies'

export type SignCategory =
  | 'unique'
  | 'regulatory'
  | 'warning'
  | 'temporary'
  | 'information'

export interface RoadSignDef {
  id: string
  name: string
  category: SignCategory
  shapeLabel: string
  colorLabel: string
  meaning: string
  lawNote: string
  memoryCue: string
}

export interface Question {
  id: string
  section: ExamSection
  category: QuestionCategory
  signId?: string
  prompt: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  explanation: string
  handbookRef: string
}

export interface PreparedExamQuestion {
  question: Question
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
}

export interface QuestionProgress {
  attempts: number
  correct: number
  wrong: number
  consecutiveCorrect: number
  lastAnsweredAt: string
  inChallengeBank: boolean
  bookmarked: boolean
}

export type SignCardStatus = 'unseen' | 'learning' | 'known'

export interface ExamAnswerRecord {
  questionId: string
  section: ExamSection
  selectedIndex: number
  correctIndex: number
  isCorrect: boolean
}

export interface ExamAttempt {
  id: string
  completedAt: string
  signsScore: number
  rulesScore: number
  signsTotal: number
  rulesTotal: number
  signsPassed: boolean
  rulesPassed: boolean
  overallPassed: boolean
  durationSec: number
  answers: ExamAnswerRecord[]
}

export interface TrainerPreferences {
  hapticsEnabled: boolean
  showTimerInExam: boolean
  showKeyboardHints: boolean
}

export interface TrainerState {
  version: 1
  progressById: Record<string, QuestionProgress>
  cardStatusBySignId: Record<string, SignCardStatus>
  examHistory: ExamAttempt[]
  preferences: TrainerPreferences
}

export type AppRoute =
  | 'home'
  | 'exam'
  | 'practice'
  | 'challenge'
  | 'flashcards'
  | 'reference'
  | 'settings'

export interface CategoryMeta {
  id: QuestionCategory
  title: string
  shortTitle: string
  description: string
  section: ExamSection
}

export interface TestableNumberItem {
  id: string
  group:
    | 'exam-thresholds'
    | 'g1-g2-rules'
    | 'distances-parking'
    | 'speed-highways'
    | 'demerits-impaired'
    | 'lights-collisions'
  value: string
  label: string
  detail: string
  examTrap?: string
}
