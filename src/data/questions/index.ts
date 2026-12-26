import type {
  CategoryMeta,
  PreparedExamQuestion,
  Question,
  QuestionCategory,
  QuestionProgress,
} from '../../types/trainer'
import { EXAM_SECTION_COUNT } from '../../utils/storage'
import { ROAD_SIGNS_QUESTIONS } from './roadSigns'
import { RIGHT_OF_WAY_QUESTIONS } from './rightOfWay'
import { DEMERIT_POINTS_QUESTIONS } from './demeritPoints'
import { G1_RESTRICTIONS_QUESTIONS } from './g1Restrictions'
import { SPEED_HIGHWAYS_QUESTIONS } from './speedHighways'
import { WEATHER_EMERGENCIES_QUESTIONS } from './weatherEmergencies'

export const CATEGORY_META: CategoryMeta[] = [
  {
    id: 'road-signs',
    title: 'Road Signs',
    shortTitle: 'Signs',
    description: 'Unique shapes, regulatory rules, warnings, construction zones, and guide markers.',
    section: 'signs',
  },
  {
    id: 'right-of-way',
    title: 'Right-of-Way & Intersections',
    shortTitle: 'Right-of-Way',
    description: 'Flashing green lights, school buses, streetcars, crossovers, roundabouts, and Move Over.',
    section: 'rules',
  },
  {
    id: 'demerit-points',
    title: 'Demerit Points & Fines',
    shortTitle: 'Demerits',
    description: 'Point values, novice vs full suspensions, 2026 impaired driving rules, and distracted driving.',
    section: 'rules',
  },
  {
    id: 'g1-restrictions',
    title: 'G1 & G2 Restrictions',
    shortTitle: 'G1 Rules',
    description: 'Accompanying driver rules, curfews, prohibited highways, BDE timelines, and G2 teen limits.',
    section: 'rules',
  },
  {
    id: 'speed-highways',
    title: 'Speed, 110 km/h & Highways',
    shortTitle: 'Highways',
    description: 'Default limits, permanent 110 km/h corridors, stunt driving, HOV lanes, and parking rules.',
    section: 'rules',
  },
  {
    id: 'weather-emergencies',
    title: 'Weather, Night & Collisions',
    shortTitle: 'Emergencies',
    description: '$5,000 collision reporting, headlight dimming, skids, ABS, blowouts, and winter hazards.',
    section: 'rules',
  },
]

export const ALL_QUESTIONS: Question[] = [
  ...ROAD_SIGNS_QUESTIONS,
  ...RIGHT_OF_WAY_QUESTIONS,
  ...DEMERIT_POINTS_QUESTIONS,
  ...G1_RESTRICTIONS_QUESTIONS,
  ...SPEED_HIGHWAYS_QUESTIONS,
  ...WEATHER_EMERGENCIES_QUESTIONS,
]

export const SIGN_QUESTIONS: Question[] = ALL_QUESTIONS.filter((q) => q.section === 'signs')
export const RULES_QUESTIONS: Question[] = ALL_QUESTIONS.filter((q) => q.section === 'rules')

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
)

export function getQuestionsByCategory(category: QuestionCategory): Question[] {
  return ALL_QUESTIONS.filter((q) => q.category === category)
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const r = Math.min(0.999999999, Math.max(0, rng()))
    const j = Math.floor(r * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

/**
 * Shuffles a question's 4 answer choices cleanly while preserving the exact
 * correct option mapping.
 */
export function prepareShuffledQuestion(
  question: Question,
  rng: () => number = Math.random,
): PreparedExamQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }))
  const shuffled = shuffleArray(indexed, rng)
  const correctIdx = shuffled.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3

  return {
    question,
    options: [
      shuffled[0].text,
      shuffled[1].text,
      shuffled[2].text,
      shuffled[3].text,
    ],
    correctIndex: correctIdx,
  }
}

