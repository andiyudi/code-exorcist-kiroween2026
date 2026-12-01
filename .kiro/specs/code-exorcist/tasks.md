# Implementation Plan: CodeExorcist

## Overview

This plan builds CodeExorcist in six sequential steps: the project scaffold and theme, the shared types and store, the code editor and sample presets, the hybrid analysis engine, the exorcism ritual and patcher, and a final verification pass. Each task lists the requirements it covers.

## Tasks

- [x] 1. Initialize project scaffold and Halloween design system
  - Set up Vite + React + TypeScript + Tailwind CSS with custom gothic theme tokens (accessible dark surfaces, eerie emerald/amber accents, and Reduced Motion toggle).
  - Create `.kiro/steering/halloween-ux-guidelines.md` to enforce WCAG AA contrast and beginner-friendly tone across all generated UI components.
  - _Requirements: 4.1, 4.2_

- [x] 2. Implement core data types and state management
  - Create `src/types/exorcist.ts` defining `SpiritArchetype`, `DetectedSpirit`, and `AnalysisResponse`.
  - Implement Zustand store (`src/store/useExorcistStore.ts`) to manage editor content, active spirits, purity score calculation, and learned concepts summary.
  - Write unit tests for purity score calculation and state transitions.
  - _Requirements: 2.2, 3.3_

- [x] 3. Build the Grimoire Code Editor and sample presets
  - Integrate CodeMirror 6 in `src/components/GrimoireEditor.tsx` with automatic language detection (JS, TS, Python) and line validation (max 500 lines).
  - Add custom line gutter markers to visually highlight lines haunted by detected spirits.
  - Create `src/data/cursedSamples.ts` with 4 beginner-friendly buggy code presets for instant one-click testing.
  - _Requirements: 1.1, 1.2, 1.3, 2.3_

- [x] 4. Build the hybrid bug-to-spirit analysis engine
  - Implement client-side pre-scanner (`src/lib/localScanner.ts`) for immediate bracket/syntax and common anti-pattern detection.
  - Create serverless endpoint `api/analyze.ts` with structured JSON schema output mapping bugs to `SpiritArchetype`, beginner explanations, hints, and targeted code patches.
  - Implement graceful fallback to `localScanner` if the network request fails or times out.
  - _Requirements: 2.1, 2.2_

- [x] 5. Implement the interactive Exorcism Ritual and diff patching
  - Build `SpiritBestiaryPanel.tsx` and `ExorcismModal.tsx` to display step-by-step explanations, hints, and side-by-side code diff previews.
  - Implement safe line-range patch replacement (`src/lib/patcher.ts`) when the user clicks "Perform Exorcism".
  - Add banishment animation (respecting Reduced Motion settings) and the 100% Sanctuary Purity completion summary card.
  - _Requirements: 3.1, 3.2, 3.3, 4.2_

- [x] 6. Final verification, Kiro hooks check, and demo preparation
  - Configure a Kiro Agent Hook (`.kiro/hooks/`) to automatically run Vitest unit tests whenever files in `src/lib/` are modified.
  - Verify all 4 sample presets work end-to-end without console errors and confirm the `.kiro` directory is committed at the repository root.
  - _Requirements: 1.1, 2.1, 3.1, 4.1_

## Notes

- All tasks are complete. 68 Vitest tests pass and the production build succeeds.
- The local scanner finds no spirits in the Python off-by-one and React stale-state presets. Those bugs rely on the AI endpoint.
- The `api/analyze.ts` endpoint has not been tested against a real LLM. It needs the LLM environment variables set.

## Task Dependency Graph

Each task depends on the one before it, so the tasks run one at a time.

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] }
  ]
}
```
