import type { FxIntensity, GameSettings } from '../../shared/types';
import { CURRENT_SCHEMA_VERSION } from '../../modules/database';
import { useI18n } from '../../modules/localization';
import { useAuth } from '../../modules/auth';
import { soundFX } from '../../game/audio';

interface SettingsViewProps {
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onResetDefaults: () => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onResetDefaults,
}: SettingsViewProps) {
  const { dict, locales, setLocale } = useI18n();
  const { user } = useAuth();

  const toggle = (key: 'audioEnabled' | 'scanlinesEnabled' | 'reducedMotion') => {
    const next = !settings[key];
    if (key === 'audioEnabled' && next) {
      soundFX.setEnabled(true);
      soundFX.playUiClick();
    } else {
      soundFX.playUiClick();
    }
    onUpdateSettings({ [key]: next });
  };

  const fxOptions: { value: FxIntensity; label: string }[] = [
    { value: 'low', label: dict.settings.fxLow },
    { value: 'normal', label: dict.settings.fxNormal },
    { value: 'high', label: dict.settings.fxHigh },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-[#2f2250] pb-4">
        <h2
          className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.settings.heading}
        </h2>
        <p className="mt-2 text-sm text-[#b9add0]">
          {dict.settings.subtitle}
        </p>
      </header>

      <div className="pixel-panel divide-y divide-[#2f2250]">
        {/* Language */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {dict.settings.languageTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#82739d]">
              {dict.settings.languageHint}{' '}
              <span className={user ? 'text-[#86efac]' : 'text-[#fde68a]'}>
                {user ? dict.account.languageSavedAccount : dict.account.languageSavedLocal}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {locales.map((item) => {
              const active = settings.locale === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setLocale(item.code);
                    onUpdateSettings({ locale: item.code });
                  }}
                  className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                    active
                      ? 'bg-[#4e3882] border-[#f472b6] text-white'
                      : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0] hover:border-[#9b5de5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Audio */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {dict.settings.audioTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#82739d]">
              {dict.settings.audioHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggle('audioEnabled')}
            className={`px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              settings.audioEnabled
                ? 'bg-[#4e3882] border-[#38bdf8] text-white'
                : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {settings.audioEnabled ? dict.settings.enabled : dict.settings.disabled}
          </button>
        </div>

        {/* Scanlines */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {dict.settings.scanlinesTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#82739d]">
              {dict.settings.scanlinesHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggle('scanlinesEnabled')}
            className={`px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              settings.scanlinesEnabled
                ? 'bg-[#4e3882] border-[#f472b6] text-white'
                : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {settings.scanlinesEnabled ? dict.settings.enabled : dict.settings.disabled}
          </button>
        </div>

        {/* Reduced Motion */}
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {dict.settings.reducedMotionTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#82739d]">
              {dict.settings.reducedMotionHint}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggle('reducedMotion')}
            className={`px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
              settings.reducedMotion
                ? 'bg-[#4e3882] border-[#38bdf8] text-white'
                : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0]'
            }`}
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {settings.reducedMotion ? dict.settings.enabled : dict.settings.disabled}
          </button>
        </div>

        {/* FX Intensity */}
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[#f1ecf9]">
              {dict.settings.fxTitle}
            </h3>
            <p className="mt-0.5 text-xs text-[#82739d]">
              {dict.settings.fxHint}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {fxOptions.map((opt) => {
              const active = settings.fxIntensity === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    onUpdateSettings({ fxIntensity: opt.value });
                  }}
                  className={`px-3 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                    active
                      ? 'bg-[#4e3882] border-[#9b5de5] text-white'
                      : 'bg-[#0f0a1d] border-[#2f2250] text-[#b9add0] hover:border-[#4e3882]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Persistence Blueprint Info */}
      <div className="pixel-panel p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#f1ecf9]">
            {dict.settings.schemaTitle}
          </h3>
          <p className="mt-1 text-xs text-[#b9add0]">
            {dict.settings.schemaVersionLabel}:{' '}
            <span className="font-mono tabular-nums text-[#38bdf8]">v{CURRENT_SCHEMA_VERSION}</span>
            {' · '}
            {dict.settings.storageEngineLabel}: {dict.settings.storageLocalValue}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onResetDefaults();
          }}
          className="pixel-btn-secondary px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.settings.resetDefaults}
        </button>
      </div>
    </div>
  );
}