function scoreQuestionPriority(
  q: Question,
  progressById: Record<string, QuestionProgress>,
  rng: () => number,
): number {
  const p = progressById[q.id]
  const jitter = Math.min(0.999999999, Math.max(0, rng()))
  // Lower priority score = selected earlier.
  // Tier 0: Never attempted (fresh questions)
  // Tier 1: Currently in Challenge Bank (weak spots)
  // Tier 2: Previously seen, lower accuracy / fewer reps first
  if (!p || p.attempts === 0) {
    return 0 + jitter * 0.9
  }
  if (p.inChallengeBank) {
    return 1 + jitter * 0.9
  }
  const accuracy = p.attempts > 0 ? p.correct / p.attempts : 0
  return 2 + accuracy + Math.min(p.attempts, 5) * 0.1 + jitter * 0.8
}

/**
 * Assigns each question a single stable priority score before sorting
 * (Schwartzian transform) so ranking is deterministic, transitive, and
 * strictly respects unseen -> weak -> mastered tiers.
 */
function rankQuestionsByPriority(
  questions: readonly Question[],
  progressById: Record<string, QuestionProgress>,
  rng: () => number,
): Question[] {
  return questions
    .map((question) => ({
      question,
      priority: scoreQuestionPriority(question, progressById, rng),
    }))
    .sort((a, b) => a.priority - b.priority || a.question.id.localeCompare(b.question.id))
    .map((entry) => entry.question)
}

/**
 * Builds an authentic DriveTest Ontario mock exam:
 * - Exactly 20 Road Signs questions + 20 Rules of the Road questions (40 total)
 * - Guarantees ZERO duplicate signId entries within the 20-question Road Signs section
 * - Prioritizes unseen and weak-spot questions while keeping natural variety
 * - Shuffles answer options cleanly on every question
 */
export function buildDriveTestExam(
  progressById: Record<string, QuestionProgress> = {},
  rng: () => number = Math.random,
): {
  signs: PreparedExamQuestion[]
  rules: PreparedExamQuestion[]
} {
  // 1. Road Signs section: rank by priority, pick 20 with strictly unique signId
  const rankedSigns = rankQuestionsByPriority(SIGN_QUESTIONS, progressById, rng)

  const pickedSigns: Question[] = []
  const usedSignIds = new Set<string>()
  for (const q of rankedSigns) {
    if (pickedSigns.length >= EXAM_SECTION_COUNT) break
    if (q.signId) {
      if (usedSignIds.has(q.signId)) continue
      usedSignIds.add(q.signId)
    }
    pickedSigns.push(q)
  }

  // 2. Rules of the Road section: balanced spread across all 5 rules categories
  const rulesCategories: QuestionCategory[] = [
    'right-of-way',
    'demerit-points',
    'g1-restrictions',
    'speed-highways',
    'weather-emergencies',
  ]

  const pickedRules: Question[] = []
  const pickedRuleIds = new Set<string>()
  const perCategoryQuota = Math.floor(EXAM_SECTION_COUNT / rulesCategories.length) // 4 per category = 20

  for (const cat of rulesCategories) {
    const catPool = rankQuestionsByPriority(
      RULES_QUESTIONS.filter((q) => q.category === cat),
      progressById,
      rng,
    )
    for (const q of catPool.slice(0, perCategoryQuota)) {
      pickedRules.push(q)
      pickedRuleIds.add(q.id)
    }
  }

  // Fill any remainder if counts ever change
  if (pickedRules.length < EXAM_SECTION_COUNT) {
    const remaining = rankQuestionsByPriority(
      RULES_QUESTIONS.filter((q) => !pickedRuleIds.has(q.id)),
      progressById,
      rng,
    )
    for (const q of remaining) {
      if (pickedRules.length >= EXAM_SECTION_COUNT) break
      pickedRules.push(q)
      pickedRuleIds.add(q.id)
    }
  }

  return {
    signs: shuffleArray(pickedSigns, rng).map((q) => prepareShuffledQuestion(q, rng)),
    rules: shuffleArray(pickedRules, rng).map((q) => prepareShuffledQuestion(q, rng)),
  }
}
