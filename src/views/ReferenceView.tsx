import React, { useMemo, useState } from 'react'
import { AlertTriangle, Search, X } from 'lucide-react'
import type { TestableNumberItem } from '../types/trainer'
import { NUMBER_GROUPS, TESTABLE_NUMBERS } from '../data/testableNumbers'

export const ReferenceView: React.FC = () => {
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<TestableNumberItem['group'] | 'all'>('all')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return TESTABLE_NUMBERS.filter((item) => {
      if (group !== 'all' && item.group !== group) return false
      if (!q) return true
      return (
        item.value.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        (item.examTrap?.toLowerCase().includes(q) ?? false)
      )
    })
  }, [group, query])

  const groupLabelById = useMemo(
    () => Object.fromEntries(NUMBER_GROUPS.map((g) => [g.id, g.label])),
    [],
  )

  const isFiltered = query.trim().length > 0 || group !== 'all'

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
          Testable Numbers Cheat Sheet
        </h1>
        <p className="text-sm text-stone-secondary">
          Every high-yield Ontario G1 number, distance, suspension threshold, and 2025–2027 law
          update in one searchable offline reference ({TESTABLE_NUMBERS.length} rules).
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search $5,000, 110 km/h, 20 m, school bus, stunt, hydrant, interlock..."
          className="w-full rounded-2xl bg-surface border border-border-subtle focus:border-amber-accent pl-11 pr-10 py-3 text-sm text-ink placeholder:text-stone-muted"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-stone-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Group Filter Pills */}
      <div className="space-y-2">
        <div className="flex sm:flex-wrap gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setGroup('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
              group === 'all'
                ? 'bg-amber-accent text-obsidian border-amber-accent'
                : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
            }`}
          >
            All ({TESTABLE_NUMBERS.length})
          </button>
          {NUMBER_GROUPS.map((g) => {
            const count = TESTABLE_NUMBERS.filter((n) => n.group === g.id).length
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroup(g.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                  group === g.id
                    ? 'bg-amber-accent text-obsidian border-amber-accent'
                    : 'bg-surface text-stone-secondary border-border-subtle hover:text-ink'
                }`}
              >
                {g.label} ({count})
              </button>
            )
          })}
        </div>

        {isFiltered && (
          <div className="flex items-center justify-between text-xs font-mono text-stone-muted">
            <span>
              Showing {filtered.length} of {TESTABLE_NUMBERS.length} rules
            </span>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setGroup('all')
              }}
              className="text-amber-bright hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border-subtle bg-surface p-8 text-center space-y-3">
          <p className="text-sm text-stone-secondary">
            No rules match &ldquo;{query}&rdquo;. Try searching &ldquo;school bus&rdquo;,
            &ldquo;5000&rdquo;, &ldquo;demerit&rdquo;, or &ldquo;hydrant&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setGroup('all')
            }}
            className="px-4 py-2 rounded-xl bg-amber-accent text-obsidian font-bold text-xs cursor-pointer"
          >
            Show All {TESTABLE_NUMBERS.length} Rules
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0"
            >
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-bold text-xs sm:text-sm px-2.5 py-1 rounded-xl bg-amber-soft border border-amber-accent/40 text-amber-bright max-w-full break-words">
                    {item.value}
                  </span>
                  {group === 'all' && (
                    <span className="font-mono text-[11px] text-stone-muted">
                      {groupLabelById[item.group]}
                    </span>
                  )}
                </div>
                <h2 className="font-display font-bold text-sm sm:text-base text-ink leading-snug">
                  {item.label}
                </h2>
                <p className="text-xs sm:text-sm text-stone-secondary leading-relaxed">
                  {item.detail}
                </p>
              </div>

              {item.examTrap && (
                <div className="rounded-xl bg-surface-elevated border border-amber-accent/30 px-3 py-2 flex items-start gap-2 text-xs text-amber-bright/95">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-accent" />
                  <span>
                    <strong className="font-semibold">Exam Trap: </strong>
                    {item.examTrap}
                  </span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
