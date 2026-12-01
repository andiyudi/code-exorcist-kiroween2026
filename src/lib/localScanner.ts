import type {
  AnalysisResponse,
  DetectedLanguage,
  DetectedSpirit,
  SpiritArchetype,
} from '../types/exorcist';
import { detectLanguage } from './codeInput';

/**
 * Stage 1 of the hybrid engine: a fast, offline pre-scanner.
 * It checks bracket balance and a handful of common anti-patterns with plain text rules,
 * so it never throws and runs in a few milliseconds for the 500-line maximum.
 */

const OPENERS: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
const CLOSERS = new Set([')', ']', '}']);
const MAX_SPIRITS = 25;

/**
 * Returns the code with the contents of strings and comments replaced by spaces.
 * Newlines and string delimiters are kept, so line and column positions are unchanged.
 */
export function maskCode(code: string, language: DetectedLanguage): string {
  const py = language === 'python';
  let out = '';
  let i = 0;
  const n = code.length;
  const blank = (s: string) => s.replace(/[^\r\n]/g, ' ');
  while (i < n) {
    const c = code[i];
    const two = code.slice(i, i + 2);
    const three = code.slice(i, i + 3);
    if (py && c === '#') {
      const end = code.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      out += blank(code.slice(i, stop));
      i = stop;
    } else if (!py && two === '//') {
      const end = code.indexOf('\n', i);
      const stop = end === -1 ? n : end;
      out += blank(code.slice(i, stop));
      i = stop;
    } else if (!py && two === '/*') {
      const end = code.indexOf('*/', i + 2);
      const stop = end === -1 ? n : end + 2;
      out += blank(code.slice(i, stop));
      i = stop;
    } else if (py && (three === '"""' || three === "'''")) {
      const end = code.indexOf(three, i + 3);
      const stop = end === -1 ? n : end + 3;
      out += three + blank(code.slice(i + 3, Math.max(i + 3, stop - 3))) + (end === -1 ? '' : three);
      i = stop;
    } else if (c === '"' || c === "'" || (!py && c === '`')) {
      let j = i + 1;
      while (j < n && code[j] !== c) {
        if (code[j] === '\\') j++;
        else if (code[j] === '\n' && c !== '`') break; // unterminated single-line string
        j++;
      }
      const closed = j < n && code[j] === c;
      const stop = closed ? j + 1 : Math.min(j, n);
      out += c + blank(code.slice(i + 1, closed ? j : stop)) + (closed ? c : '');
      i = stop;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

type Draft = Omit<DetectedSpirit, 'id' | 'originalSnippet' | 'exorcisedSnippet' | 'isExorcised'> & {
  /** Replacement text for lines lineStart..lineEnd. */
  patch: string;
};

function indentOf(line: string): string {
  return /^\s*/.exec(line)![0];
}

function checkBrackets(masked: string[], lines: string[]): Draft[] {
  const stack: { ch: string; line: number }[] = [];
  const found: Draft[] = [];
  const pairName = (ch: string) => (ch === '(' ? 'parenthesis' : ch === '[' ? 'square bracket' : 'curly brace');
  for (let ln = 0; ln < masked.length; ln++) {
    for (const ch of masked[ln]) {
      if (OPENERS[ch]) stack.push({ ch, line: ln });
      else if (CLOSERS.has(ch)) {
        const top = stack.pop();
        if (!top) {
          found.push({
            archetype: 'SYNTAX_SPECTER',
            title: 'The Orphaned Closing Bracket Specter',
            severity: 'CRITICAL',
            lineStart: ln + 1,
            lineEnd: ln + 1,
            beginnerExplanation: `This line closes a ${pairName(ch === ')' ? '(' : ch === ']' ? '[' : '{')} with "${ch}", but nothing was opened before it. Brackets always come in pairs, like a door that needs to be opened before it can be shut.`,
            conceptTag: 'Matching Brackets',
            hint: `Look above this line. Is there an opening bracket missing, or is this "${ch}" an extra one?`,
            patch: lines[ln].replace(ch, ''),
          });
          return found;
        }
        if (OPENERS[top.ch] !== ch) {
          found.push({
            archetype: 'SYNTAX_SPECTER',
            title: 'The Mismatched Bracket Specter',
            severity: 'CRITICAL',
            lineStart: ln + 1,
            lineEnd: ln + 1,
            beginnerExplanation: `The ${pairName(top.ch)} opened on line ${top.line + 1} needs "${OPENERS[top.ch]}" to close it, but this line has "${ch}" instead.`,
            conceptTag: 'Matching Brackets',
            hint: `Find the "${top.ch}" on line ${top.line + 1} and check which bracket should close it.`,
            patch: lines[ln].replace(ch, OPENERS[top.ch]),
          });
          return found;
        }
      }
    }
  }
  const open = stack.pop();
  if (open) {
    const closer = OPENERS[open.ch];
    found.push({
      archetype: 'SYNTAX_SPECTER',
      title: 'The Unclosed Bracket Specter',
      severity: 'CRITICAL',
      lineStart: open.line + 1,
      lineEnd: open.line + 1,
      beginnerExplanation: `The ${pairName(open.ch)} "${open.ch}" opened here is never closed. The computer keeps waiting for "${closer}" and then gets confused.`,
      conceptTag: 'Matching Brackets',
      hint: `Walk down from this line and find where "${closer}" should go.`,
      patch: lines[open.line] + closer,
    });
  }
  return found;
}

/** End line index (inclusive) of the block that starts on `start`. */
function blockEnd(masked: string[], start: number, py: boolean): number {
  if (py) {
    const base = indentOf(masked[start]).length;
    let end = start;
    for (let i = start + 1; i < masked.length; i++) {
      if (masked[i].trim() === '') continue;
      if (indentOf(masked[i]).length <= base) break;
      end = i;
    }
    return end;
  }
  let depth = 0;
  let seen = false;
  for (let i = start; i < masked.length; i++) {
    for (const ch of masked[i]) {
      if (ch === '{') {
        depth++;
        seen = true;
      } else if (ch === '}') depth--;
    }
    if (seen && depth <= 0) return i;
  }
  return seen ? masked.length - 1 : start;
}

function checkInfiniteLoops(masked: string[], lines: string[], py: boolean): Draft[] {
  const found: Draft[] = [];
  const header = py
    ? /^\s*while\s+(True|1)\s*:/
    : /\bwhile\s*\(\s*(true|1)\s*\)|\bfor\s*\(\s*;\s*;\s*\)/;
  const exit = py ? /\b(break|return|raise|exit|quit)\b/ : /\b(break|return|throw)\b/;
  for (let i = 0; i < masked.length; i++) {
    if (!header.test(masked[i])) continue;
    const end = blockEnd(masked, i, py);
    const body = masked.slice(i + 1, end + 1).join('\n');
    if (exit.test(body)) continue;
    const indent = indentOf(lines[i]);
    const rest = lines.slice(i + 1, end + 1);
    let patch: string;
    if (py) {
      const bodyIndent = rest.find((l) => l.trim() !== '') ? indentOf(rest.find((l) => l.trim() !== '')!) : indent + '    ';
      patch = [
        `${indent}guard = 0`,
        `${indent}while guard < 1000:`,
        `${bodyIndent}guard += 1`,
        ...rest,
      ].join('\n');
    } else {
      patch = [
        `${indent}let guard = 0;`,
        lines[i].replace(/while\s*\(\s*(true|1)\s*\)|for\s*\(\s*;\s*;\s*\)/, 'while (guard++ < 1000)'),
        ...rest,
      ].join('\n');
    }
    found.push({
      archetype: 'INFINITE_LOOP_POLTERGEIST',
      title: 'The Unbounded Loop Poltergeist',
      severity: 'CRITICAL',
      lineStart: i + 1,
      lineEnd: end + 1,
      beginnerExplanation:
        'This loop is told to run forever and nothing inside it ever stops it. Your program would spin in circles until the browser or computer gives up.',
      conceptTag: 'Loop Termination Condition',
      hint: 'Ask yourself: what should become true when the loop has done its job? Use that as the loop condition, or add a break.',
      patch,
    });
  }
  return found;
}

const SQL_JS = /\b(SELECT|INSERT|UPDATE|DELETE)\b.*(["'`]\s*\+|\+\s*["'`]|\$\{)/i;
const SQL_PY = /\b(SELECT|INSERT|UPDATE|DELETE)\b.*(["']\s*\+|\+\s*["']|%s?\s*%|\.format\(|\{[^}]*\})/i;

function withNote(line: string, note: string, py: boolean): string {
  return `${indentOf(line)}${py ? '#' : '//'} ${note}\n${line}`;
}

function checkSecurity(masked: string[], lines: string[], py: boolean): Draft[] {
  const found: Draft[] = [];
  const sql = py ? SQL_PY : SQL_JS;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(#|\/\/)/.test(line)) continue;
    if (sql.test(line)) {
      found.push({
        archetype: 'SECURITY_DEMON',
        title: 'The Trusting Query Demon',
        severity: 'CRITICAL',
        lineStart: i + 1,
        lineEnd: i + 1,
        beginnerExplanation:
          'This builds a database command by gluing text from the user into it. A sneaky user can type their own commands there and read or delete your data. This is called SQL injection.',
        conceptTag: 'SQL Injection',
        hint: 'Use a placeholder (like ? or %s) in the query and pass the user value separately, so it is always treated as plain data.',
        patch: withNote(line, 'TODO: use a parameterized query with placeholders instead of joining strings.', py),
      });
    } else if (/\beval\s*\(|\bnew\s+Function\s*\(/.test(masked[i]) || (py && /\bexec\s*\(/.test(masked[i]))) {
      found.push({
        archetype: 'SECURITY_DEMON',
        title: 'The Eval Demon',
        severity: 'CRITICAL',
        lineStart: i + 1,
        lineEnd: i + 1,
        beginnerExplanation:
          'eval runs any text as if it were code you wrote. If that text comes from a user, they can make your program do anything.',
        conceptTag: 'Running Untrusted Code',
        hint: py
          ? 'If you only need to read a value, try ast.literal_eval or json.loads instead.'
          : 'If you only need to read data, try JSON.parse instead of eval.',
        patch: withNote(line, 'TODO: replace this with a safe parser; never run user text as code.', py),
      });
    } else if (!py && /\.(innerHTML|outerHTML)\s*=[^=]/.test(masked[i]) && /\+|\$\{/.test(line)) {
      found.push({
        archetype: 'SECURITY_DEMON',
        title: 'The HTML Injection Demon',
        severity: 'MEDIUM',
        lineStart: i + 1,
        lineEnd: i + 1,
        beginnerExplanation:
          'Putting text straight into innerHTML lets a user sneak in their own page elements and scripts.',
        conceptTag: 'Cross-Site Scripting',
        hint: 'Use textContent when you only want to show text.',
        patch: line.replace(/\.(innerHTML|outerHTML)/, '.textContent'),
      });
    }
  }
  return found;
}

function checkUnusedVariables(masked: string[], py: boolean): Draft[] {
  const found: Draft[] = [];
  const whole = masked.join('\n');
  const decl = py ? /^\s*([A-Za-z_]\w*)\s*=(?!=)/ : /^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=(?!=|>)/;
  const balanced = (s: string) => {
    let d = 0;
    for (const ch of s) {
      if (OPENERS[ch]) d++;
      else if (CLOSERS.has(ch)) d--;
    }
    return d === 0;
  };
  for (let i = 0; i < masked.length; i++) {
    const m = decl.exec(masked[i]);
    if (!m || m[1].startsWith('_')) continue;
    if (!balanced(masked[i]) || (!py && !/[;]\s*$/.test(masked[i]) && /[,+\-*/&|(]\s*$/.test(masked[i]))) continue;
    const name = m[1].replace(/\$/g, '\\$');
    const uses = whole.match(new RegExp(`(?<![\\w$])${name}(?![\\w$])`, 'g'));
    if (uses && uses.length === 1) {
      found.push({
        archetype: 'DEAD_CODE_ZOMBIE',
        title: 'The Unused Variable Zombie',
        severity: 'LOW',
        lineStart: i + 1,
        lineEnd: i + 1,
        beginnerExplanation: `The variable "${m[1]}" is created here but never used again. It just takes up space and can confuse people reading your code.`,
        conceptTag: 'Unused Variables',
        hint: 'Either use this variable somewhere, or remove the line.',
        patch: '',
      });
    }
  }
  return found;
}

function checkUnawaitedPromises(masked: string[], lines: string[], py: boolean): Draft[] {
  if (py) return [];
  const found: Draft[] = [];
  const re = /^(\s*(?:const|let|var)\s+[\w$]+\s*=\s*)((?:fetch\s*\(|[\w$]+\.(?:json|text)\s*\(\s*\)))/;
  for (let i = 0; i < masked.length; i++) {
    if (/\bawait\b|\.then\s*\(/.test(masked[i])) continue;
    const m = re.exec(masked[i]);
    if (!m) continue;
    found.push({
      archetype: 'NULL_POINTER_WRAITH',
      title: 'The Missing-Await Wraith',
      severity: 'MEDIUM',
      lineStart: i + 1,
      lineEnd: i + 1,
      beginnerExplanation:
        'This starts a task that takes time, but the code does not wait for the answer. The variable holds a "promise" instead of the real value, so reading from it later gives undefined or empty results.',
      conceptTag: 'Async / Await',
      hint: 'Put the word await in front of the call, inside an async function.',
      patch: lines[i].replace(m[1], `${m[1]}await `),
    });
  }
  return found;
}

/** Runs every local check and returns spirits sorted by line. Never throws. */
export function scanCode(code: string, language?: DetectedLanguage): AnalysisResponse {
  const lang = language && language !== 'unknown' ? language : detectLanguage(code);
  if (code.trim() === '') return { language: lang, purityScore: 100, spirits: [] };
  try {
    const py = lang === 'python';
    const lines = code.split(/\r\n|\r|\n/);
    const masked = maskCode(code, lang).split(/\r\n|\r|\n/);
    const drafts: Draft[] = [
      ...checkBrackets(masked, lines),
      ...checkInfiniteLoops(masked, lines, py),
      ...checkSecurity(masked, lines, py),
      ...checkUnawaitedPromises(masked, lines, py),
      ...checkUnusedVariables(masked, py),
    ];
    drafts.sort((a, b) => a.lineStart - b.lineStart);
    const counters = new Map<SpiritArchetype, number>();
    const spirits: DetectedSpirit[] = drafts.slice(0, MAX_SPIRITS).map(({ patch, ...d }) => {
      const k = (counters.get(d.archetype) ?? 0) + 1;
      counters.set(d.archetype, k);
      return {
        ...d,
        id: `local-${d.archetype.toLowerCase()}-${d.lineStart}-${k}`,
        originalSnippet: lines.slice(d.lineStart - 1, d.lineEnd).join('\n'),
        exorcisedSnippet: patch,
        isExorcised: false,
      };
    });
    return { language: lang, purityScore: spirits.length === 0 ? 100 : 0, spirits };
  } catch {
    return { language: lang, purityScore: 100, spirits: [] };
  }
}
