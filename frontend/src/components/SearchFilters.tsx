import clsx from 'clsx';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { CATEGORY_META } from '../lib/categories';
import { CATEGORIES, EMPTY_FILTERS, type EventFilters } from '../types';

interface SearchFiltersProps {
  value: EventFilters;
  onChange: (filters: EventFilters) => void;
}

/** Search box + category chips, with venue / date / price filters in an expandable panel. */
export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const [showMore, setShowMore] = useState(false);
  const set = <K extends keyof EventFilters>(key: K, next: EventFilters[K]) => onChange({ ...value, [key]: next });
  const hasFilters = Object.values(value).some(Boolean);
  const advancedCount = [value.venue, value.from, value.to, value.minPrice, value.maxPrice].filter(Boolean).length;

  return (
    <section aria-label="Search and filter events" className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
          <label htmlFor="search-name" className="sr-only">
            Search events
          </label>
          <input
            id="search-name"
            type="search"
            placeholder="Search events by name…"
            value={value.name}
            onChange={(e) => set('name', e.target.value)}
            className="input rounded-full py-3.5 pl-12 text-base shadow-ticket"
          />
        </div>
        <button
          type="button"
          className={clsx('btn-ghost shrink-0 rounded-full px-4', showMore && 'border-ink')}
          aria-expanded={showMore}
          aria-controls="advanced-filters"
          onClick={() => setShowMore((s) => !s)}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          <span className="hidden sm:inline">Filters</span>
          {advancedCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-accent text-[11px] text-white">
              {advancedCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category">
        <CategoryChip label="All" active={!value.category} onClick={() => set('category', '')} />
        {CATEGORIES.map((category) => (
          <CategoryChip
            key={category}
            label={CATEGORY_META[category].label}
            active={value.category === category}
            onClick={() => set('category', value.category === category ? '' : category)}
          />
        ))}
        {hasFilters && (
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink"
            onClick={() => onChange(EMPTY_FILTERS)}
          >
            <X className="size-4" aria-hidden /> Clear filters
          </button>
        )}
      </div>

      {showMore && (
        <div id="advanced-filters" className="fade-up grid gap-4 rounded-2xl bg-card p-4 shadow-ticket sm:grid-cols-2 lg:grid-cols-5">
          <Field id="filter-venue" label="Venue">
            <input id="filter-venue" className="input" placeholder="e.g. Mumbai" value={value.venue} onChange={(e) => set('venue', e.target.value)} />
          </Field>
          <Field id="filter-from" label="From date">
            <input id="filter-from" type="date" className="input" value={value.from} max={value.to || undefined} onChange={(e) => set('from', e.target.value)} />
          </Field>
          <Field id="filter-to" label="To date">
            <input id="filter-to" type="date" className="input" value={value.to} min={value.from || undefined} onChange={(e) => set('to', e.target.value)} />
          </Field>
          <Field id="filter-min" label="Min price (₹)">
            <input id="filter-min" type="number" min={0} className="input" placeholder="0" value={value.minPrice} onChange={(e) => set('minPrice', e.target.value)} />
          </Field>
          <Field id="filter-max" label="Max price (₹)">
            <input id="filter-max" type="number" min={0} className="input" placeholder="Any" value={value.maxPrice} onChange={(e) => set('maxPrice', e.target.value)} />
          </Field>
        </div>
      )}
    </section>
  );
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={clsx(
        'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors',
        active ? 'bg-ink text-white' : 'border border-line bg-white text-ink-soft hover:border-ink hover:text-ink',
      )}
    >
      {label}
    </button>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
    </div>
  );
}
