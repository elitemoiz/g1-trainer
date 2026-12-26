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
import type { ExamAnswerRecord } from '../types/trainer'

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

describe('Question Bank & Custom SVG Sign Library Integrity', () => {
  it('meets comprehensive bank size targets with zero duplicate IDs', () => {
    expect(ALL_QUESTIONS.length).toBeGreaterThanOrEqual(170)
    expect(SIGN_QUESTIONS.length).toBeGreaterThanOrEqual(60)
    expect(RULES_QUESTIONS.length).toBeGreaterThanOrEqual(100)
    expect(SIGNS.length).toBeGreaterThanOrEqual(58)

    const qIds = new Set(ALL_QUESTIONS.map((q) => q.id))
    expect(qIds.size).toBe(ALL_QUESTIONS.length)

    const signIds = new Set(SIGNS.map((s) => s.id))
    expect(signIds.size).toBe(SIGNS.length)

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

  it('renders crisp non-fallback local SVG markup for every single Ontario sign', () => {
    for (const sign of SIGNS) {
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

    const pCondQ = ALL_QUESTIONS.find((q) => q.id === 'dp-19')
    expect(pCondQ).toBeDefined()
    expect(pCondQ!.prompt).toContain('July 1, 2026')
    expect(pCondQ!.options[pCondQ!.correctIndex]).toContain('"P" condition')

    const refWarn = TESTABLE_NUMBERS.find((n) => n.id === 'num-warn-2026')
    expect(refWarn?.value).toBe('7 / 14 / 30 days')
    expect(refWarn?.detail).toContain('January 1, 2026')
    expect(refWarn?.detail).toContain('10-year look-back')

    const refJuly = TESTABLE_NUMBERS.find((n) => n.id === 'num-interlock-july2026')
    expect(refJuly?.detail).toContain('July 1, 2026')
    expect(refJuly?.detail).toContain('"P"')
  })

  it('enforces Jan 1, 2027 Move Over expansion for stopped amber work vehicles and distinguishes from red/blue emergency stops', () => {
    const moveOverQ = ALL_QUESTIONS.find((q) => q.id === 'row-09')
    expect(moveOverQ).toBeDefined()
    expect(moveOverQ!.prompt).toContain('January 1, 2027')
    expect(moveOverQ!.prompt).toContain('flashing amber lights')
    expect(moveOverQ!.explanation).toContain('slow down and move over')
    expect(moveOverQ!.explanation).toContain('NOT pull over and stop')

    const refMoveOver = TESTABLE_NUMBERS.find((n) => n.id === 'num-move-over-2027')
    expect(refMoveOver?.detail).toContain('January 1, 2027')
    expect(refMoveOver?.examTrap).toContain('do NOT pull over and stop')
  })

  it('enforces 110 km/h permanent highways, 150 km/h stunt driving, and novice 0-point distracted driving sanctions', () => {
    const stuntQ = ALL_QUESTIONS.find((q) => q.id === 'sh-03')
    expect(stuntQ?.options[stuntQ.correctIndex]).toContain('150 km/h')
    expect(stuntQ?.options[stuntQ.correctIndex]).toContain('40 km/h over')

    const distractedQ = ALL_QUESTIONS.find((q) => q.id === 'dp-14')
    expect(distractedQ?.options[distractedQ.correctIndex]).toContain('0 demerit points')
    expect(distractedQ?.options[distractedQ.correctIndex]).toContain('30 days')
    expect(distractedQ?.options[distractedQ.correctIndex]).toContain('90 days')
  })
})

describe('Authentic DriveTest Exam Engine & Scoring', () => {
  it('builds exact 20 Signs + 20 Rules exams with zero duplicate signId across 30 runs and shuffles options cleanly', () => {
    let sawShuffledPositionChange = false

    for (let run = 1; run <= 30; run++) {
      const rng = createSeededRng(run * 7919)
      const exam = buildDriveTestExam({}, rng)

      expect(exam.signs).toHaveLength(EXAM_SECTION_COUNT)
      expect(exam.rules).toHaveLength(EXAM_SECTION_COUNT)

      // Zero duplicate question IDs overall
      const allIds = [...exam.signs, ...exam.rules].map((item) => item.question.id)
      expect(new Set(allIds).size).toBe(EXAM_SECTION_COUNT * 2)

      // Zero duplicate signId within the 20-question Road Signs section
      const signIds = exam.signs.map((item) => item.question.signId)
      expect(signIds.every(Boolean)).toBe(true)
      expect(new Set(signIds).size).toBe(EXAM_SECTION_COUNT)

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

  it('roundtrips JSON backup and Sync Code cleanly while rejecting malformed inputs', () => {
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

    // Malformed / boundary error cases
    expect(() => importBackupJson('')).toThrow()
    expect(() => importBackupJson('{bad json')).toThrow()
    expect(() => importBackupJson(JSON.stringify({ version: 99 }))).toThrow()
    expect(() => importBackupJson(JSON.stringify({ version: 1 }))).toThrow()
    expect(() => importSyncCode('NOT_A_CODE')).toThrow()
    expect(() => importSyncCode('G1ON1:%%%corrupted%%%')).toThrow()
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(125)).toBe('2:05')
  })
})
