import { useI18n } from '../../modules/localization';
import type { LoadingStepKey } from '../../game/engine';

interface LoadingScreenProps {
  progress: number;
  stepKey: LoadingStepKey;
  onEnterNow: () => void;
}

export function LoadingScreen({ progress, stepKey, onEnterNow }: LoadingScreenProps) {
  const { dict } = useI18n();
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#090612] px-6 text-center">
      {/* Crisp geometric pixel eclipse crest */}
      <div className="mb-8 flex items-center justify-center">
        <svg
          width="68"
          height="68"
          viewBox="0 0 17 17"
          className="pixelated"
          aria-hidden="true"
        >
          <rect x="6" y="1" width="5" height="1" fill="#e11d6b" />
          <rect x="4" y="2" width="2" height="1" fill="#e11d6b" />
          <rect x="11" y="2" width="2" height="1" fill="#e11d6b" />
          <rect x="3" y="3" width="1" height="2" fill="#f472b6" />
          <rect x="13" y="3" width="1" height="2" fill="#f472b6" />
          <rect x="4" y="3" width="9" height="11" fill="#2f2250" />
          <rect x="2" y="5" width="2" height="7" fill="#9b5de5" />
          <rect x="13" y="5" width="2" height="7" fill="#9b5de5" />
          <rect x="6" y="4" width="6" height="8" fill="#090612" />
          <rect x="5" y="4" width="2" height="8" fill="#f472b6" />
          <rect x="8" y="6" width="1" height="5" fill="#38bdf8" />
          <rect x="7" y="7" width="3" height="1" fill="#38bdf8" />
          <rect x="4" y="14" width="9" height="1" fill="#e11d6b" />
          <rect x="6" y="15" width="5" height="1" fill="#9b5de5" />
        </svg>
      </div>

      <h1
        className="text-2xl sm:text-3xl tracking-wider text-[#f1ecf9]"
        style={{ fontFamily: 'var(--font-pixel)' }}
      >
        {dict.app.title}
      </h1>
      <p
        className="mt-2 text-xs sm:text-sm tracking-[0.22em] text-[#f472b6]"
        style={{ fontFamily: 'var(--font-pixel)' }}
      >
        {dict.app.subtitle}
      </p>

      <div className="mt-10 w-full max-w-sm">
        <div className="flex items-center justify-between text-xs text-[#b9add0] mb-2">
          <span>{dict.app[stepKey]}</span>
          <span className="font-mono tabular-nums text-[#f1ecf9]">{clamped}%</span>
        </div>
        <div className="h-4 w-full bg-[#150e27] border-2 border-[#4e3882] p-0.5">
          <div
            className="h-full bg-gradient-to-r from-[#9b5de5] via-[#e11d6b] to-[#38bdf8] transition-[width] duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          />
        </div>
      </div>

      {clamped >= 100 && (
        <button
          type="button"
          onClick={onEnterNow}
          className="mt-8 pixel-btn-primary px-6 py-2.5 text-xs tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.app.skipToMenu}
        </button>
      )}
    </div>
  );
}
