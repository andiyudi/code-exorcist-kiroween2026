import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

const STORAGE_KEY = 'code-exorcist:calm-mode';

interface ReducedMotionValue {
  /** True when shake/particle animations must be disabled. */
  calm: boolean;
  setCalm: (value: boolean) => void;
  toggle: () => void;
}

const ReducedMotionContext = createContext<ReducedMotionValue | null>(null);

function initialCalm(): boolean {
  if (typeof window === 'undefined') return false;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved !== null) return saved === 'true';
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export function ReducedMotionProvider({ children }: { children: ReactNode }) {
  const [calm, setCalm] = useState<boolean>(initialCalm);

  useEffect(() => {
    document.documentElement.dataset.calm = String(calm);
    window.localStorage.setItem(STORAGE_KEY, String(calm));
  }, [calm]);

  const toggle = useCallback(() => setCalm((c) => !c), []);
  const value = useMemo(() => ({ calm, setCalm, toggle }), [calm, toggle]);

  return <ReducedMotionContext.Provider value={value}>{children}</ReducedMotionContext.Provider>;
}

export function useReducedMotion(): ReducedMotionValue {
  const ctx = useContext(ReducedMotionContext);
  if (!ctx) throw new Error('useReducedMotion must be used within ReducedMotionProvider');
  return ctx;
}

export function CalmModeToggle() {
  const { calm, toggle } = useReducedMotion();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={calm}
      onClick={toggle}
      className="btn-ghost"
    >
      Calm Mode: {calm ? 'On' : 'Off'}
    </button>
  );
}
