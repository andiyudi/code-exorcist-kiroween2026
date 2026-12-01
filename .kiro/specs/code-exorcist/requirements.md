# Requirements Document

## Introduction
CodeExorcist is a beginner-friendly, Halloween-themed web application designed to help novice developers understand, debug, and refactor problematic code. Instead of intimidating compiler errors or dry static analysis logs, CodeExorcist translates bugs, anti-patterns, and security flaws into themed "spirits" (e.g., *Infinite Loop Poltergeist*, *Memory Leak Ghoul*, *Syntax Specter*) and guides users step-by-step through "exorcising" (fixing) them with clear, educational explanations.

## Glossary

- **System:** The CodeExorcist web application, including the browser client and the `/api/analyze` endpoint.
- **Spirit:** One detected code issue, shown with a themed name, severity, line range, explanation, hint and patch.
- **Spirit Archetype:** The category of a spirit, such as Syntax Specter (syntax error) or Infinite Loop Poltergeist (unbounded loop).
- **Severity:** How serious a spirit is: Low, Medium or Critical.
- **Haunting List:** The panel that lists detected spirits (the Spirit Bestiary panel in the design).
- **Exorcism Ritual:** The step-by-step guide for one spirit: why the bug happens, a hint, and a patched code preview.
- **Exorcism:** Applying the patch of one spirit to the code in the editor.
- **Sanctuary Purity Meter:** A score from 0% to 100% showing how much of the detected problem weight has been fixed.
- **Sample Haunted Snippet:** One of the built-in buggy code presets that can be loaded with one click.
- **Calm Mode:** The Reduced Motion setting that turns off shake and particle animations.

## Requirements

### Requirement 1: Code Input & Language Detection
**User Story:** As a beginner developer, I want to paste or upload a snippet of broken code easily, so that I can immediately start diagnosing what is wrong without complex setup.

#### Acceptance Criteria
1. WHEN a user pastes code into the editor or selects a sample haunted snippet, THE System SHALL automatically detect the programming language (supporting JavaScript, TypeScript, and Python at minimum).
2. WHEN the user clicks the "Summon & Scan" button with non-empty code, THE System SHALL validate the input size (maximum 500 lines) and initiate the analysis pipeline.
3. IF the code input is empty or exceeds 500 lines, THEN THE System SHALL display a friendly, themed validation prompt without crashing or hanging.

### Requirement 2: Bug-to-Spirit Classification & Diagnosis
**User Story:** As a beginner developer, I want my code issues categorized into intuitive, memorable concepts with severity levels, so that I understand what kind of problem I am dealing with and which one to fix first.

#### Acceptance Criteria
1. WHEN the analysis pipeline completes, THE System SHALL identify syntax errors, logical bugs, infinite loops, unused variables, and basic security vulnerabilities.
2. THE System SHALL map each detected issue to a distinct Spirit Archetype (e.g., *Syntax Specter* for syntax errors, *Infinite Loop Poltergeist* for unbounded loops, *Shadow Variable Phantom* for scope bugs) along with a severity rating (`Low`, `Medium`, `Critical`).
3. WHEN a spirit is detected, THE System SHALL highlight the exact line numbers in the code editor and display a plain-language explanation tailored for beginners.

### Requirement 3: Step-by-Step Guided Exorcism (Interactive Fixing)
**User Story:** As a beginner developer, I want to fix each bug one by one and understand why the fix works, so that I actually learn from my mistakes rather than blindly copying AI-generated code.

#### Acceptance Criteria
1. WHEN a user selects a detected spirit from the "Haunting List", THE System SHALL display a step-by-step "Exorcism Ritual" containing: (a) why the bug happens, (b) a hint to fix it manually, and (c) an option to preview the patched code diff.
2. WHEN the user clicks "Perform Exorcism" on a specific issue, THE System SHALL apply the targeted fix to the editor and trigger a visual banishment animation.
3. WHEN all spirits in the snippet are resolved, THE System SHALL update the "Sanctuary Purity Meter" to 100% and generate a concise summary of concepts learned.

### Requirement 4: Beginner-Friendly UI & Halloween Theme Polish
**User Story:** As a user, I want a responsive, accessible, and atmospheric Halloween interface that remains readable and distraction-free while coding.

#### Acceptance Criteria
1. THE System SHALL maintain WCAG AA contrast ratios for all code blocks, error explanations, and interactive buttons despite the dark gothic color palette.
2. WHEN the user toggles "Reduced Motion / Calm Mode", THE System SHALL disable shake/particle animations while preserving core diagnostic functionality.
