import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCw,
  Shuffle,
  X,
} from 'lucide-react'
import type { SignCategory } from '../types/trainer'
import { SIGNS, SIGN_CATEGORIES } from '../data/signs'
import { OntarioSignSvg } from '../components/signs/OntarioSignSvg'
import { useTrainerStore } from '../store/useTrainerStore'
import { shuffleArray } from '../data/questions'
import { triggerHaptic } from '../utils/storage'

type CardFilter = 'all' | 'review' | SignCategory

export const FlashcardsView: React.FC = () => {
  const { state, setSignCardStatus } = useTrainerStore()
  const [filter, setFilter] = useState<CardFilter>('all')
  const [showDecoder, setShowDecoder] = useState(false)
  const [deckIds, setDeckIds] = useState<string[]>(() => SIGNS.map((s) => s.id))
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [dragX, setDragX] = useState(0)

  const touchStartX = useRef<number | null>(null)

  const reviewCount = useMemo(
    () => SIGNS.filter((s) => state.cardStatusBySignId[s.id] !== 'known').length,
    [state.cardStatusBySignId],
  )

  const knownCount = SIGNS.length - reviewCount

  const filteredSigns = useMemo(() => {
    if (filter === 'all') return SIGNS
    if (filter === 'review') {
      return SIGNS.filter((s) => state.cardStatusBySignId[s.id] !== 'known')
    }
    return SIGNS.filter((s) => s.category === filter)
  }, [filter, state.cardStatusBySignId])

  // Sync deck when filter changes
  useEffect(() => {
    setDeckIds(filteredSigns.map((s) => s.id))
    setCardIndex(0)
    setFlipped(false)
    setDragX(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter])

  const activeDeck = useMemo(() => {
    const byId = new Map(SIGNS.map((s) => [s.id, s]))
    return deckIds.map((id) => byId.get(id)).filter((s): s is NonNullable<typeof s> => Boolean(s))
  }, [deckIds])

  const currentSign = activeDeck[cardIndex] ?? activeDeck[0]

  const rateCard = useCallback(
    (status: 'learning' | 'known') => {
      if (!currentSign) return
      setSignCardStatus(currentSign.id, status)
      triggerHaptic(state.preferences.hapticsEnabled, status === 'known' ? 12 : 20)
      setFlipped(false)
      setDragX(0)
      setCardIndex((prev) => (activeDeck.length > 0 ? (prev + 1) % activeDeck.length : 0))
    },
    [activeDeck.length, currentSign, setSignCardStatus, state.preferences.hapticsEnabled],
  )

  const handleShuffle = useCallback(() => {
    setDeckIds((prev) => shuffleArray(prev))
    setCardIndex(0)
    setFlipped(false)
  }, [])

  // Keyboard shortcuts: Space flip, Left learning, Right known, S shuffle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        setFlipped((f) => !f)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        rateCard('known')
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        rateCard('learning')
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleShuffle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleShuffle, rateCard])

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const delta = e.touches[0].clientX - touchStartX.current
    setDragX(Math.max(-110, Math.min(110, delta)))
  }

  const onTouchEnd = () => {
    if (touchStartX.current === null) return
    if (dragX > 65) {
      rateCard('known')
    } else if (dragX < -65) {
      rateCard('learning')
    } else {
      setDragX(0)
    }
    touchStartX.current = null
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header & Progress */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Ontario Road Sign Cards</h1>
          <p className="text-xs text-stone-secondary font-mono">
            {knownCount}/{SIGNS.length} known • 100% local vector SVGs
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowDecoder((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle hover:border-border-strong text-xs font-semibold text-stone-secondary hover:text-ink cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-amber-accent" />
            <span>Shape Decoder</span>
            {showDecoder ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface border border-border-subtle hover:border-border-strong text-xs font-semibold text-stone-secondary hover:text-ink cursor-pointer"
            title="Shuffle deck (S)"
          >
            <Shuffle className="w-3.5 h-3.5 text-amber-accent" />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Collapsible Shapes & Colours Decoder */}
      {showDecoder && (
        <div className="rounded-2xl border border-border-subtle bg-surface p-4 space-y-2.5 animate-slide-in">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-bright">
            MTO Sign Shape & Colour Quick Decoder
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {SIGN_CATEGORIES.map((c) => (
              <div
                key={c.id}
                className="rounded-xl bg-surface-elevated/80 border border-border-subtle p-3 space-y-1"
              >
                <div className="font-display font-bold text-ink">{c.label}</div>
                <p className="text-stone-secondary">{c.shapeSummary}</p>
                <p className="text-[11px] text-amber-bright/90">{c.colorSummary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Chips (All counts dynamic from SIGNS) */}
      <div className="flex sm:flex-wrap gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
            filter === 'all'
              ? 'bg-amber-accent text-obsidian border-amber-accent'
              : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
          }`}
        >
          All {SIGNS.length}
        </button>
        <button
          type="button"
          onClick={() => setFilter('review')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
            filter === 'review'
              ? 'bg-amber-accent text-obsidian border-amber-accent'
              : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
          }`}
        >
          Needs Review ({reviewCount})
        </button>
        {SIGN_CATEGORIES.map((cat) => {
          const count = SIGNS.filter((s) => s.category === cat.id).length
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFilter(cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                filter === cat.id
                  ? 'bg-amber-accent text-obsidian border-amber-accent'
                  : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
              }`}
            >
              {cat.shortLabel} ({count})
            </button>
          )
        })}
      </div>

      {/* Active Flashcard Stage */}
      {!currentSign ? (
        <div className="rounded-3xl border border-border-subtle bg-surface p-8 text-center space-y-3">
          <p className="font-display font-bold text-lg text-pass">
            Every sign in this filter is marked Known!
          </p>
          <p className="text-sm text-stone-secondary">
            Switch back to "All {SIGNS.length}" to review the full library.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="px-4 py-2 rounded-xl bg-amber-accent text-obsidian font-bold text-sm cursor-pointer"
          >
            Show All {SIGNS.length} Signs
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div
            className="flashcard-perspective select-none"
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            style={{
              transform: `translateX(${dragX}px) rotate(${dragX * 0.04}deg)`,
              transition: dragX === 0 ? 'transform 180ms ease-out' : 'none',
            }}
          >
            <div
              role="button"
              tabIndex={0}
              aria-label="Flip flashcard"
              onClick={() => setFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  setFlipped((f) => !f)
                }
              }}
              className={`flashcard-inner relative w-full min-h-[370px] sm:min-h-[400px] cursor-pointer ${
                flipped ? 'is-flipped' : ''
              }`}
            >
              {/* FRONT FACE */}
              <div className="flashcard-face absolute inset-0 rounded-3xl border border-border-subtle bg-surface p-5 sm:p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="px-2.5 py-0.5 rounded-full bg-surface-elevated border border-border-subtle text-stone-secondary capitalize">
                    {currentSign.category}
                  </span>
                  <span className="text-stone-muted">
                    {cardIndex + 1} / {activeDeck.length}
                  </span>
                </div>

                <div className="sign-pedestal rounded-2xl border border-border-subtle/80 py-8 px-6 my-4 flex items-center justify-center flex-1">
                  <OntarioSignSvg
                    signId={currentSign.id}
                    className="w-44 h-44 sm:w-52 sm:h-52 drop-shadow-lg"
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-stone-muted">
                  <span>{currentSign.shapeLabel}</span>
                  <span className="inline-flex items-center gap-1 text-amber-bright font-medium">
                    <RotateCw className="w-3.5 h-3.5" />
                    Tap or Space to flip
                  </span>
                </div>
              </div>

              {/* BACK FACE */}
              <div className="flashcard-face flashcard-back absolute inset-0 rounded-3xl border border-amber-accent/45 bg-surface p-5 sm:p-6 flex flex-col justify-between overflow-y-auto">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-mono text-[11px] uppercase tracking-wider text-amber-bright">
                      {currentSign.shapeLabel} • {currentSign.colorLabel}
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-ink mt-1">
                      {currentSign.name}
                    </h2>
                  </div>
                  <div className="sign-pedestal rounded-xl p-2 border border-border-subtle shrink-0">
                    <OntarioSignSvg signId={currentSign.id} className="w-14 h-14" />
                  </div>
                </div>

                <div className="space-y-3 my-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase text-stone-muted">Meaning</div>
                    <p className="text-sm sm:text-base text-ink leading-relaxed">
                      {currentSign.meaning}
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase text-stone-muted">
                      Ontario MTO Rule
                    </div>
                    <p className="text-xs sm:text-sm text-stone-secondary leading-relaxed">
                      {currentSign.lawNote}
                    </p>
                  </div>

                  <div className="rounded-xl bg-amber-soft/75 border border-amber-accent/35 px-3.5 py-2.5 text-xs text-amber-bright">
                    <span className="font-bold">Memory Cue: </span>
                    {currentSign.memoryCue}
                  </div>
                </div>

                <div className="text-[11px] font-mono text-stone-muted flex items-center justify-between">
                  <span>Swipe left = Learning • Swipe right = Got It</span>
                  <span className="capitalize">
                    Status: {state.cardStatusBySignId[currentSign.id] ?? 'unseen'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Rating Controls */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => rateCard('learning')}
              className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl bg-fail-soft/70 hover:bg-fail-soft border border-fail/40 text-fail font-semibold text-sm transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Learning</span>
            </button>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl bg-surface-elevated hover:border-border-strong border border-border-subtle text-ink font-semibold text-sm transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4 text-amber-accent" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              onClick={() => rateCard('known')}
              className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl bg-pass-soft/75 hover:bg-pass-soft border border-pass/40 text-pass font-semibold text-sm transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Got It</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
