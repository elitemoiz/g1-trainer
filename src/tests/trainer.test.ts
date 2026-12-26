import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  ALL_QUESTIONS,
  CATEGORY_META,
  RULES_QUESTIONS,
  SIGN_QUESTIONS,
  buildDriveTestExam,
  getQuestionsByCategory,
  prepareShuffledQuestion,
} from '../data/questions'
import { SIGNS, SIGN_BY_ID } from '../data/signs'
import { TESTABLE_NUMBERS } from '../data/testableNumbers'
import { OntarioSignSvg } from '../components/signs/OntarioSignSvg'
import {
  CHALLENGE_GRADUATION_STREAK,
  EXAM_PASS_THRESHOLD,
  EXAM_SECTION_COUNT,
  createInitialState,
  exportBackupJson,
  exportSyncCode,
  formatDuration,
  importBackupJson,
  importSyncCode,
  markMasteredInState,
  recordAnswerInState,
  recordExamAttemptInState,
  scoreDriveTestExam,
  setSignCardStatusInState,
  toggleBookmarkInState,
} from '../utils/storage'
import type { ExamAnswerRecord, QuestionProgress, SignCategory } from '../types/trainer'

const UI_SOURCE_FILES = import.meta.glob<string>(
  ['../App.tsx', '../components/layout/AppShell.tsx', '../views/*.tsx'],
  { query: '?raw', import: 'default', eager: true },
)

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

