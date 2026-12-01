---
inclusion: always
---

# Halloween UX Guidelines for CodeExorcist

Apply these rules to every UI component you generate or edit.

## Accessibility (WCAG AA, Requirement 4.1)
- Use only color tokens from `src/theme/tokens.ts` (exposed in Tailwind as `crypt`, `tomb`, `slab`, `bone`, `ash`, `emerald`, `amber`, `blood`, `ink`). Do not add raw hex values in components.
- Text needs at least 4.5:1 contrast against its background. Large text (18pt, or 14pt bold) and UI boundaries such as focus rings need at least 3:1.
- Approved text pairings: `bone`/`ash` on `crypt`, `tomb` or `slab`; `emerald`, `amber`, `blood` on `tomb`; `ink` on `emerald`, `amber` or `blood` fills; `bone` on `emerald-deep`.
- Never use color alone to convey severity or status. Pair it with a text label or icon (for example "Critical", "Medium", "Low").
- Code blocks and error explanations use `bg-tomb` with `text-bone`. Do not put `ash` text on `emerald-deep` or accent fills.
- Every interactive element must be keyboard reachable and show the global `:focus-visible` outline. Icon-only buttons need an `aria-label`. Decorative emoji and ghosts get `aria-hidden="true"`.
- When adding a new color pairing, add it to `requiredPairs` in `src/theme/tokens.ts` so `tokens.test.ts` verifies it.

## Reduced Motion / Calm Mode (Requirement 4.2)
- Shake, float, particle and banishment effects must be skippable. Read the state with `useReducedMotion()` from `src/theme/ReducedMotion.tsx`.
- Mark purely decorative particle elements with the `particle` class. Calm Mode hides them and disables all CSS animations and transitions.
- Diagnostic content (spirit names, line highlights, explanations, hints, diffs, purity score) must never depend on animation. Under Calm Mode, show the same information statically.

## Tone and copy for beginners
- Be friendly, playful and encouraging. Spooky flavor is welcome, but clarity comes first.
- Explain the problem in plain language before using a technical term, and define the term in one short sentence. Avoid jargon such as "AST", "lexical scope" or "undefined behavior" unless explained.
- Describe errors as something to learn from, never as the user's fault. Prefer "This loop never ends because..." over "You wrote an infinite loop."
- Validation and error messages stay themed but say exactly what to do next (for example, "The grimoire is empty. Paste some code to begin.").
- Keep sentences short. Use "you" and active voice. One idea per sentence.
- Name spirits consistently with the spec (Syntax Specter, Infinite Loop Poltergeist, and so on) and always show the severity label next to the name.
