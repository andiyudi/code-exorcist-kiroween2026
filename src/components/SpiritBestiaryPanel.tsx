import { useState } from 'react';
import { useExorcistStore } from '../store/useExorcistStore';
import type { DetectedSpirit, SpiritSeverity } from '../types/exorcist';

type Filter = 'HAUNTING' | 'BANISHED' | 'ALL';

const RANK: Record<SpiritSeverity, number> = { CRITICAL: 0, MEDIUM: 1, LOW: 2 };

const SEVERITY_LABEL: Record<SpiritSeverity, string> = {
  CRITICAL: 'Critical',
  MEDIUM: 'Medium',
  LOW: 'Low',
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'HAUNTING', label: 'Haunting' },
  { id: 'BANISHED', label: 'Banished' },
  { id: 'ALL', label: 'All' },
];

/** Active spirits first-by-severity, filtered by status. Ties keep line order. */
export function sortAndFilterSpirits(
  spirits: readonly DetectedSpirit[],
  filter: Filter,
): DetectedSpirit[] {
  return spirits
    .filter((s) => filter === 'ALL' || (filter === 'BANISHED') === s.isExorcised)
    .sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.lineStart - b.lineStart);
}

export function PurityMeter({ score }: { score: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm text-bone">
        <span id="purity-label">Sanctuary Purity</span>
        <span>{score}%</span>
      </div>
      <div
        role="progressbar"
        aria-labelledby="purity-label"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        className="mt-1 h-3 overflow-hidden rounded-full bg-crypt"
      >
        <div className="h-full bg-emerald transition-all" style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

/** Haunting List, Purity Meter and the completion summary once every spirit is banished. */
export default function SpiritBestiaryPanel() {
  const spirits = useExorcistStore((s) => s.spirits);
  const purity = useExorcistStore((s) => s.purityScore);
  const concepts = useExorcistStore((s) => s.learnedConcepts);
  const selectedId = useExorcistStore((s) => s.selectedSpiritId);
  const selectSpirit = useExorcistStore((s) => s.selectSpirit);
  const [filter, setFilter] = useState<Filter>('HAUNTING');

  if (spirits.length === 0) return null;

  const allBanished = spirits.every((s) => s.isExorcised);
  const visible = sortAndFilterSpirits(spirits, filter);

  return (
    <section className="panel mt-6" aria-labelledby="bestiary-title">
      <h2 id="bestiary-title" className="font-gothic text-xl text-emerald">
        Spirit Bestiary
      </h2>
      <div className="mt-3">
        <PurityMeter score={purity} />
      </div>

      {allBanished && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-emerald bg-crypt p-4"
          data-testid="purity-summary"
        >
          <h3 className="font-gothic text-lg text-emerald">Sanctuary Purity: 100%</h3>
          <p className="mt-1 text-bone">
            Every spirit is banished. You fixed {spirits.length}{' '}
            {spirits.length === 1 ? 'problem' : 'problems'} and learned:
          </p>
          <ul className="mt-2 list-inside list-disc text-bone">
            {concepts.length > 0 ? (
              concepts.map((c) => <li key={c}>{c}</li>)
            ) : (
              <li>Reading your code carefully</li>
            )}
          </ul>
        </div>
      )}

      <div className="mt-4 flex gap-2" role="group" aria-label="Filter spirits">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={filter === f.id ? 'btn-primary' : 'btn-ghost'}
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-3 text-ash">No spirits in this list.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {visible.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className={`w-full rounded-md border p-3 text-left hover:bg-slab ${
                  selectedId === s.id ? 'border-emerald bg-slab' : 'border-slab bg-tomb'
                }`}
                onClick={() => selectSpirit(s.id)}
              >
                <span className="block font-semibold text-bone">{s.title}</span>
                <span className="block text-sm text-ash">
                  {SEVERITY_LABEL[s.severity]} &middot;{' '}
                  {s.lineStart === s.lineEnd
                    ? `line ${s.lineStart}`
                    : `lines ${s.lineStart}-${s.lineEnd}`}{' '}
                  &middot; {s.isExorcised ? 'Banished' : 'Haunting'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
