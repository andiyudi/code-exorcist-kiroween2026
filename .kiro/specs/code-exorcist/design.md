# Technical Design Document: CodeExorcist

## Overview
CodeExorcist is a client-first, single-page web application built with React, TypeScript, and Tailwind CSS, backed by a lightweight serverless API route for AI-assisted semantic bug diagnosis. Static syntax checks run locally in the browser for instant feedback, while logical and beginner-explanation generation uses structured JSON output from an LLM endpoint.

## Architecture

```text
+-------------------------------------------------------------------+
|                        Browser Client (SPA)                       |
|                                                                   |
|  +-----------------------+      +------------------------------+  |
|  |   Monaco / CodeMirror |      |     Haunting List & Ritual   |  |
|  |   Code Editor + Line  |<---->|     Drawer (Exorcism Steps)  |  |
|  |   Spirit Markers      |      +------------------------------+  |
|  +-----------------------+                     ^                  |
|              |                                 |                  |
|              v                                 |                  |
|  +-----------------------+      +------------------------------+  |
|  | Local AST / Regex     |----->|     State Store (Zustand)    |  |
|  | Pre-Scanner (Fast)    |      |  - code, spirits[], purity%  |  |
|  +-----------------------+      +------------------------------+  |
+------------------------------------------------|------------------+
                                                 | HTTPS POST /api/analyze
                                                 v
                                  +------------------------------+
                                  |  Serverless Analysis Handler |
                                  |  - Prompt Guardrails         |
                                  |  - Structured JSON Schema    |
                                  +------------------------------+
```

## Components and Interfaces

### 1. Core Data Models (`src/types/exorcist.ts`)

```typescript
export type SpiritArchetype =
  | 'SYNTAX_SPECTER'
  | 'INFINITE_LOOP_POLTERGEIST'
  | 'NULL_POINTER_WRAITH'
  | 'SECURITY_DEMON'
  | 'DEAD_CODE_ZOMBIE';

export interface DetectedSpirit {
  id: string;
  archetype: SpiritArchetype;
  title: string;               // e.g., "The Unbounded While-Loop Poltergeist"
  severity: 'LOW' | 'MEDIUM' | 'CRITICAL';
  lineStart: number;
  lineEnd: number;
  beginnerExplanation: string; // Jargon-free explanation
  conceptTag: string;          // e.g., "Loop Termination Condition"
  hint: string;                // Guiding clue before showing the fix
  originalSnippet: string;
  exorcisedSnippet: string;    // Replacement code for this specific issue
  isExorcised: boolean;
}

export interface AnalysisResponse {
  language: 'javascript' | 'typescript' | 'python' | 'unknown';
  purityScore: number;         // 0 to 100
  spirits: DetectedSpirit[];
}
```

### 2. Frontend Modules
- `GrimoireEditor.tsx`: Wraps CodeMirror 6 with custom gutter decorations (ghost icons on haunted lines) and inline diff preview when inspecting a fix.
- `SpiritBestiaryPanel.tsx`: Displays active spirits sorted by severity, filterable by status (Haunting vs. Banished).
- `ExorcismModal.tsx`: Interactive step-by-step card showing the concept explanation, a "Try Fixing Yourself" check, and a one-click "Cast Exorcism Patch" button.
- `SampleCurseLoader.tsx`: Provides 4 curated buggy code presets (JavaScript async bug, Python off-by-one loop, SQL injection demo, React stale state) so judges and new users can test the app in one click.

### 3. Hybrid Analysis Engine
- **Stage 1 (Client-Side Fast Pass):** Runs lightweight syntax/bracket balance and common anti-pattern checks immediately in the browser (<50ms).
- **Stage 2 (AI Semantic Pass):** Sends code to `/api/analyze` enforcing a strict JSON schema so every returned issue includes `lineStart`, `lineEnd`, `beginnerExplanation`, `hint`, and `exorcisedSnippet`.

## Error Handling
- **API Timeout / Rate Limit:** Automatically falls back to the Client-Side Fast Pass results with a themed banner ("The Astral Plane is congested—showing local spirit detections"), ensuring the app never breaks during live demos.
- **Invalid Patch Application:** Before applying `exorcisedSnippet`, the client verifies that `originalSnippet` still matches the target line range. If the user edited the code manually, it re-runs a quick verification check instead of corrupting the file.

## Testing Strategy
- **Unit Tests (Vitest):** Test spirit mapping, purity score calculation, line-range patching logic, and input size validation.
- **Component Tests (React Testing Library):** Verify end-to-end flow from loading a sample snippet -> detecting spirits -> applying an exorcism patch -> reaching 100% purity.
