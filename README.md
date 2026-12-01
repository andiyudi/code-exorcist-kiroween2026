# CodeExorcist

A Halloween-themed bug explainer for beginners. Paste code (up to 500 lines), and CodeExorcist turns each bug into a "spirit": a plain-language explanation, a hint, and a one-click patch you can preview before applying.

Built for **Kiroween 2026** with [Kiro](https://kiro.dev).

![CodeExorcist screenshot](picture.jpg)

## Features

- **Grimoire editor:** CodeMirror 6 with language detection (JavaScript, TypeScript, Python) and a 500-line limit. Haunted lines get gutter markers.
- **Hybrid analysis:** an LLM endpoint (`api/analyze.ts`) with a local rule-based scanner as fallback when the network or model is unavailable.
- **Bestiary and exorcism ritual:** each spirit has a step-by-step explanation, a hint, and a side-by-side diff. The patcher checks the code has not changed before applying a fix.
- **Sanctuary Purity:** a severity-weighted purity meter and a summary of the concepts you learned.
- **Accessible by design:** WCAG AA contrast palette and a Calm Mode that disables animations (follows `prefers-reduced-motion`).
- **4 sample curses** for one-click demos.

## Quick start

    npm install
    npm run dev

Open the local address printed in the terminal (usually port 5173). Other commands: `npm test`, `npm run build`.

The dev server does not serve the AI endpoint, so scans use the local scanner and show a fallback banner. The local scanner finds spirits in the JS async and SQL injection samples only.

## AI analysis (optional)

Copy `.env.example` to `.env.local` and fill in the model settings (key, URL and model name). Deploy to a host that serves the `api/` folder, for example Vercel.

## How Kiro was used

All of this lives in the [.kiro](.kiro) directory:

- **Specs:** `.kiro/specs/code-exorcist/` holds the requirements, design and task list that drove the build.
- **Steering:** `.kiro/steering/halloween-ux-guidelines.md` enforces the accessibility and beginner-friendly tone rules.
- **Hooks:** `.kiro/hooks/test-on-lib-save.json` runs the tests when files in `src/lib/` change.

## Tech stack

Vite, React, TypeScript, Tailwind CSS, Zustand, CodeMirror 6, Vitest.

## License

[MIT](LICENSE)

