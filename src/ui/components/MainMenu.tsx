import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

interface MainMenuProps {
  onPlay: () => void;
  onOpenHeroes: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({ onPlay, onOpenHeroes, onOpenSettings }: MainMenuProps) {
  const { dict, locale, setLocale, locales } = useI18n();

  const handleAction = (cb: () => void) => {
    soundFX.playUiClick();
    cb();
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between pointer-events-none">
      {/* Measured contrast scrim letting the live animated gothic battlefield shine behind */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#090612]/72 via-[#090612]/28 to-[#090612]/88"
      />

      {/* Top minimal bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-5 pointer-events-auto">
        <span
          className="text-sm sm:text-base tracking-wider text-[#f1ecf9] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.app.title}
        </span>

        <div
          role="group"
          aria-label={dict.menu.languageLabel}
          className="flex items-center gap-1 bg-[#150e27]/90 border-2 border-[#2f2250] p-1"
        >
          {locales.map((item) => {
            const active = locale === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleAction(() => setLocale(item.code))}
                className={`px-2.5 py-1 text-xs font-mono whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#4e3882] text-white'
                    : 'text-[#b9add0] hover:text-white'
                }`}
              >
                {item.short}
              </button>
            );
          })}
        </div>
      </div>

      {/* Center focal title + clean actions */}
      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-6 text-center pointer-events-auto">
        <h1
          className="text-3xl sm:text-5xl md:text-6xl leading-tight tracking-wide text-[#f7f2ff] drop-shadow-[0_4px_0_#090612] text-balance"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.app.title}
        </h1>
        <p
          className="mt-3 text-sm sm:text-lg tracking-[0.22em] text-[#f472b6] drop-shadow-[0_2px_0_#090612]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.app.subtitle}
        </p>

        <p className="mt-6 max-w-lg text-sm sm:text-base leading-relaxed text-[#e6def3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          {dict.menu.tagline}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handleAction(onPlay)}
            className="pixel-btn-primary px-9 py-3.5 text-sm tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.menu.play}
          </button>

          <button
            type="button"
            onClick={() => handleAction(onOpenHeroes)}
            className="pixel-btn-secondary px-6 py-3.5 text-xs tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.menu.heroes}
          </button>

          <button
            type="button"
            onClick={() => handleAction(onOpenSettings)}
            className="pixel-btn-secondary px-6 py-3.5 text-xs tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.menu.settings}
          </button>
        </div>
      </div>

      {/* Quiet footer note */}
      <div className="relative z-10 px-6 py-5 text-center text-xs text-[#b9add0]">
        {dict.menu.footerNote}
      </div>
    </div>
  );
}
