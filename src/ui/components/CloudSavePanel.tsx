import {
  AlertTriangle,
  Cloud,
  CloudCheck,
  CloudOff,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useI18n } from '../../modules/localization';
import { useAuth } from '../../modules/auth';
import { useSave, type RegionProgressMap } from '../../modules/save';
import type { BiomeKey } from '../../game/battlefield';
import { soundFX } from '../../game/audio';

interface CloudSavePanelProps {
  activeBiome: BiomeKey;
  formation: string[];
  regionProgress: RegionProgressMap;
}

export function CloudSavePanel({
  activeBiome,
  formation,
  regionProgress,
}: CloudSavePanelProps) {
  const { dict, locale, formatDate, formatNumber, t } = useI18n();
  const { user } = useAuth();
  const {
    status,
    schemaVersion,
    revision,
    lastSavedAt,
    retryAttempt,
    errorKey,
    conflict,
    vault,
    vaultLoadedFromCloud,
    rewardClaims,
    saveNow,
    reloadFromCloud,
    resolveConflictKeepCloud,
    resolveConflictKeepLocal,
  } = useSave();

  const statusLabel = (() => {
    switch (status) {
      case 'local_only':
        return dict.cloudSave.statusLocalOnly;
      case 'loading':
        return dict.cloudSave.statusLoading;
      case 'idle':
        return dict.cloudSave.statusIdle;
      case 'dirty':
        return dict.cloudSave.statusDirty;
      case 'saving':
        return dict.cloudSave.statusSaving;
      case 'saved':
        return dict.cloudSave.statusSaved;
      case 'retrying':
        return t('cloudSave.retryingTemplate', { attempt: retryAttempt || 1 });
      case 'conflict':
        return dict.cloudSave.statusConflict;
      case 'error':
        return dict.cloudSave.statusError;
    }
  })();

  const isBusy = status === 'loading' || status === 'saving' || status === 'retrying';

  return (
    <section className="pixel-panel p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-[#2f2250] pb-3">
        <div>
          <h3
            className="text-sm text-[#f1ecf9] flex items-center gap-2"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Cloud className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <span>{dict.cloudSave.heading}</span>
          </h3>
          <p className="mt-1 text-xs text-[#b9add0] leading-relaxed">{dict.cloudSave.subtitle}</p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 border-2 text-[10px] shrink-0 ${
            status === 'saved'
              ? 'border-[#22c55e] bg-[#0a291a] text-[#86efac]'
              : status === 'conflict' || status === 'error'
                ? 'border-[#e03a5a] bg-[#2a0c18] text-[#fecdd3]'
                : status === 'saving' || status === 'loading'
                  ? 'border-[#38bdf8] bg-[#0f1f33] text-[#7dd3fc]'
                  : status === 'dirty' || status === 'retrying'
                    ? 'border-[#f5c451] bg-[#231908] text-[#fde68a]'
                    : 'border-[#2f2250] bg-[#150e27] text-[#b9add0]'
          }`}
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {status === 'saved' ? (
            <CloudCheck className="w-3.5 h-3.5" />
          ) : status === 'local_only' ? (
            <CloudOff className="w-3.5 h-3.5" />
          ) : isBusy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <AlertTriangle className="w-3.5 h-3.5" />
          )}
          <span>{statusLabel}</span>
        </span>
      </div>

      {/* Guest explanation */}
      {!user && (
        <div className="border-2 border-[#4e3882] bg-[#150e27] p-3 text-xs text-[#fde68a]">
          {dict.cloudSave.guestNote}
        </div>
      )}

      {/* Conflict Resolution Banner */}
      {conflict && (
        <div
          role="alert"
          className="border-2 border-[#e03a5a] bg-[#2a0c18] p-4 space-y-3 text-xs text-[#fecdd3]"
        >
          <div className="font-semibold flex items-center gap-2 text-[#fda4af]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{dict.cloudSave.conflictTitle}</span>
          </div>
          <p className="leading-relaxed text-[#f5d0d8]">{dict.cloudSave.conflictBody}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                soundFX.playUiClick();
                void resolveConflictKeepCloud();
              }}
              className="pixel-btn-secondary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
            >
              {dict.cloudSave.keepCloud} (v{conflict.remoteDoc.revision})
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                soundFX.playUiClick();
                void resolveConflictKeepLocal();
              }}
              className="pixel-btn-primary px-3 py-1.5 text-xs cursor-pointer disabled:opacity-50"
            >
              {dict.cloudSave.keepLocalMerged}
            </button>
          </div>
        </div>
      )}

      {/* Error Recovery Banner */}
      {errorKey && !conflict && (
        <div
          role="alert"
          className="border-2 border-[#e03a5a] bg-[#2a0c18] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#fecdd3]"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
            <span>{dict.cloudSave.errors[errorKey]}</span>
          </div>
          {user && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                soundFX.playUiClick();
                void saveNow();
              }}
              className="pixel-btn-secondary px-3 py-1.5 text-[11px] shrink-0 cursor-pointer disabled:opacity-50"
            >
              {dict.cloudSave.retrySave}
            </button>
          )}
        </div>
      )}

      {/* Metadata Grid */}
      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="border border-[#2f2250] bg-[#150e27] p-3">
          <dt className="text-[#82739d]">{dict.cloudSave.schemaLabel}</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums text-[#38bdf8]">v{schemaVersion}</dd>
        </div>
        <div className="border border-[#2f2250] bg-[#150e27] p-3">
          <dt className="text-[#82739d]">{dict.cloudSave.revisionLabel}</dt>
          <dd className="mt-1 font-mono text-sm tabular-nums text-[#f472b6]">
            {user ? `#${formatNumber(revision)}` : '—'}
          </dd>
        </div>
        <div className="border border-[#2f2250] bg-[#150e27] p-3">
          <dt className="text-[#82739d]">{dict.cloudSave.lastConfirmedLabel}</dt>
          <dd className="mt-1 font-mono text-[11px] text-[#f1ecf9]">
            {lastSavedAt
              ? formatDate(lastSavedAt, { dateStyle: 'short', timeStyle: 'short' })
              : dict.cloudSave.neverSaved}
          </dd>
        </div>
      </dl>

      {/* Manual Save / Reload Controls */}
      {user && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isBusy || Boolean(conflict)}
            onClick={() => {
              soundFX.playUiClick();
              void saveNow();
            }}
            className="pixel-btn-primary px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{dict.cloudSave.saveNow}</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              soundFX.playUiClick();
              void reloadFromCloud();
            }}
            className="pixel-btn-secondary px-4 py-2 text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{dict.cloudSave.reloadCloud}</span>
          </button>
        </div>
      )}

      {/* Synced Preferences Overview */}
      <div className="border-t border-[#2f2250] pt-4 space-y-2.5">
        <div className="text-xs font-semibold text-[#f1ecf9] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
          <span>{dict.cloudSave.syncedSectionTitle}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[#82739d]">{dict.cloudSave.categories.language}</div>
            <div className="mt-0.5 font-mono text-[#f1ecf9]">{locale}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[#82739d]">{dict.cloudSave.categories.settings}</div>
            <div className="mt-0.5 font-mono text-[#86efac]">v{schemaVersion}</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[#82739d]">{dict.cloudSave.categories.formation}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">{formation.length}/5</div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[#82739d]">{dict.cloudSave.categories.activeRegion}</div>
            <div className="mt-0.5 font-mono text-[#f1ecf9] truncate">
              {dict.battlefield.biomes[activeBiome]}
            </div>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <div className="text-[#82739d]">{dict.cloudSave.categories.regionProgress}</div>
            <div className="mt-0.5 font-mono tabular-nums text-[#f472b6]">
              {regionProgress[activeBiome]
                ? `${regionProgress[activeBiome]!.highestStage}-${regionProgress[activeBiome]!.highestWave}`
                : '1-1'}
            </div>
          </div>
        </div>
      </div>

      {/* Server-Authoritative Vault Overview */}
      <div className="border-t border-[#2f2250] pt-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#f1ecf9] flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#f5c451]" />
            <span>{dict.cloudSave.vaultSectionTitle}</span>
          </div>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#f5c451] bg-[#231908] text-[9px] text-[#fde68a]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.cloudSave.vaultReadOnlyBadge}
          </span>
        </div>

        <p className="text-[11px] text-[#82739d] leading-relaxed">
          {dict.cloudSave.vaultReadOnlyNote}
        </p>

        {!vaultLoadedFromCloud && (
          <p className="text-[11px] text-[#b9add0] border border-[#2f2250] bg-[#150e27] p-2.5">
            {dict.cloudSave.vaultNotProvisionedNote}
          </p>
        )}

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.commanderLevel}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f5c451]">
              {formatNumber(vault.commanderLevel)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.currencies}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.currencies.gold)} / {formatNumber(vault.currencies.gems)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.heroCollection}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.heroCollection.length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.heroLevels}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(Object.keys(vault.heroLevels).length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.inventory}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.inventory.length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.equipment}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(Object.keys(vault.equipment).length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.forge}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              Lv.{formatNumber(vault.forge.level)} · {formatNumber(vault.forge.totalCrafts)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.quests}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(Object.keys(vault.quests).length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.achievements}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.achievements.length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.dungeons}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              F{formatNumber(vault.dungeons.highestFloor)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.pets}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.pets.ownedIds.length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.events}</dt>
            <dd className="mt-0.5 font-mono tabular-nums text-[#f1ecf9]">
              {formatNumber(vault.events.participatedIds.length)}
            </dd>
          </div>
          <div className="border border-[#2f2250] bg-[#150e27] p-2 col-span-2 sm:col-span-4">
            <dt className="text-[#82739d]">{dict.cloudSave.categories.guild}</dt>
            <dd className="mt-0.5 font-mono text-[#f1ecf9]">
              {vault.guild ? `${vault.guild.guildId} (${vault.guild.role})` : dict.cloudSave.noneLabel}
            </dd>
          </div>
        </dl>

        {/* Idempotent Reward Claims Ledger */}
        <div className="border-t border-[#2f2250] pt-3 space-y-1.5">
          <div className="text-[11px] font-medium text-[#b9add0]">
            {dict.cloudSave.rewardClaimsTitle}
          </div>
          {rewardClaims.length === 0 ? (
            <div className="text-[11px] text-[#82739d]">{dict.cloudSave.noRewardClaims}</div>
          ) : (
            <ul className="space-y-1 text-[11px] font-mono">
              {rewardClaims.map((claim) => (
                <li
                  key={claim.claimId}
                  className="flex items-center justify-between gap-2 border border-[#2f2250] bg-[#150e27] px-2.5 py-1.5"
                >
                  <span className="truncate text-[#38bdf8]">
                    {claim.sourceType}:{claim.sourceId}
                  </span>
                  <span className="text-[#82739d] shrink-0">
                    {claim.claimedAt ? formatDate(claim.claimedAt, { dateStyle: 'short' }) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
