import React, { useMemo, useRef, useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  Smartphone,
  Trash2,
  Upload,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { useTrainerStore } from '../store/useTrainerStore'
import { ALL_QUESTIONS } from '../data/questions'
import { SIGNS } from '../data/signs'

export const SettingsView: React.FC = () => {
  const {
    state,
    isOnline,
    canInstallPwa,
    isStandalone,
    promptPwaInstall,
    updatePreferences,
    getBackupJson,
    restoreFromBackupJson,
    getSyncCode,
    restoreFromSyncCode,
    resetAllProgress,
  } = useTrainerStore()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [syncInput, setSyncInput] = useState('')
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'err'
    text: string
  } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [copiedSync, setCopiedSync] = useState(false)

  const attemptedCount = useMemo(
    () => ALL_QUESTIONS.filter((q) => (state.progressById[q.id]?.attempts ?? 0) > 0).length,
    [state.progressById],
  )
  const knownSignsCount = useMemo(
    () => SIGNS.filter((s) => state.cardStatusBySignId[s.id] === 'known').length,
    [state.cardStatusBySignId],
  )

  const handleDownloadBackup = () => {
    const json = getBackupJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const today = new Date().toISOString().slice(0, 10)
    const a = document.createElement('a')
    a.href = url
    a.download = `g1-ontario-backup-${today}.json`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setStatusMessage({ type: 'ok', text: `Downloaded g1-ontario-backup-${today}.json` })
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      restoreFromBackupJson(text)
      setStatusMessage({ type: 'ok', text: 'Backup restored cleanly! All stats and history updated.' })
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not import backup file.',
      })
    } finally {
      e.target.value = ''
    }
  }

  const handleCopySyncCode = async () => {
    const code = getSyncCode()
    try {
      await navigator.clipboard.writeText(code)
      setCopiedSync(true)
      window.setTimeout(() => setCopiedSync(false), 2000)
      setStatusMessage({
        type: 'ok',
        text: 'Sync Code copied to clipboard — paste it on your phone or PC to transfer progress.',
      })
    } catch {
      setSyncInput(code)
      setStatusMessage({
        type: 'ok',
        text: 'Sync Code placed in the box below — select and copy it manually.',
      })
    }
  }

  const handleApplySyncCode = () => {
    if (!syncInput.trim()) {
      setStatusMessage({ type: 'err', text: 'Paste a G1ON1:... Sync Code first.' })
      return
    }
    try {
      restoreFromSyncCode(syncInput)
      setSyncInput('')
      setStatusMessage({ type: 'ok', text: 'Progress restored from Sync Code!' })
    } catch (err) {
      setStatusMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Invalid Sync Code.',
      })
    }
  }

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    resetAllProgress()
    setConfirmReset(false)
    setStatusMessage({ type: 'ok', text: 'All study progress, bookmarks, and exam history cleared.' })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Offline PWA & Backup
        </h1>
        <p className="text-sm text-stone-secondary">
          Zero accounts, zero cloud tracking. Your study progress lives privately on this device and
          moves cleanly between PC and Android anytime.
        </p>
      </div>

      {statusMessage && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm animate-slide-in ${
            statusMessage.type === 'ok'
              ? 'bg-pass-soft/70 border-pass/40 text-pass'
              : 'bg-fail-soft/70 border-fail/40 text-fail'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Offline & Android Install Card */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-5 h-5 text-amber-accent" />
            <h2 className="font-display font-bold text-base text-ink">
              Offline App Status & Android Install
            </h2>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
              isOnline
                ? 'bg-pass-soft/60 text-pass border-pass/30'
                : 'bg-amber-soft text-amber-bright border-amber-accent/40'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-surface-elevated border border-border-subtle p-3">
            <div className="font-mono text-base font-bold text-ink">
              {attemptedCount}/{ALL_QUESTIONS.length}
            </div>
            <div className="text-[11px] text-stone-muted">Questions Seen</div>
          </div>
          <div className="rounded-xl bg-surface-elevated border border-border-subtle p-3">
            <div className="font-mono text-base font-bold text-ink">
              {knownSignsCount}/{SIGNS.length}
            </div>
            <div className="text-[11px] text-stone-muted">Signs Known</div>
          </div>
          <div className="rounded-xl bg-surface-elevated border border-border-subtle p-3">
            <div className="font-mono text-base font-bold text-ink">
              {state.examHistory.length}
            </div>
            <div className="text-[11px] text-stone-muted">Mock Exams</div>
          </div>
        </div>

        {isStandalone ? (
          <div className="flex items-center gap-2 text-xs text-pass">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Installed and running in full-screen standalone app mode.</span>
          </div>
        ) : (
          <div className="space-y-3">
            {canInstallPwa && (
              <button
                type="button"
                onClick={() => void promptPwaInstall()}
                className="w-full py-2.5 px-4 rounded-xl bg-amber-accent hover:bg-amber-bright text-obsidian font-display font-bold text-sm cursor-pointer"
              >
                Install G1 Ontario to Home Screen
              </button>
            )}
            <div className="rounded-xl bg-surface-elevated/80 border border-border-subtle p-3.5 text-xs text-stone-secondary space-y-1">
              <div className="font-semibold text-ink">How to install on Android Chrome:</div>
              <ol className="list-decimal list-inside space-y-0.5">
                <li>Open this page in Chrome on your Android phone.</li>
                <li>Tap the top-right menu (<strong className="text-ink">⋮</strong>) → <strong className="text-ink">Add to Home screen</strong> → <strong className="text-ink">Install</strong>.</li>
                <li>Launch <strong className="text-ink">G1 Ontario</strong> from your home screen — all {ALL_QUESTIONS.length} questions, {SIGNS.length} vector signs, and fonts work offline in Airplane Mode.</li>
              </ol>
            </div>
          </div>
        )}
      </section>

      {/* JSON Backup & Sync Code */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-4">
        <h2 className="font-display font-bold text-base text-ink">
          Transfer Progress (PC ↔ Phone)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-sm font-semibold text-ink cursor-pointer"
          >
            <Download className="w-4 h-4 text-amber-accent" />
            <span>Export JSON Backup</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-sm font-semibold text-ink cursor-pointer"
          >
            <Upload className="w-4 h-4 text-amber-accent" />
            <span>Import JSON Backup</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
        </div>

        <div className="pt-2 border-t border-border-subtle space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-stone-secondary">
              Copy-Paste Sync Code
            </span>
            <button
              type="button"
              onClick={() => void handleCopySyncCode()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-soft border border-amber-accent/40 text-amber-bright text-xs font-semibold cursor-pointer"
            >
              {copiedSync ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSync ? 'Copied!' : 'Copy My Sync Code'}</span>
            </button>
          </div>
          <textarea
            rows={3}
            value={syncInput}
            onChange={(e) => setSyncInput(e.target.value)}
            placeholder="Paste a G1ON1:... sync code from another device here"
            className="w-full rounded-xl bg-obsidian border border-border-subtle p-3 font-mono text-xs text-ink placeholder:text-stone-muted"
          />
          <button
            type="button"
            onClick={handleApplySyncCode}
            className="px-4 py-2 rounded-xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-xs font-semibold text-ink cursor-pointer"
          >
            Restore From Sync Code
          </button>
        </div>
      </section>

      {/* Study Preferences */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-ink">Study Preferences</h2>
        {[
          {
            key: 'showKeyboardHints' as const,
            title: 'Show keyboard shortcut numbers (1–4)',
            desc: 'Display 1–4 keycaps beside answer choices for faster PC practice.',
          },
          {
            key: 'showTimerInExam' as const,
            title: 'Show optional elapsed clock during Mock Exam',
            desc: 'DriveTest exams are untimed; keep this off for stress-free focus.',
          },
          {
            key: 'hapticsEnabled' as const,
            title: 'Tactile vibration feedback on Android',
            desc: 'Subtle haptic pulse when tapping answers or swiping sign flashcards.',
          },
        ].map((pref) => {
          const enabled = state.preferences[pref.key]
          return (
            <div
              key={pref.key}
              className="flex items-center justify-between gap-4 py-2"
            >
              <div>
                <div className="text-sm font-medium text-ink">{pref.title}</div>
                <div className="text-xs text-stone-muted">{pref.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                aria-label={pref.title}
                onClick={() => updatePreferences({ [pref.key]: !enabled })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  enabled
                    ? 'bg-amber-accent border-amber-accent'
                    : 'bg-obsidian border-border-strong'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full transition-transform ${
                    enabled
                      ? 'translate-x-5.5 bg-obsidian'
                      : 'translate-x-1 bg-stone-secondary'
                  }`}
                />
              </button>
            </div>
          )
        })}
      </section>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-fail/30 bg-fail-soft/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-sm text-fail">Reset All Progress</h2>
          <p className="text-xs text-stone-secondary">
            Permanently clears all scores, bookmarks, flashcard status, and exam history on this
            device.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3 py-2 rounded-xl bg-surface-elevated border border-border-subtle text-xs font-semibold text-stone-secondary cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-fail/20 hover:bg-fail/30 border border-fail/50 text-fail text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{confirmReset ? 'Confirm Permanent Reset' : 'Reset Progress'}</span>
          </button>
        </div>
      </section>
    </div>
  )
}
