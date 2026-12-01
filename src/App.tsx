import { useState } from 'react';
import { CalmModeToggle, useReducedMotion } from './theme/ReducedMotion';
import GrimoireEditor from './components/GrimoireEditor';
import SampleCurseLoader from './components/SampleCurseLoader';
import SpiritBestiaryPanel from './components/SpiritBestiaryPanel';
import ExorcismModal from './components/ExorcismModal';
import { useExorcistStore } from './store/useExorcistStore';
import { validateCode } from './lib/codeInput';
import { analyzeCode } from './lib/analyzeClient';

export default function App() {
  const { calm } = useReducedMotion();
  const code = useExorcistStore((s) => s.code);
  const spirits = useExorcistStore((s) => s.spirits);
  const setAnalysis = useExorcistStore((s) => s.setAnalysis);
  const [scanning, setScanning] = useState(false);
  const [prompt, setPrompt] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);

  async function summonAndScan() {
    const check = validateCode(code);
    if (!check.ok) {
      setPrompt(check.message);
      return;
    }
    setPrompt(null);
    setBanner(null);
    setScanning(true);
    try {
      const outcome = await analyzeCode(code);
      setAnalysis(outcome.analysis);
      setBanner(outcome.banner);
      setScanned(true);
    } finally {
      setScanning(false);
    }
  }

  const active = spirits.filter((s) => !s.isExorcised).length;

  return (
    <main className="mx-auto max-w-4xl p-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-gothic text-3xl text-emerald">CodeExorcist</h1>
        <CalmModeToggle />
      </header>
      <section className="panel">
        <p className="text-bone">
          Paste some haunted code and we will help you find out what is wrong, one friendly spirit
          at a time.
        </p>
        <p className="mt-2 text-ash">
          <span className={calm ? '' : 'inline-block animate-float'} aria-hidden="true">
            {'\u{1F47B}'}
          </span>{' '}
          Nothing to fear. Let&apos;s begin.
        </p>
        <div className="mt-4">
          <SampleCurseLoader />
        </div>
        <GrimoireEditor className="mt-4" />
        <button
          type="button"
          className="btn-primary mt-4"
          onClick={summonAndScan}
          disabled={scanning}
          aria-busy={scanning}
        >
          {scanning ? 'Summoning…' : 'Summon & Scan'}
        </button>
        {prompt && (
          <p role="alert" className="mt-3 text-amber">
            {prompt}
          </p>
        )}
        {banner && (
          <p role="status" className="mt-3 text-amber">
            {banner}
          </p>
        )}
        {scanned && !scanning && (
          <p role="status" className="mt-3 text-bone">
            {active === 0
              ? 'No spirits found. This sanctuary is pure.'
              : `${active} ${active === 1 ? 'spirit haunts' : 'spirits haunt'} this code. Look for the ghosts beside the line numbers.`}
          </p>
        )}
      </section>
      <SpiritBestiaryPanel />
      <ExorcismModal />
    </main>
  );
}
