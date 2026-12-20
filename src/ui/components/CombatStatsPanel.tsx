import { useState } from 'react';
import { X } from 'lucide-react';
import type { CombatHudSnapshot, CombatLogEntry, CombatLogKind } from '../../game/combat';
import { translateEntityName, useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

interface CombatStatsPanelProps {
  hud: CombatHudSnapshot;
  onClose: () => void;
}

type PanelTab = 'stats' | 'log';

const LOG_KIND_COLOR: Record<CombatLogKind, string> = {
  attack: 'text-[#b9add0]',
  skill: 'text-[#f472b6]',
  heal: 'text-[#4ade80]',
  shield: 'text-[#38bdf8]',
  status: 'text-[#fb923c]',
  passive: 'text-[#c084fc]',
  death: 'text-[#f87171]',
  wave: 'text-[#f5c451]',
};

export function CombatStatsPanel({ hud, onClose }: CombatStatsPanelProps) {
  const { dict, locale, t, formatNumber, formatDurationSec } = useI18n();
  const [activeTab, setActiveTab] = useState<PanelTab>('stats');

  const renderLogMessage = (entry: CombatLogEntry): string => {
    if (!entry.templateKey) return entry.message;
    const rawVars = entry.templateVars ?? {};
    const resolved: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(rawVars)) {
      resolved[k] = typeof v === 'number' && (k === 'damage' || k === 'amount') ? formatNumber(v) : v;
    }
    if (typeof rawVars.sourceId === 'string' && rawVars.sourceId) {
      resolved.source = translateEntityName(
        rawVars.sourceId,
        String(rawVars.source ?? ''),
        locale,
        rawVars.sourceElite === 1,
      );
    }
    if (typeof rawVars.targetId === 'string' && rawVars.targetId) {
      resolved.target = translateEntityName(
        rawVars.targetId,
        String(rawVars.target ?? ''),
        locale,
        rawVars.targetElite === 1,
      );
    }
    if (typeof rawVars.killerId === 'string' && rawVars.killerId) {
      resolved.killer = translateEntityName(
        rawVars.killerId,
        String(rawVars.killer ?? ''),
        locale,
        rawVars.killerElite === 1,
      );
    }
    if (typeof rawVars.unitId === 'string' && rawVars.unitId) {
      resolved.unit = translateEntityName(rawVars.unitId, String(rawVars.unit ?? ''), locale);
    }
    if (typeof rawVars.passiveId === 'string' && rawVars.passiveId) {
      resolved.passive = dict.passives[rawVars.passiveId]?.name ?? String(rawVars.passive ?? '');
    }
    return t(`combatLogTemplates.${entry.templateKey}`, resolved);
  };

  const allyStats = hud.stats
    .filter((s) => s.team === 'ally')
    .slice()
    .sort((a, b) => b.damageDealt - a.damageDealt);

  const maxDamage = Math.max(1, ...allyStats.map((s) => s.damageDealt));
  const reversedLogs = hud.recentLogs.slice().reverse();

  const handleTab = (tab: PanelTab) => {
    soundFX.playUiClick();
    setActiveTab(tab);
  };

  return (
    <aside
      aria-label={dict.battlefield.combatPanelTitle}
      className="flex flex-col w-full max-w-md max-h-full bg-[#090612]/92 border-2 border-[#4e3882] shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b-2 border-[#2f2250] bg-[#150e27]/95">
        <span
          className="text-xs text-[#f1ecf9] tracking-wide whitespace-nowrap"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.battlefield.combatPanelTitle}
        </span>
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onClose();
          }}
          aria-label={dict.battlefield.closePanel}
          className="p-1 text-[#b9add0] hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 border-b border-[#2f2250] bg-[#0f0a1d]">
        <button
          type="button"
          onClick={() => handleTab('stats')}
          className={`px-3 py-1.5 text-[11px] whitespace-nowrap cursor-pointer border-b-2 transition-colors ${
            activeTab === 'stats'
              ? 'border-[#f472b6] text-white bg-[#1b1233]'
              : 'border-transparent text-[#b9add0] hover:text-white'
          }`}
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.battlefield.tabDamageStats}
        </button>
        <button
          type="button"
          onClick={() => handleTab('log')}
          className={`px-3 py-1.5 text-[11px] whitespace-nowrap cursor-pointer border-b-2 transition-colors ${
            activeTab === 'log'
              ? 'border-[#38bdf8] text-white bg-[#1b1233]'
              : 'border-transparent text-[#b9add0] hover:text-white'
          }`}
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.battlefield.tabCombatLog} ({hud.recentLogs.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        {activeTab === 'stats' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-[#2f2250] text-[#82739d]">
                  <th className="py-1 pr-2 font-medium">{dict.battlefield.colHero}</th>
                  <th className="py-1 px-1.5 font-medium text-right">{dict.battlefield.colDamage}</th>
                  <th className="py-1 px-1.5 font-medium text-right">{dict.battlefield.colHealing}</th>
                  <th className="py-1 px-1.5 font-medium text-right">{dict.battlefield.colShields}</th>
                  <th className="py-1 px-1.5 font-medium text-right">{dict.battlefield.colCrits}</th>
                  <th className="py-1 pl-1.5 font-medium text-right">{dict.battlefield.colKills}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e1438]">
                {allyStats.map((stat) => {
                  const pct = Math.round((stat.damageDealt / maxDamage) * 100);
                  return (
                    <tr key={stat.unitId} className="text-[#f1ecf9]">
                      <td className="py-1.5 pr-2">
                        <div className="font-medium leading-tight">
                          {translateEntityName(stat.characterId, stat.name, locale)}
                        </div>
                        <div className="mt-1 h-1 w-full bg-[#150e27] overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#9b5de5] to-[#f472b6]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-[#f472b6]">
                        {formatNumber(stat.damageDealt)}
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-[#4ade80]">
                        {formatNumber(stat.healingDone)}
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-[#38bdf8]">
                        {formatNumber(stat.shieldsGranted)}
                      </td>
                      <td className="py-1.5 px-1.5 text-right font-mono tabular-nums text-[#f5c451]">
                        {formatNumber(stat.critsLanded)}
                      </td>
                      <td className="py-1.5 pl-1.5 text-right font-mono tabular-nums text-[#b9add0]">
                        {formatNumber(stat.kills)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : reversedLogs.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#82739d]">{dict.battlefield.emptyLog}</p>
        ) : (
          <ul className="space-y-1 font-mono text-[11px] leading-snug">
            {reversedLogs.map((entry) => (
              <li
                key={entry.id}
                className="flex items-start gap-2 border-b border-[#1c1333] pb-1 last:border-b-0"
              >
                <span className="shrink-0 tabular-nums text-[#82739d] w-11 text-right">
                  {formatDurationSec(entry.timeSec, 1)}
                </span>
                <span className={`shrink-0 w-10 font-bold ${LOG_KIND_COLOR[entry.kind]}`}>
                  {dict.battlefield.logKinds[entry.kind]}
                </span>
                <span className="flex-1 text-[#f1ecf9] break-words">
                  {renderLogMessage(entry)}
                  {entry.isCrit && (
                    <span className="ml-1.5 font-bold text-[#f5c451]">
                      {dict.battlefield.critBadge}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
