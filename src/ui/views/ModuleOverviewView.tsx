import { Clock } from 'lucide-react';
import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

export type FoundationSection =
  | 'dungeons'
  | 'tower'
  | 'boss'
  | 'exploration'
  | 'collection'
  | 'inventory'
  | 'forge'
  | 'pets'
  | 'events'
  | 'shop'
  | 'abyss'
  | 'friends'
  | 'guilds'
  | 'marketplace'
  | 'ranking';

interface ModuleOverviewViewProps {
  section: FoundationSection;
  onGoToBattlefield: () => void;
}

const SECTION_META: Record<
  FoundationSection,
  { collection: string; entities: readonly string[] }
> = {
  dungeons: {
    collection: 'dungeon_runs',
    entities: ['DungeonDefinition', 'DungeonModifier', 'BossDefinition'],
  },
  tower: {
    collection: 'tower_progress',
    entities: ['TowerFloor', 'TowerMilestoneReward'],
  },
  boss: {
    collection: 'world_boss_raids',
    entities: ['WorldBossSchedule', 'BossRaidAttempt'],
  },
  exploration: {
    collection: 'exploration_expeditions',
    entities: ['ExpeditionRoute', 'ExpeditionTimer'],
  },
  collection: {
    collection: 'hero_codex',
    entities: ['CollectionEntry', 'BondMilestone'],
  },
  inventory: {
    collection: 'inventory_items · equipped_gear',
    entities: ['InventoryItemDefinition', 'InventoryStack', 'EquipmentInstance', 'EquipmentSlot'],
  },
  forge: {
    collection: 'forge_logs',
    entities: ['ForgeRecipe', 'ForgeIngredient'],
  },
  pets: {
    collection: 'pets',
    entities: ['PetCompanionDefinition', 'PetAnimationController'],
  },
  events: {
    collection: 'event_states',
    entities: ['LiveEventSchedule', 'EventRewardTier'],
  },
  shop: {
    collection: 'economy_ledger',
    entities: ['CurrencyDefinition', 'ShopOffer', 'LedgerEntry'],
  },
  abyss: {
    collection: 'abyss_rifts',
    entities: ['AbyssLayer', 'CurseModifier'],
  },
  friends: {
    collection: 'social_friends',
    entities: ['FriendRecord', 'GiftDispatch'],
  },
  guilds: {
    collection: 'guilds',
    entities: ['GuildSummary', 'GuildMemberRecord', 'GuildRaidState'],
  },
  marketplace: {
    collection: 'marketplace_listings',
    entities: ['TradeListing', 'EscrowSettlement'],
  },
  ranking: {
    collection: 'leaderboards',
    entities: ['LeaderboardEntry', 'SeasonSnapshot'],
  },
};

export function ModuleOverviewView({ section, onGoToBattlefield }: ModuleOverviewViewProps) {
  const { dict } = useI18n();
  const copy = dict.modules[section];
  const meta = SECTION_META[section];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="pixel-frame-ornate p-6 sm:p-8 space-y-5">
        <div className="inline-flex items-center gap-2 text-xs text-[#f5c451]">
          <Clock className="w-4 h-4 shrink-0" />
          <span className="font-medium tracking-wide" style={{ fontFamily: 'var(--font-pixel)' }}>
            {dict.modules.scheduledBadge}
          </span>
        </div>

        <div>
          <h2
            className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {copy.heading}
          </h2>
          <p className="mt-1 text-xs text-[#82739d]">
            {dict.modules.notImplementedLabel}
          </p>
        </div>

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
            className="pixel-btn-primary px-5 py-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.modules.returnToBattlefield}
          </button>
        </div>
      </div>
    </div>
  );
}
