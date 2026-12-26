import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type {
  ExamAttempt,
  SignCardStatus,
  TrainerPreferences,
  TrainerState,
} from '../types/trainer'
import {
  createInitialState,
  exportBackupJson,
  exportSyncCode,
  importBackupJson,
  importSyncCode,
  loadState,
  markMasteredInState,
  recordAnswerInState,
  recordExamAttemptInState,
  saveState,
  setSignCardStatusInState,
  toggleBookmarkInState,
} from '../utils/storage'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface TrainerContextValue {
  state: TrainerState
  isOnline: boolean
  canInstallPwa: boolean
  isStandalone: boolean
  promptPwaInstall: () => Promise<boolean>
  recordAnswer: (questionId: string, isCorrect: boolean) => void
  toggleBookmark: (questionId: string) => void
  markMastered: (questionId: string) => void
  saveExamAttempt: (attempt: ExamAttempt) => void
  setSignCardStatus: (signId: string, status: SignCardStatus) => void
  updatePreferences: (patch: Partial<TrainerPreferences>) => void
  getBackupJson: () => string
  restoreFromBackupJson: (raw: string) => void
  getSyncCode: () => string
  restoreFromSyncCode: (code: string) => void
  resetAllProgress: () => void
}

const TrainerContext = createContext<TrainerContextValue | null>(null)

export function TrainerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TrainerState>(() => loadState())
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    const nav = window.navigator as Navigator & { standalone?: boolean }
    const matchesStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches
    return matchesStandalone || Boolean(nav.standalone)
  })

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const handleAppInstalled = () => {
      setInstallEvent(null)
      setIsStandalone(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  const promptPwaInstall = useCallback(async () => {
    if (!installEvent) return false
    try {
      await installEvent.prompt()
      const choice = await installEvent.userChoice
      setInstallEvent(null)
      return choice.outcome === 'accepted'
    } catch {
      setInstallEvent(null)
      return false
    }
  }, [installEvent])

  const recordAnswer = useCallback((questionId: string, isCorrect: boolean) => {
    setState((prev) => recordAnswerInState(prev, questionId, isCorrect))
  }, [])

  const toggleBookmark = useCallback((questionId: string) => {
    setState((prev) => toggleBookmarkInState(prev, questionId))
  }, [])

  const markMastered = useCallback((questionId: string) => {
    setState((prev) => markMasteredInState(prev, questionId))
  }, [])

  const saveExamAttempt = useCallback((attempt: ExamAttempt) => {
    setState((prev) => recordExamAttemptInState(prev, attempt))
  }, [])

  const setSignCardStatus = useCallback((signId: string, status: SignCardStatus) => {
    setState((prev) => setSignCardStatusInState(prev, signId, status))
  }, [])

  const updatePreferences = useCallback((patch: Partial<TrainerPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: { ...prev.preferences, ...patch },
    }))
  }, [])

  const getBackupJson = useCallback(() => exportBackupJson(state), [state])

  const restoreFromBackupJson = useCallback((raw: string) => {
    const next = importBackupJson(raw)
    setState(next)
  }, [])

  const getSyncCode = useCallback(() => exportSyncCode(state), [state])

  const restoreFromSyncCode = useCallback((code: string) => {
    const next = importSyncCode(code)
    setState(next)
  }, [])

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...createInitialState(),
      preferences: { ...prev.preferences },
    }))
  }, [])

  const value = useMemo<TrainerContextValue>(
    () => ({
      state,
      isOnline,
      canInstallPwa: installEvent !== null && !isStandalone,
      isStandalone,
      promptPwaInstall,
      recordAnswer,
      toggleBookmark,
      markMastered,
      saveExamAttempt,
      setSignCardStatus,
      updatePreferences,
      getBackupJson,
      restoreFromBackupJson,
      getSyncCode,
      restoreFromSyncCode,
      resetAllProgress,
    }),
    [
      state,
      isOnline,
      installEvent,
      isStandalone,
      promptPwaInstall,
      recordAnswer,
      toggleBookmark,
      markMastered,
      saveExamAttempt,
      setSignCardStatus,
      updatePreferences,
      getBackupJson,
      restoreFromBackupJson,
      getSyncCode,
      restoreFromSyncCode,
      resetAllProgress,
    ],
  )

  return <TrainerContext.Provider value={value}>{children}</TrainerContext.Provider>
}

export function useTrainerStore(): TrainerContextValue {
  const ctx = useContext(TrainerContext)
  if (!ctx) {
    throw new Error('useTrainerStore must be used inside TrainerProvider')
  }
  return ctx
}
