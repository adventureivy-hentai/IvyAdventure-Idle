import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

type FoundationSection = 'inventory' | 'forge' | 'shop' | 'quests' | 'dungeons' | 'guilds';

interface ModuleOverviewViewProps {
  section: FoundationSection;
  onGoToBattlefield: () => void;
}

const SECTION_META: Record<
  FoundationSection,
  { collection: string; entities: readonly string[] }
> = {
  inventory: {
    collection: 'inventory_items · equipped_gear',
    entities: ['InventoryItemDefinition', 'InventoryStack', 'EquipmentInstance', 'EquipmentSlot'],
  },
  forge: {
    collection: 'forge_logs',
    entities: ['ForgeRecipe', 'ForgeIngredient'],
  },
  shop: {
    collection: 'economy_ledger',
    entities: ['CurrencyDefinition', 'LedgerEntry'],
  },
  quests: {
    collection: 'quest_progress · progression_state',
    entities: ['QuestDefinition', 'QuestReward', 'ProgressionState'],
  },
  dungeons: {
    collection: 'dungeon_runs',
    entities: ['DungeonDefinition', 'BossDefinition'],
  },
  guilds: {
    collection: 'guilds · event_states · pets',
    entities: ['GuildSummary', 'GuildMemberRecord', 'MultiplayerRoomSnapshot', 'PetCompanionDefinition', 'LiveEventSchedule'],
  },
};

export function ModuleOverviewView({ section, onGoToBattlefield }: ModuleOverviewViewProps) {
  const { dict } = useI18n();
  const copy = dict.modules[section];
  const meta = SECTION_META[section];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="pixel-panel p-6 sm:p-8 space-y-5">
        <div className="text-xs text-[#f472b6] font-medium">
          {dict.modules.scheduledBadge}
        </div>

        <h2
          className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {copy.heading}
        </h2>

        <p className="text-sm leading-relaxed text-[#b9add0]">
          {copy.description}
        </p>

        <dl className="grid grid-cols-1 gap-4 border-t border-[#2f2250] pt-5 sm:grid-cols-2 text-xs">
          <div>
            <dt className="text-[#82739d]">{dict.modules.collectionLabel}</dt>
            <dd className="mt-1 font-mono text-[#38bdf8]">{meta.collection}</dd>
          </div>
          <div>
            <dt className="text-[#82739d]">{dict.modules.entitiesLabel}</dt>
            <dd className="mt-1 font-mono text-[#f1ecf9]">
              {meta.entities.join(' · ')}
            </dd>
          </div>
        </dl>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onGoToBattlefield();
            }}
            className="pixel-btn-secondary px-5 py-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.modules.returnToBattlefield}
          </button>
        </div>
      </div>
    </div>
  );
}
