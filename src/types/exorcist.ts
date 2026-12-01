export type SpiritArchetype =
  | 'SYNTAX_SPECTER'
  | 'INFINITE_LOOP_POLTERGEIST'
  | 'NULL_POINTER_WRAITH'
  | 'SECURITY_DEMON'
  | 'DEAD_CODE_ZOMBIE';

export type SpiritSeverity = 'LOW' | 'MEDIUM' | 'CRITICAL';

export type DetectedLanguage = 'javascript' | 'typescript' | 'python' | 'unknown';

export interface DetectedSpirit {
  id: string;
  archetype: SpiritArchetype;
  title: string; // e.g., "The Unbounded While-Loop Poltergeist"
  severity: SpiritSeverity;
  lineStart: number;
  lineEnd: number;
  beginnerExplanation: string; // Jargon-free explanation
  conceptTag: string; // e.g., "Loop Termination Condition"
  hint: string; // Guiding clue before showing the fix
  originalSnippet: string;
  exorcisedSnippet: string; // Replacement code for this specific issue
  isExorcised: boolean;
}

export interface AnalysisResponse {
  language: DetectedLanguage;
  purityScore: number; // 0 to 100
  spirits: DetectedSpirit[];
}
