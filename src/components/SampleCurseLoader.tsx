import { cursedSamples } from '../data/cursedSamples';
import { useExorcistStore } from '../store/useExorcistStore';

/** One-click buttons that load a buggy sample into the editor. */
export default function SampleCurseLoader() {
  const setCode = useExorcistStore((s) => s.setCode);
  const setLanguage = useExorcistStore((s) => s.setLanguage);

  return (
    <div role="group" aria-label="Cursed samples" className="flex flex-wrap gap-2">
      {cursedSamples.map((sample) => (
        <button
          key={sample.id}
          type="button"
          className="btn-primary"
          title={sample.description}
          onClick={() => {
            setCode(sample.code);
            setLanguage(sample.language);
          }}
        >
          {sample.label}
        </button>
      ))}
    </div>
  );
}
