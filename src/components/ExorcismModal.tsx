import { useEffect, useRef, useState } from 'react';
import { useExorcistStore } from '../store/useExorcistStore';
import { useReducedMotion } from '../theme/ReducedMotion';

const BANISH_MS = 900;

function DiffColumn({
  label,
  text,
  sign,
  tone,
}: {
  label: string;
  text: string;
  sign: '-' | '+';
  tone: string;
}) {
  const lines = text.length === 0 ? [] : text.split(/\r\n|\r|\n/);
  return (
    <div className="min-w-0">
      <h4 className="mb-1 text-sm font-semibold text-bone">{label}</h4>
      <pre className="overflow-x-auto rounded-md border border-slab bg-crypt p-2 font-code text-sm text-bone">
        {lines.length === 0 ? (
          <span className="text-ash">(these lines are removed)</span>
        ) : (
          lines.map((line, i) => (
            <div key={i} className={tone}>
              <span aria-hidden="true" className="select-none pr-2 text-ash">
                {sign}
              </span>
              {line}
            </div>
          ))
        )}
      </pre>
    </div>
  );
}

/** Step-by-step Exorcism Ritual for the selected spirit. Renders nothing when none is selected. */
export default function ExorcismModal() {
  const { calm } = useReducedMotion();
  const spirit = useExorcistStore((s) => s.spirits.find((x) => x.id === s.selectedSpiritId) ?? null);
  const selectSpirit = useExorcistStore((s) => s.selectSpirit);
  const performExorcism = useExorcistStore((s) => s.performExorcism);

  const [showHint, setShowHint] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [banishing, setBanishing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  const spiritId = spirit?.id ?? null;
  useEffect(() => {
    setShowHint(false);
    setShowDiff(false);
    setError(null);
    setBanishing(false);
    if (spiritId) closeRef.current?.focus();
    return () => clearTimeout(timer.current);
  }, [spiritId]);

  useEffect(() => {
    if (!spiritId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') selectSpirit(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spiritId, selectSpirit]);

  if (!spirit) return null;

  function perform() {
    if (!spirit) return;
    const result = performExorcism(spirit.id);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    if (calm) {
      selectSpirit(null);
      return;
    }
    setBanishing(true);
    timer.current = setTimeout(() => selectSpirit(null), BANISH_MS);
  }

  const lines =
    spirit.lineStart === spirit.lineEnd
      ? `line ${spirit.lineStart}`
      : `lines ${spirit.lineStart}-${spirit.lineEnd}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exorcism-title"
        className="panel relative max-h-full w-full max-w-3xl overflow-y-auto"
      >
        <h2 id="exorcism-title" className="font-gothic text-2xl text-emerald">
          {spirit.title}
        </h2>
        <p className="text-sm text-ash">
          Severity: {spirit.severity.toLowerCase()} &middot; {lines} &middot; Concept: {spirit.conceptTag}
        </p>

        {banishing && (
          <div
            role="status"
            className="my-4 flex flex-col items-center text-bone"
            data-testid="banish-animation"
          >
            <span aria-hidden="true" className="particle animate-banish text-5xl">
              {'\u{1F47B}'}
            </span>
            <p className="mt-2">Banished! The spirit fades away.</p>
          </div>
        )}

        <ol className="mt-4 space-y-4">
          <li>
            <h3 className="font-semibold text-amber">Step 1: Why this happens</h3>
            <p className="text-bone">{spirit.beginnerExplanation}</p>
          </li>
          <li>
            <h3 className="font-semibold text-amber">Step 2: Try fixing it yourself</h3>
            {showHint ? (
              <p className="text-bone">{spirit.hint}</p>
            ) : (
              <button type="button" className="btn-ghost mt-1" onClick={() => setShowHint(true)}>
                Show hint
              </button>
            )}
          </li>
          <li>
            <h3 className="font-semibold text-amber">Step 3: Preview the patch</h3>
            {showDiff ? (
              <div className="mt-1 grid gap-3 sm:grid-cols-2" data-testid="diff-preview">
                <DiffColumn label="Before" text={spirit.originalSnippet} sign="-" tone="text-blood" />
                <DiffColumn label="After" text={spirit.exorcisedSnippet} sign="+" tone="text-emerald" />
              </div>
            ) : (
              <button type="button" className="btn-ghost mt-1" onClick={() => setShowDiff(true)}>
                Preview the fix
              </button>
            )}
          </li>
        </ol>

        {error && (
          <p role="alert" className="mt-4 text-amber">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" onClick={perform} disabled={banishing}>
            Perform Exorcism
          </button>
          <button
            type="button"
            ref={closeRef}
            className="btn-ghost"
            onClick={() => selectSpirit(null)}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
