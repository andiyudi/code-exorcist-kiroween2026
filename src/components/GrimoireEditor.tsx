import { useEffect, useMemo, useRef } from 'react';
import { EditorState, RangeSetBuilder, StateEffect, StateField, Compartment } from '@codemirror/state';
import type { Extension } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, gutter, lineNumbers } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { useExorcistStore } from '../store/useExorcistStore';
import { colors } from '../theme/tokens';
import { MAX_LINES, countLines, detectLanguage, validateCode } from '../lib/codeInput';
import type { DetectedLanguage, DetectedSpirit, SpiritSeverity } from '../types/exorcist';

export interface HauntedLine {
  line: number;
  severity: SpiritSeverity;
  exorcised: boolean;
}

const SEVERITY_RANK: Record<SpiritSeverity, number> = { LOW: 0, MEDIUM: 1, CRITICAL: 2 };

/** Flattens spirits to one entry per haunted line (highest severity wins, active beats exorcised). */
export function getHauntedLines(spirits: readonly DetectedSpirit[], lineCount: number): HauntedLine[] {
  const byLine = new Map<number, HauntedLine>();
  for (const s of spirits) {
    const start = Math.max(1, s.lineStart);
    const end = Math.min(lineCount, s.lineEnd);
    for (let line = start; line <= end; line++) {
      const next: HauntedLine = { line, severity: s.severity, exorcised: s.isExorcised };
      const cur = byLine.get(line);
      if (
        !cur ||
        (cur.exorcised && !next.exorcised) ||
        (cur.exorcised === next.exorcised && SEVERITY_RANK[next.severity] > SEVERITY_RANK[cur.severity])
      ) {
        byLine.set(line, next);
      }
    }
  }
  return [...byLine.values()].sort((a, b) => a.line - b.line);
}

class GhostMarker extends GutterMarker {
  constructor(readonly severity: SpiritSeverity) {
    super();
  }
  eq(other: GutterMarker) {
    return other instanceof GhostMarker && other.severity === this.severity;
  }
  toDOM() {
    const el = document.createElement('span');
    el.textContent = '👻';
    el.className = 'cm-ghost-marker';
    el.title = `Haunted line (${this.severity.toLowerCase()})`;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `Haunted line, ${this.severity.toLowerCase()} severity`);
    return el;
  }
}

const setHaunts = StateEffect.define<HauntedLine[]>();

const hauntField = StateField.define<HauntedLine[]>({
  create: () => [],
  update(value, tr) {
    for (const e of tr.effects) if (e.is(setHaunts)) return e.value;
    return value;
  },
});

const hauntGutter = gutter({
  class: 'cm-haunt-gutter',
  lineMarker(view, line) {
    const n = view.state.doc.lineAt(line.from).number;
    const h = view.state.field(hauntField).find((x) => x.line === n && !x.exorcised);
    return h ? new GhostMarker(h.severity) : null;
  },
  lineMarkerChange: (update) =>
    update.transactions.some((t) => t.effects.some((e) => e.is(setHaunts))) || update.docChanged,
  initialSpacer: () => new GhostMarker('LOW'),
});

const hauntLines = EditorView.decorations.compute([hauntField, 'doc'], (state): DecorationSet => {
  const b = new RangeSetBuilder<Decoration>();
  for (const h of state.field(hauntField)) {
    if (h.exorcised || h.line > state.doc.lines) continue;
    const from = state.doc.line(h.line).from;
    b.add(from, from, Decoration.line({ class: `cm-haunted-line cm-haunted-${h.severity.toLowerCase()}` }));
  }
  return b.finish();
});

