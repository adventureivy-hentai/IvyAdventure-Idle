import { STARTER_HERO_REGISTRY } from '../../modules/heroes';
import { useI18n } from '../../modules/localization';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';

export function HeroesPreviewView() {
  const { dict } = useI18n();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="border-b border-[#2f2250] pb-4">
        <h2
          className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.heroes.heading}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#b9add0]">
          {dict.heroes.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {STARTER_HERO_REGISTRY.map((hero) => {
          const localized = dict.heroes.roster[hero.localeKey];
          return (
            <article key={hero.id} className="pixel-panel flex flex-col justify-between p-5">
              <div>
                <div className="relative mb-5 flex h-40 items-center justify-center bg-[#090612] border-2 border-[#2f2250] p-3">
                  <PixelSpritePortrait
                    characterId={hero.id}
                    ariaLabel={localized.name}
                    className="relative z-10"
                  />
                </div>

                <h3
                  className="text-base sm:text-lg tracking-wide text-[#f1ecf9]"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  {localized.name}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#f472b6]">
                  {localized.title}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[#b9add0]">
                  {localized.summary}
                </p>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#2f2250] pt-4 text-xs">
                <div>
                  <dt className="text-[#82739d]">{dict.heroes.roleLabel}</dt>
                  <dd className="mt-0.5 text-[#f1ecf9]">{dict.heroes.roles[hero.role]}</dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.heroes.elementLabel}</dt>
                  <dd className="mt-0.5 text-[#f1ecf9]">{dict.heroes.elements[hero.element]}</dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.heroes.rarityLabel}</dt>
                  <dd className="mt-0.5 text-[#f5c451]">{dict.heroes.rarities[hero.rarity]}</dd>
                </div>
                <div>
                  <dt className="text-[#82739d]">{dict.heroes.idLabel}</dt>
                  <dd className="mt-0.5 font-mono text-[11px] text-[#b9add0] truncate">{hero.id}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      <p className="text-xs text-[#82739d]">{dict.heroes.foundationNote}</p>
    </div>
  );
}