describe('Question Bank & Custom SVG Sign Library Integrity', () => {
  it('meets comprehensive bank size targets with zero duplicate IDs', () => {
    expect(ALL_QUESTIONS.length).toBeGreaterThanOrEqual(180)
    expect(SIGN_QUESTIONS.length).toBeGreaterThanOrEqual(65)
    expect(RULES_QUESTIONS.length).toBeGreaterThanOrEqual(115)
    expect(SIGNS.length).toBeGreaterThanOrEqual(63)
    expect(TESTABLE_NUMBERS.length).toBeGreaterThanOrEqual(28)

    const qIds = new Set(ALL_QUESTIONS.map((q) => q.id))
    expect(qIds.size).toBe(ALL_QUESTIONS.length)

    const signIds = new Set(SIGNS.map((s) => s.id))
    expect(signIds.size).toBe(SIGNS.length)

    const numberIds = new Set(TESTABLE_NUMBERS.map((n) => n.id))
    expect(numberIds.size).toBe(TESTABLE_NUMBERS.length)

    // Every category has meaningful coverage
    for (const cat of CATEGORY_META) {
      expect(getQuestionsByCategory(cat.id).length).toBeGreaterThanOrEqual(20)
    }
  })

  it('validates every question structure, 4 unique non-empty options, and references', () => {
    for (const q of ALL_QUESTIONS) {
      expect(q.prompt.trim().length).toBeGreaterThan(10)
      expect(q.options).toHaveLength(4)
      expect([0, 1, 2, 3]).toContain(q.correctIndex)
      const normalized = q.options.map((o) => o.trim().toLowerCase())
      expect(normalized.every((o) => o.length > 0)).toBe(true)
      expect(new Set(normalized).size).toBe(4)
      expect(q.explanation.trim().length).toBeGreaterThan(15)
      expect(q.handbookRef.trim().length).toBeGreaterThan(5)
      if (q.section === 'signs') {
        expect(q.signId).toBeTruthy()
        expect(SIGN_BY_ID[q.signId!]).toBeDefined()
      }
    }
  })

  it('validates sign metadata across all 5 MTO categories and renders crisp non-fallback local SVG markup for every sign', () => {
    const requiredCategories: SignCategory[] = ['unique', 'regulatory', 'warning', 'temporary', 'information']
    for (const category of requiredCategories) {
      expect(SIGNS.some((s) => s.category === category)).toBe(true)
    }

    expect(SIGN_BY_ID['school-bus-both-directions']).toBeDefined()

    for (const sign of SIGNS) {
      expect(sign.name.trim().length).toBeGreaterThan(2)
      expect(sign.shapeLabel.trim().length).toBeGreaterThan(2)
      expect(sign.colorLabel.trim().length).toBeGreaterThan(2)
      expect(sign.meaning.trim().length).toBeGreaterThan(10)
      expect(sign.lawNote.trim().length).toBeGreaterThan(10)
      expect(sign.memoryCue.trim().length).toBeGreaterThan(5)

      const html = renderToStaticMarkup(React.createElement(OntarioSignSvg, { signId: sign.id }))
      expect(html).toContain('<svg')
      expect(html).toContain('viewBox="0 0 200 200"')
      // Must not hit default '?' fallback
      expect(html).not.toContain('>?<')
      // Must not reference external hotlinked images (excluding standard SVG xmlns URI)
      const withoutXmlns = html.replace('xmlns="http://www.w3.org/2000/svg"', '')
      expect(withoutXmlns).not.toMatch(/https?:\/\//i)
      expect(html).not.toContain('<image')
    }

    // Every defined sign is represented by at least one question
    const coveredSignIds = new Set(SIGN_QUESTIONS.map((q) => q.signId))
    for (const sign of SIGNS) {
      expect(coveredSignIds.has(sign.id)).toBe(true)
    }
  })
})

describe('Live-Verified 2025–2027 Ontario Law Accuracy Guardrails', () => {
  it('enforces the current $5,000 collision reporting threshold (and zero stale $2,000 correct answers)', () => {
    const collisionQ = ALL_QUESTIONS.find((q) => q.id === 'we-01')
    expect(collisionQ).toBeDefined()
    expect(collisionQ!.options[collisionQ!.correctIndex]).toContain('$5,000')
    expect(collisionQ!.options[collisionQ!.correctIndex]).not.toContain('$2,000')

    for (const q of ALL_QUESTIONS) {
      if (q.prompt.toLowerCase().includes('collision') && q.prompt.toLowerCase().includes('report')) {
        expect(q.options[q.correctIndex]).not.toMatch(/\$2,000/)
      }
    }

    const ref5000 = TESTABLE_NUMBERS.find((n) => n.id === 'num-collision-5000')
    expect(ref5000?.value).toBe('$5,000')
  })

  it('enforces exact impaired driving effective dates: Jan 1, 2026 (7/14/30d + 10-yr look-back) & July 1, 2026 (interlock / P condition)', () => {
    const warnQ = ALL_QUESTIONS.find((q) => q.id === 'dp-16')
    expect(warnQ).toBeDefined()
    expect(warnQ!.prompt).toContain('January 1, 2026')
    expect(warnQ!.prompt).toContain('10-year look-back')
    expect(warnQ!.options[warnQ!.correctIndex]).toContain('7 days (1st), 14 days (2nd), and 30 days (3rd)')
    expect(warnQ!.explanation).toContain('January 1, 2026')

    const lookbackQ = ALL_QUESTIONS.find((q) => q.id === 'dp-17')
    expect(lookbackQ).toBeDefined()
    expect(lookbackQ!.options[lookbackQ!.correctIndex]).toContain('10 years')
    expect(lookbackQ!.explanation).toContain('January 1, 2026')

    const pCondQ = ALL_QUESTIONS.find((q) => q.id === 'dp-19')
    expect(pCondQ).toBeDefined()
    expect(pCondQ!.prompt).toContain('July 1, 2026')
    expect(pCondQ!.options[pCondQ!.correctIndex]).toContain('"P" condition')

    const interlockQ = ALL_QUESTIONS.find((q) => q.id === 'dp-24')
    expect(interlockQ).toBeDefined()
    expect(interlockQ!.prompt).toContain('July 1, 2026')
    expect(interlockQ!.options[interlockQ!.correctIndex]).toContain('9 months')

    const refWarn = TESTABLE_NUMBERS.find((n) => n.id === 'num-warn-2026')
    expect(refWarn?.value).toBe('7 / 14 / 30 days')
    expect(refWarn?.detail).toContain('January 1, 2026')
    expect(refWarn?.detail).toContain('10-year look-back')
    expect(refWarn?.detail).not.toContain('July 1, 2026')

    const refJuly = TESTABLE_NUMBERS.find((n) => n.id === 'num-interlock-july2026')
    expect(refJuly?.detail).toContain('July 1, 2026')
    expect(refJuly?.detail).toContain('"P"')

    // Zero outdated 3/7/30-day schedule as a correct answer & zero July 1, 2026 attribution on warn-range suspensions
    for (const q of ALL_QUESTIONS) {
      const correct = q.options[q.correctIndex]
      expect(correct).not.toMatch(/3 days \(1st\), 7 days \(2nd\)/i)
      if (q.prompt.toLowerCase().includes('warn range') || q.prompt.toLowerCase().includes('warn-range')) {
        expect(q.prompt).not.toContain('July 1, 2026')
        expect(q.explanation).not.toContain('July 1, 2026')
      }
    }
  })

  it('enforces Jan 1, 2027 Move Over expansion for stopped amber work vehicles and distinguishes from red/blue emergency stops', () => {
    const moveOverBase = ALL_QUESTIONS.find((q) => q.id === 'row-08')
    expect(moveOverBase).toBeDefined()
    expect(moveOverBase!.explanation).toContain('do NOT pull over and stop')

    const moveOverQ = ALL_QUESTIONS.find((q) => q.id === 'row-09')
    expect(moveOverQ).toBeDefined()
    expect(moveOverQ!.prompt).toContain('January 1, 2027')
    expect(moveOverQ!.prompt).toContain('flashing amber lights')
    expect(moveOverQ!.options[moveOverQ!.correctIndex]).toContain('slow down and move over')
    expect(moveOverQ!.options[moveOverQ!.correctIndex]).toContain('NOT pull over and stop')
    expect(moveOverQ!.explanation).toContain('slow down and move over')
    expect(moveOverQ!.explanation).toContain('NOT pull over and stop')

    const refMoveOver = TESTABLE_NUMBERS.find((n) => n.id === 'num-move-over-2027')
    expect(refMoveOver?.detail).toContain('January 1, 2027')
    expect(refMoveOver?.detail).toContain('flashing amber lights')
    expect(refMoveOver?.examTrap).toContain('do NOT pull over and stop')
  })

  it('enforces 110 km/h permanent highways, 150 km/h stunt driving, novice vs full demerits/distracted sanctions, and key MTO distances', () => {
    const stuntQ = ALL_QUESTIONS.find((q) => q.id === 'sh-03')
    expect(stuntQ?.prompt).toContain('110 km/h')
    expect(stuntQ?.options[stuntQ.correctIndex]).toContain('150 km/h')
    expect(stuntQ?.options[stuntQ.correctIndex]).toContain('40 km/h over')

    const ref110 = TESTABLE_NUMBERS.find((n) => n.id === 'num-110-highways')
    expect(ref110?.value).toBe('110 km/h')
    expect(ref110?.detail).toContain('110 km/h')

    const distractedNoviceQ = ALL_QUESTIONS.find((q) => q.id === 'dp-14')
    expect(distractedNoviceQ?.options[distractedNoviceQ.correctIndex]).toContain('0 demerit points')
    expect(distractedNoviceQ?.options[distractedNoviceQ.correctIndex]).toContain('30 days')
    expect(distractedNoviceQ?.options[distractedNoviceQ.correctIndex]).toContain('90 days')

    const distractedFullQ = ALL_QUESTIONS.find((q) => q.id === 'dp-15')
    expect(distractedFullQ?.options[distractedFullQ.correctIndex]).toContain('3 demerit points')

    const noviceDemeritQ = ALL_QUESTIONS.find((q) => q.id === 'dp-10')
    expect(noviceDemeritQ?.options[noviceDemeritQ.correctIndex]).toContain('9 or more points')
    const noviceResetQ = ALL_QUESTIONS.find((q) => q.id === 'dp-11')
    expect(noviceResetQ?.options[noviceResetQ.correctIndex]).toContain('4 points')

    const fullDemeritQ = ALL_QUESTIONS.find((q) => q.id === 'dp-12')
    expect(fullDemeritQ?.options[fullDemeritQ.correctIndex]).toContain('15 or more points')
    expect(fullDemeritQ?.options[fullDemeritQ.correctIndex]).toContain('7 points')
    const fullMilestonesQ = ALL_QUESTIONS.find((q) => q.id === 'dp-25')
    expect(fullMilestonesQ?.options[fullMilestonesQ.correctIndex]).toContain('6–8 points')
    expect(fullMilestonesQ?.options[fullMilestonesQ.correctIndex]).toContain('9–14 points')

    const crossoverQ = ALL_QUESTIONS.find((q) => q.id === 'row-27')
    expect(crossoverQ?.options[crossoverQ.correctIndex]).toBe('30 metres')
    expect(TESTABLE_NUMBERS.find((n) => n.id === 'num-crossover-30m')?.value).toBe('30 m')

    const hillParkQ = ALL_QUESTIONS.find((q) => q.id === 'sh-23')
    expect(hillParkQ?.options[hillParkQ.correctIndex]).toContain('125 metres')
    expect(TESTABLE_NUMBERS.find((n) => n.id === 'num-hill-park-125m')?.value).toBe('125 m')
  })
})

describe('Dynamic UI Counts Guardrail', () => {
  it('verifies no UI file hardcodes sign, question, or exam total counts', () => {
    const entries = Object.entries(UI_SOURCE_FILES)
    expect(entries.length).toBe(8)

    const hardcodedTotalsPattern = /\b(58|62|63|115|172|179|180)\b|40-question/i
    const hardcodedCountPhrasePattern = /\b(\d+\s+(?:road\s+)?(?:signs?|questions?|rules?|cards?|categories)|all\s+\d+)\b/i

    for (const [filePath, source] of entries) {
      expect(source, `${filePath} contains a hardcoded bank total literal`).not.toMatch(hardcodedTotalsPattern)
      expect(source, `${filePath} contains a hardcoded count phrase`).not.toMatch(hardcodedCountPhrasePattern)
    }

    const combinedUi = entries.map(([, src]) => src).join('\n')
    expect(combinedUi).toContain('SIGNS.length')
    expect(combinedUi).toContain('ALL_QUESTIONS.length')
    expect(combinedUi).toContain('EXAM_SECTION_COUNT')
  })
})

describe('Authentic DriveTest Exam Engine & Scoring', () => {
  it('builds exact 20 Signs + 20 Rules exams with zero duplicate signId across 50 runs (fresh & adversarial Challenge Bank states) and shuffles options cleanly', () => {
    let sawShuffledPositionChange = false

    // Adversarial progress: mark all signs mastered EXCEPT two pairs of questions that share the same signId
    const adversarialProgress: Record<string, QuestionProgress> = {}
    for (const q of SIGN_QUESTIONS) {
      adversarialProgress[q.id] = {
        attempts: 5,
        correct: 5,
        wrong: 0,
        consecutiveCorrect: 5,
        lastAnsweredAt: '2026-12-26T10:00:00Z',
        inChallengeBank: false,
        bookmarked: false,
      }
    }
    // Force both questions for 'bicycle-route' and both questions for 'road-work-ahead' into Challenge Bank
    for (const q of SIGN_QUESTIONS.filter((item) => item.signId === 'bicycle-route' || item.signId === 'road-work-ahead')) {
      adversarialProgress[q.id] = {
        attempts: 2,
        correct: 0,
        wrong: 2,
        consecutiveCorrect: 0,
        lastAnsweredAt: '2026-12-26T11:00:00Z',
        inChallengeBank: true,
        bookmarked: true,
      }
    }

    for (let run = 1; run <= 50; run++) {
      const rng = createSeededRng(run * 7919)
      const progress = run <= 40 ? {} : adversarialProgress
      const exam = buildDriveTestExam(progress, rng)

      expect(exam.signs).toHaveLength(EXAM_SECTION_COUNT)
      expect(exam.rules).toHaveLength(EXAM_SECTION_COUNT)

      // Zero duplicate question IDs overall
      const allIds = [...exam.signs, ...exam.rules].map((item) => item.question.id)
      expect(new Set(allIds).size).toBe(EXAM_SECTION_COUNT * 2)

      // Zero duplicate signId within the 20-question Road Signs section
      const signIds = exam.signs.map((item) => item.question.signId)
      expect(signIds.every(Boolean)).toBe(true)
      expect(new Set(signIds).size).toBe(EXAM_SECTION_COUNT)

      // Balanced spread across all 5 rules categories (4 each = 20)
      const rulesByCat = new Map<string, number>()
      for (const item of exam.rules) {
        rulesByCat.set(item.question.category, (rulesByCat.get(item.question.category) ?? 0) + 1)
      }
      expect(rulesByCat.size).toBe(5)
      for (const count of rulesByCat.values()) {
        expect(count).toBe(4)
      }

      // On adversarial runs, both weak signIds must appear exactly once (not twice!)
      if (run > 40) {
        expect(signIds.filter((id) => id === 'bicycle-route')).toHaveLength(1)
        expect(signIds.filter((id) => id === 'road-work-ahead')).toHaveLength(1)
      }

      // Shuffled options always preserve exact correct answer string
      for (const item of [...exam.signs, ...exam.rules]) {
        const expectedCorrectText = item.question.options[item.question.correctIndex]
        expect(item.options[item.correctIndex]).toBe(expectedCorrectText)
        expect(new Set(item.options).size).toBe(4)
        if (item.correctIndex !== item.question.correctIndex) {
          sawShuffledPositionChange = true
        }
      }
    }

    expect(sawShuffledPositionChange).toBe(true)
  })

  it('prepareShuffledQuestion keeps exact option set and accurate correctIndex', () => {
    const q = ALL_QUESTIONS[0]
    const prepared = prepareShuffledQuestion(q, createSeededRng(42))
    expect(prepared.options[prepared.correctIndex]).toBe(q.options[q.correctIndex])
    expect([...prepared.options].sort()).toEqual([...q.options].sort())
  })

  it('grades Road Signs and Rules of the Road independently against the 16/20 (80%) threshold', () => {
    const makeRecords = (signsCorrect: number, rulesCorrect: number): ExamAnswerRecord[] => {
      const records: ExamAnswerRecord[] = []
      for (let i = 0; i < EXAM_SECTION_COUNT; i++) {
        const ok = i < signsCorrect
        records.push({
          questionId: `rs-${i + 1}`,
          section: 'signs',
          selectedIndex: ok ? 0 : 1,
          correctIndex: 0,
          isCorrect: ok,
        })
      }
      for (let i = 0; i < EXAM_SECTION_COUNT; i++) {
        const ok = i < rulesCorrect
        records.push({
          questionId: `row-${i + 1}`,
          section: 'rules',
          selectedIndex: ok ? 0 : 1,
          correctIndex: 0,
          isCorrect: ok,
        })
      }
      return records
    }

    // Boundary PASS: 16/20 + 16/20
    const passBoundary = scoreDriveTestExam(makeRecords(EXAM_PASS_THRESHOLD, EXAM_PASS_THRESHOLD), 420)
    expect(passBoundary.signsPassed).toBe(true)
    expect(passBoundary.rulesPassed).toBe(true)
    expect(passBoundary.overallPassed).toBe(true)

    // Signs PASS (20/20) + Rules FAIL (15/20) -> Overall FAIL
    const failRules = scoreDriveTestExam(makeRecords(20, 15), 300)
    expect(failRules.signsPassed).toBe(true)
    expect(failRules.rulesPassed).toBe(false)
    expect(failRules.overallPassed).toBe(false)

    // Signs FAIL (15/20) + Rules PASS (20/20) -> Overall FAIL
    const failSigns = scoreDriveTestExam(makeRecords(15, 20), 300)
    expect(failSigns.signsPassed).toBe(false)
    expect(failSigns.rulesPassed).toBe(true)
    expect(failSigns.overallPassed).toBe(false)

    // Total 0/20 + 0/20 -> FAIL
    const failZero = scoreDriveTestExam(makeRecords(0, 0), 0)
    expect(failZero.overallPassed).toBe(false)
  })
})

describe('Challenge Bank, Persistence, JSON Backup & Sync Code', () => {
  it('auto-adds missed questions to Challenge Bank and graduates after 2 consecutive correct answers', () => {
    let state = createInitialState()
    state = recordAnswerInState(state, 'we-01', false, '2026-12-26T10:00:00Z')
    expect(state.progressById['we-01'].inChallengeBank).toBe(true)
    expect(state.progressById['we-01'].consecutiveCorrect).toBe(0)

    // 1st correct answer -> still in Challenge Bank (1/2)
    state = recordAnswerInState(state, 'we-01', true, '2026-12-26T10:01:00Z')
    expect(state.progressById['we-01'].inChallengeBank).toBe(true)
    expect(state.progressById['we-01'].consecutiveCorrect).toBe(1)

    // 2nd consecutive correct answer -> graduates out!
    state = recordAnswerInState(state, 'we-01', true, '2026-12-26T10:02:00Z')
    expect(state.progressById['we-01'].consecutiveCorrect).toBe(CHALLENGE_GRADUATION_STREAK)
    expect(state.progressById['we-01'].inChallengeBank).toBe(false)

    // Manual bookmark persists independently
    state = toggleBookmarkInState(state, 'we-01')
    expect(state.progressById['we-01'].bookmarked).toBe(true)
    state = recordAnswerInState(state, 'we-01', false)
    state = markMasteredInState(state, 'we-01')
    expect(state.progressById['we-01'].inChallengeBank).toBe(false)
    expect(state.progressById['we-01'].bookmarked).toBe(true)
  })

  it('auto-populates Challenge Bank from missed mock exam questions', () => {
    let state = createInitialState()
    const attempt = scoreDriveTestExam(
      [
        { questionId: 'rs-01', section: 'signs', selectedIndex: 1, correctIndex: 1, isCorrect: true },
        { questionId: 'rs-02', section: 'signs', selectedIndex: 0, correctIndex: 2, isCorrect: false },
      ],
      125,
    )
    state = recordExamAttemptInState(state, attempt)
    expect(state.examHistory).toHaveLength(1)
    expect(state.progressById['rs-01'].inChallengeBank).toBe(false)
    expect(state.progressById['rs-02'].inChallengeBank).toBe(true)
  })

  it('roundtrips JSON backup and Sync Code cleanly (including wrapped whitespace) while rejecting malformed or unsafe inputs', () => {
    let state = createInitialState()
    state = recordAnswerInState(state, 'dp-16', false)
    state = toggleBookmarkInState(state, 'row-09')
    state = setSignCardStatusInState(state, 'stop', 'known')
    state = {
      ...state,
      preferences: { hapticsEnabled: false, showTimerInExam: true, showKeyboardHints: false },
    }

    const json = exportBackupJson(state)
    const fromJson = importBackupJson(json)
    expect(fromJson).toEqual(state)

    const syncCode = exportSyncCode(state)
    expect(syncCode.startsWith('G1ON1:')).toBe(true)
    const fromSync = importSyncCode(syncCode)
    expect(fromSync).toEqual(state)

    // Line-wrapped / whitespace-padded Sync Code copied from chat/email still imports cleanly
    const wrappedSync = `  ${syncCode.slice(0, 24)}\n  ${syncCode.slice(24)}  `
    expect(importSyncCode(wrappedSync)).toEqual(state)

    // Prototype pollution keys are silently dropped on import
    const unsafeJson = '{"version":1,"progressById":{"__proto__":{"attempts":9}},"cardStatusBySignId":{"constructor":"known"},"examHistory":[]}'
    const cleaned = importBackupJson(unsafeJson)
    expect(Object.prototype.hasOwnProperty.call(cleaned.progressById, '__proto__')).toBe(false)
    expect(Object.prototype.hasOwnProperty.call(cleaned.cardStatusBySignId, 'constructor')).toBe(false)

    // Malformed / boundary error cases
    expect(() => importBackupJson('')).toThrow()
    expect(() => importBackupJson('{bad json')).toThrow()
    expect(() => importBackupJson(JSON.stringify({ version: 99 }))).toThrow()
    expect(() => importBackupJson(JSON.stringify({ version: 1 }))).toThrow()
    expect(() => importSyncCode('NOT_A_CODE')).toThrow()
    expect(() => importSyncCode('G1ON1:   ')).toThrow()
    expect(() => importSyncCode('G1ON1:%%%corrupted%%%')).toThrow()
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(125)).toBe('2:05')
  })
})