const gothicTheme = EditorView.theme(
  {
    '&': { backgroundColor: colors.tomb, color: colors.bone, height: '100%' },
    '.cm-content': { caretColor: colors.emerald, fontFamily: 'ui-monospace, Menlo, Consolas, monospace' },
    '&.cm-focused': { outline: `2px solid ${colors.emerald}` },
    '.cm-cursor': { borderLeftColor: colors.emerald },
    '.cm-gutters': { backgroundColor: colors.crypt, color: colors.ash, border: 'none' },
    '.cm-haunt-gutter': { width: '1.5rem' },
    '.cm-haunted-line': { backgroundColor: 'rgba(251, 113, 133, 0.12)' },
    '.cm-haunted-medium': { backgroundColor: 'rgba(251, 191, 36, 0.12)' },
    '.cm-haunted-low': { backgroundColor: 'rgba(52, 211, 153, 0.1)' },
    '.cm-activeLine': { backgroundColor: 'transparent' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': { backgroundColor: colors.slab },
  },
  { dark: true },
);

const languageCompartment = new Compartment();

function languageExtension(lang: DetectedLanguage): Extension {
  switch (lang) {
    case 'python':
      return python();
    case 'typescript':
      return javascript({ typescript: true, jsx: true });
    case 'javascript':
      return javascript({ jsx: true });
    default:
      return [];
  }
}

export interface GrimoireEditorProps {
  className?: string;
}

/** CodeMirror 6 editor bound to the Zustand store, with ghost gutter markers on haunted lines. */
export default function GrimoireEditor({ className }: GrimoireEditorProps) {
  const code = useExorcistStore((s) => s.code);
  const language = useExorcistStore((s) => s.language);
  const spirits = useExorcistStore((s) => s.spirits);
  const setLanguage = useExorcistStore((s) => s.setLanguage);

  const host = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  // Create the editor once.
  useEffect(() => {
    if (!host.current) return;
    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: useExorcistStore.getState().code,
        extensions: [
          lineNumbers(),
          hauntField,
          hauntGutter,
          hauntLines,
          gothicTheme,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': 'Grimoire code editor' }),
          languageCompartment.of(languageExtension(useExorcistStore.getState().language)),
          EditorView.updateListener.of((u) => {
            if (!u.docChanged) return;
            const next = u.state.doc.toString();
            if (next === useExorcistStore.getState().code) return;
            const st = useExorcistStore.getState();
            st.setCode(next);
            const detected = detectLanguage(next);
            if (detected !== st.language) st.setLanguage(detected);
          }),
        ],
      }),
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  // Store -> editor (e.g. sample loaded, patch applied).
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== code) {
      view.dispatch({ changes: { from: 0, to: current.length, insert: code } });
    }
  }, [code]);

  // Language: when the store changes language (including sample presets), reconfigure highlighting.
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({ effects: languageCompartment.reconfigure(languageExtension(language)) });
  }, [language]);

  // Detect language for code set externally (store -> editor path).
  useEffect(() => {
    const detected = detectLanguage(code);
    if (code && detected !== 'unknown' && detected !== useExorcistStore.getState().language) {
      setLanguage(detected);
    }
  }, [code, setLanguage]);

  // Spirits -> gutter markers.
  const haunted = useMemo(() => getHauntedLines(spirits, countLines(code)), [spirits, code]);
  useEffect(() => {
    viewRef.current?.dispatch({ effects: setHaunts.of(haunted) });
  }, [haunted]);

  const lineCount = countLines(code);
  const validation = validateCode(code);
  const tooLong = !validation.ok && validation.reason === 'TOO_LONG';

  return (
    <div className={className}>
      <div
        ref={host}
        className="h-80 overflow-auto rounded-lg border border-slab"
        data-testid="grimoire-editor"
      />
      <div className="mt-2 flex items-center justify-between text-sm text-ash">
        <span>Language: {language === 'unknown' ? 'not yet sensed' : language}</span>
        <span className={tooLong ? 'text-blood' : ''}>
          {lineCount} / {MAX_LINES} lines
        </span>
      </div>
      {tooLong && (
        <p role="alert" className="mt-2 text-blood">
          {validation.message}
        </p>
      )}
    </div>
  );
}

// Re-exported so callers can show the themed prompt when "Summon & Scan" is pressed on empty input.
export { validateCode };
