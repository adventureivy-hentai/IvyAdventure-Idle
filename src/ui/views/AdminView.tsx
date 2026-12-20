import { STARTER_HERO_REGISTRY } from '../../modules/heroes';
import { MONSTER_REGISTRY } from '../../game/monsters';
import { BOSS_REGISTRY } from '../../game/bosses';
import { ENVIRONMENT_REGISTRY } from '../../game/battlefield';
import { ANIMATION_CLIPS } from '../../game/animations';
import { ASSET_MANIFEST } from '../../game/assets';
import { SCHEMA_COLLECTIONS, SCHEMA_MIGRATIONS } from '../../modules/database';
import { useI18n } from '../../modules/localization';

export function AdminView() {
  const { dict } = useI18n();

  const metrics = [
    { label: dict.admin.registeredHeroes, value: STARTER_HERO_REGISTRY.length },
    { label: dict.admin.registeredMonsters, value: MONSTER_REGISTRY.length },
    { label: dict.admin.registeredBosses, value: BOSS_REGISTRY.length },
    { label: dict.admin.registeredBiomes, value: ENVIRONMENT_REGISTRY.length },
    { label: dict.admin.registeredAnimations, value: ANIMATION_CLIPS.length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="border-b border-[#2f2250] pb-4">
        <h2
          className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.admin.heading}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#b9add0]">
          {dict.admin.subtitle}
        </p>
      </header>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-[#f1ecf9]">{dict.admin.registryTitle}</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {metrics.map((metric) => (
            <div key={metric.label} className="pixel-panel p-4">
              <div className="text-xs text-[#82739d]">{metric.label}</div>
              <div
                className="mt-2 text-2xl tabular-nums text-[#f1ecf9]"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                {metric.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Asset Source & License Manifest */}
      <section className="pixel-panel p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[#f1ecf9]">{dict.admin.manifestTitle}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#2f2250] text-[#82739d]">
                <th className="py-2 pr-4 font-medium">{dict.admin.manifestKeyCol}</th>
                <th className="py-2 pr-4 font-medium">{dict.admin.manifestOriginCol}</th>
                <th className="py-2 pr-4 font-medium">{dict.admin.manifestFramesCol}</th>
                <th className="py-2 font-medium">{dict.admin.manifestStatusCol}</th>
              </tr>
            </thead>
            <tbody>
              {ASSET_MANIFEST.map((entry) => (
                <tr key={entry.id} className="border-b border-[#2f2250]/60 last:border-b-0">
                  <td className="py-2 pr-4 font-mono text-[#38bdf8] whitespace-nowrap">{entry.key}</td>
                  <td className="py-2 pr-4 text-[#b9add0]">
                    <div>{entry.source}</div>
                    <div className="text-[#82739d]">{entry.license}</div>
                  </td>
                  <td className="py-2 pr-4 font-mono tabular-nums text-[#f1ecf9] whitespace-nowrap">
                    {entry.frames} · {entry.frameSize}
                  </td>
                  <td className="py-2 text-[#f5c451] whitespace-nowrap">
                    {dict.admin.manifestTempBadge}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="pixel-panel p-5 space-y-5">
        <h3 className="text-sm font-semibold text-[#f1ecf9]">{dict.admin.schemaTitle}</h3>

        <div>
          <div className="text-xs text-[#82739d] mb-2">{dict.admin.collectionsLabel}</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3 md:grid-cols-4 font-mono text-xs text-[#b9add0]">
            {SCHEMA_COLLECTIONS.map((col) => (
              <span key={col}>{col}</span>
            ))}
          </div>
        </div>

        <div className="border-t border-[#2f2250] pt-4">
          <div className="text-xs text-[#82739d] mb-2">{dict.admin.migrationsLabel}</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#2f2250] text-[#82739d]">
                  <th className="py-2 pr-4 font-medium">ID</th>
                  <th className="py-2 pr-4 font-medium">Path</th>
                  <th className="py-2 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                {SCHEMA_MIGRATIONS.map((mig) => (
                  <tr key={mig.id} className="border-b border-[#2f2250]/60 last:border-b-0">
                    <td className="py-2 pr-4 font-mono text-[#38bdf8] whitespace-nowrap">{mig.id}</td>
                    <td className="py-2 pr-4 font-mono tabular-nums text-[#f1ecf9] whitespace-nowrap">
                      v{mig.fromVersion} → v{mig.toVersion}
                    </td>
                    <td className="py-2 text-[#b9add0]">{mig.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <p className="border-t border-[#2f2250] pt-4 text-xs text-[#82739d]">
          {dict.admin.pendingBackendsNote}
        </p>
      </section>
    </div>
  );
}
