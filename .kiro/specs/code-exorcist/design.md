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

### 1. Frontend Modules
- `GrimoireEditor.tsx`: Wraps CodeMirror 6 with custom gutter decorations (ghost icons on haunted lines) and inline diff preview when inspecting a fix.
- `SpiritBestiaryPanel.tsx`: Displays active spirits sorted by severity, filterable by status (Haunting vs. Banished).
- `ExorcismModal.tsx`: Interactive step-by-step card showing the concept explanation, a "Try Fixing Yourself" check, and a one-click "Cast Exorcism Patch" button.
- `SampleCurseLoader.tsx`: Provides 4 curated buggy code presets (JavaScript async bug, Python off-by-one loop, SQL injection demo, React stale state) so judges and new users can test the app in one click.

### 2. Hybrid Analysis Engine
- **Stage 1 (Client-Side Fast Pass):** Runs lightweight syntax/bracket balance and common anti-pattern checks immediately in the browser (<50ms).
- **Stage 2 (AI Semantic Pass):** Sends code to `/api/analyze` enforcing a strict JSON schema so every returned issue includes `lineStart`, `lineEnd`, `beginnerExplanation`, `hint`, and `exorcisedSnippet`.

## Data Models

Shared types live in `src/types/exorcist.ts`. The purity score is the severity-weighted share of exorcised spirits (LOW=1, MEDIUM=2, CRITICAL=4), rounded to a whole number, and 100 when no spirits exist.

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

## Error Handling
- **API Timeout / Rate Limit:** Automatically falls back to the Client-Side Fast Pass results with a themed banner ("The Astral Plane is congested—showing local spirit detections"), ensuring the app never breaks during live demos.
- **Invalid Patch Application:** Before applying `exorcisedSnippet`, the client verifies that `originalSnippet` still matches the target line range. If the user edited the code manually, it re-runs a quick verification check instead of corrupting the file.

## Testing Strategy
- **Unit Tests (Vitest):** Test spirit mapping, purity score calculation, line-range patching logic, and input size validation.
- **Component Tests (React Testing Library):** Verify end-to-end flow from loading a sample snippet -> detecting spirits -> applying an exorcism patch -> reaching 100% purity.

## Correctness Properties

A property is a statement that should hold for every valid input. Each one maps to a unit or property-based test.

### Property 1: Purity bounds
*For any* set of spirits, the purity score is an integer from 0 to 100. It is 100 when there are no spirits or all are exorcised.

**Validates: Requirements 3.3**

### Property 2: Purity monotonicity
*For any* valid input: Marking an additional spirit as exorcised never lowers the purity score.

**Validates: Requirements 3.3**

### Property 3: Patch safety
*For any* valid input: If `originalSnippet` does not match the target line range, the patcher returns a failure and leaves the code unchanged.

**Validates: Requirements 3.2**

### Property 4: Line-shift consistency
*For any* valid input: After a successful patch that changes the line count, every later spirit's line range shifts by the same difference.

**Validates: Requirements 3.2**

### Property 5: Idempotence
*For any* valid input: Applying the same exorcism twice never changes the code a second time.

**Validates: Requirements 3.2**

### Property 6: Input limit
*For any* valid input: Code with more than 500 lines or no content is rejected before any analysis runs.

**Validates: Requirements 1.2, 1.3**

### Property 7: Fallback availability
*For any* valid input: If the AI request fails, times out, or returns a malformed payload, the client shows the local scanner result with the fallback banner.

**Validates: Requirements 2.1**

### Property 8: Concepts learned
*For any* valid input: The learned concepts list equals the unique `conceptTag` values of exorcised spirits.

**Validates: Requirements 3.3**

