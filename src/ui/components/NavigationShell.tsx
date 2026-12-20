import { useState, type ReactNode } from 'react';
import {
  Swords,
  Skull,
  Castle,
  Flame,
  Compass,
  Users,
  BookOpen,
  Backpack,
  Hammer,
  PawPrint,
  Calendar,
  Store,
  Sparkles,
  UserPlus,
  Shield,
  MessageSquare,
  Scale,
  Trophy,
  Film,
  Settings,
  SlidersHorizontal,
  Bell,
  Coins,
  Gem,
  Crown,
  Globe,
  Menu,
  X,
  Home,
  UserCircle,
  AlertTriangle,
  ShieldCheck,
  ScrollText,
} from 'lucide-react';
import type { NavSection, SupportedLocale } from '../../shared/types';
import { useI18n } from '../../modules/localization';
import { useAuth } from '../../modules/auth';
import { useSave } from '../../modules/save';
import { useIdle } from '../../modules/idle';
import { useWorld } from '../../modules/world';
import { getCosmeticRewardById, useProgression } from '../../modules/progression';
import { soundFX } from '../../game/audio';
import { PixelSpritePortrait } from './PixelSpritePortrait';
import { SaveStatusBadge } from './SaveStatusBadge';

interface NavigationShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onReturnToMenu: () => void;
  squadPower: number;
  activeStage: number;
  activeWave: number;
  children: ReactNode;
}

interface NavGroupConfig {
  labelKey: 'groupAdventure' | 'groupHeroes' | 'groupWorld' | 'groupCommunity' | 'groupSystem';
  items: readonly { key: NavSection; icon: typeof Swords }[];
}

const NAV_GROUPS: readonly NavGroupConfig[] = [
  {
    labelKey: 'groupAdventure',
    items: [
      { key: 'battlefield', icon: Swords },
      { key: 'dungeons', icon: Skull },
      { key: 'tower', icon: Castle },
      { key: 'boss', icon: Flame },
      { key: 'exploration', icon: Compass },
      { key: 'quests', icon: ScrollText },
    ],
  },
  {
    labelKey: 'groupHeroes',
    items: [
      { key: 'heroes', icon: Users },
      { key: 'collection', icon: BookOpen },
      { key: 'inventory', icon: Backpack },
      { key: 'forge', icon: Hammer },
      { key: 'pets', icon: PawPrint },
    ],
  },
  {
    labelKey: 'groupWorld',
    items: [
      { key: 'events', icon: Calendar },
      { key: 'shop', icon: Store },
      { key: 'abyss', icon: Sparkles },
    ],
  },
  {
    labelKey: 'groupCommunity',
    items: [
      { key: 'friends', icon: UserPlus },
      { key: 'guilds', icon: Shield },
      { key: 'chat', icon: MessageSquare },
      { key: 'marketplace', icon: Scale },
    ],
  },
  {
    labelKey: 'groupSystem',
    items: [
      { key: 'ranking', icon: Trophy },
      { key: 'sprite_lab', icon: Film },
      { key: 'account', icon: UserCircle },
      { key: 'settings', icon: Settings },
      { key: 'admin', icon: SlidersHorizontal },
    ],
  },
];

export function NavigationShell({
  activeSection,
  onSelectSection,
  onReturnToMenu,
  squadPower,
  activeStage,
  activeWave,
  children,
}: NavigationShellProps) {
  const { dict, locale, setLocale, locales, formatNumber, formatDate } = useI18n();
  const { user, profile } = useAuth();
  const { vault } = useSave();
  const { idleState } = useIdle();
  const { worldState } = useWorld();
  const { progression } = useProgression();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const displayName = profile?.username ?? dict.account.guestLabel;
  const displayLevel = Math.max(profile?.commanderLevel ?? 1, vault.commanderLevel);
  const displayedGold = vault.currencies.gold + idleState.gold;
  const displayedGems = vault.currencies.gems + worldState.bonusGems + progression.bonusGems;

  const activeTitleDef = progression.loadout.activeTitleId
    ? getCosmeticRewardById(progression.loadout.activeTitleId)
    : undefined;
  const activeAvatarDef = progression.loadout.activeAvatarId
    ? getCosmeticRewardById(progression.loadout.activeAvatarId)
    : undefined;
  const activeFrameDef = getCosmeticRewardById(progression.loadout.activeFrameId);
  const activeEmblemDef = progression.loadout.activeEmblemId
    ? getCosmeticRewardById(progression.loadout.activeEmblemId)
    : undefined;
  const activeEffectDef = progression.loadout.activeEffectId
    ? getCosmeticRewardById(progression.loadout.activeEffectId)
    : undefined;
  const resolvedAvatarId = activeAvatarDef?.avatarCharacterId ?? profile?.avatarId ?? null;
  const frameHex = activeFrameDef?.accentHex ?? '#f5c451';
  const effectShadow = activeEffectDef ? `0 0 10px ${activeEffectDef.accentHex}66` : undefined;

  const handleSelect = (key: NavSection) => {
    soundFX.playUiClick();
    onSelectSection(key);
    setDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
  };

  const renderNavGroups = (mobile = false) => (
    <div className="space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.labelKey}>
          <div
            className="px-2.5 pb-1.5 text-[10px] tracking-widest text-[#82739d]"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.nav[group.labelKey]}
          </div>
          <nav className="flex flex-col gap-0.5">
            {group.items.map(({ key, icon: Icon }) => {
              const active = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={`flex items-center gap-2.5 px-2.5 ${
                    mobile ? 'py-2.5' : 'py-1.5'
                  } text-left text-[11px] whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                    active
                      ? 'bg-[#241942] border-[#f472b6] text-white'
                      : 'border-transparent text-[#b9add0] hover:bg-[#150e27] hover:text-white'
                  }`}
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#f472b6]' : 'text-[#82739d]'}`} />
                  <span>{dict.nav[key]}</span>
                </button>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#090612] text-[#f1ecf9]">
      {/* Complete Gothic Idle RPG Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 sm:gap-3 border-b-2 border-[#4e3882] bg-[#0f0a1d] px-2.5 sm:px-4 h-14">
        {/* Left: Drawer trigger + Brand + Player Profile */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setDrawerOpen((v) => !v);
            }}
            aria-label={drawerOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            className="lg:hidden p-1.5 border-2 border-[#2f2250] bg-[#150e27] text-[#f1ecf9] hover:border-[#9b5de5] cursor-pointer"
          >
            {drawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              onReturnToMenu();
            }}
            title={dict.nav.mainMenu}
            className="hidden sm:flex items-center gap-1.5 text-sm tracking-wider text-[#f1ecf9] hover:text-[#f472b6] whitespace-nowrap shrink-0 cursor-pointer"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            <Home className="w-3.5 h-3.5 text-[#f472b6]" />
            <span>{dict.app.title}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundFX.playUiClick();
              setNotifOpen(false);
              setProfileOpen((v) => !v);
            }}
            style={{ borderColor: frameHex, boxShadow: effectShadow }}
            className="flex items-center gap-2 px-2 py-1 border-2 bg-[#150e27] hover:border-[#f5c451] cursor-pointer shrink-0"
          >
            {resolvedAvatarId ? (
              <div
                className="h-6 w-6 overflow-hidden border bg-[#241942] shrink-0 flex items-center justify-center"
                style={{ borderColor: frameHex }}
              >
                <PixelSpritePortrait
                  characterId={resolvedAvatarId}
                  ariaLabel={displayName}
                  className="h-full w-full [&_img]:h-6 [&_img]:w-6 [&_img]:border-0"
                />
              </div>
            ) : (
              <div
                className="flex h-6 w-6 items-center justify-center border bg-[#241942] text-[#f5c451] shrink-0"
                style={{ borderColor: frameHex }}
              >
                <Crown className="w-3.5 h-3.5" />
              </div>
            )}
            <div className="flex flex-col text-left leading-none">
              <span
                className="flex items-center gap-1 text-[10px] sm:text-[11px] text-[#f1ecf9] whitespace-nowrap max-w-[110px] sm:max-w-[140px] truncate"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <span className="truncate">{displayName}</span>
                {profile && !profile.emailVerified && (
                  <AlertTriangle
                    className="w-3 h-3 text-[#f5c451] shrink-0"
                    aria-label={dict.auth.emailUnverifiedBadge}
                  />
                )}
              </span>
              <span className="mt-0.5 text-[10px] font-mono tabular-nums text-[#f5c451] whitespace-nowrap">
                {dict.topbar.levelShort}
                {displayLevel}
                {activeTitleDef && (
                  <span className="hidden xl:inline ml-1" style={{ color: activeTitleDef.accentHex }}>
                    · {dict.achievementsUi.rewards[activeTitleDef.localeKey]?.name}
                  </span>
                )}
              </span>
            </div>
          </button>
        </div>

        {/* Center: Honest Local Resource Readouts (0 until Economy stage) */}
        <div
          className="hidden md:flex items-center gap-2 shrink-0"
          title={dict.topbar.economyPendingNote}
        >
          <div className="flex items-center gap-1.5 px-2.5 py-1 border-2 border-[#2f2250] bg-[#150e27]">
            <Coins className="w-3.5 h-3.5 text-[#f5c451] shrink-0" />
            <span className="text-[10px] text-[#b9add0] hidden xl:inline">{dict.topbar.goldLabel}</span>
            <span className="font-mono text-xs tabular-nums text-[#f1ecf9]">{formatNumber(displayedGold)}</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 border-2 border-[#2f2250] bg-[#150e27]">
            <Gem className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
            <span className="text-[10px] text-[#b9add0] hidden xl:inline">{dict.topbar.gemsLabel}</span>
            <span className="font-mono text-xs tabular-nums text-[#f1ecf9]">{formatNumber(displayedGems)}</span>
          </div>
        </div>

        {/* Right: Cloud Save Status, Notifications, Ranking, Language Selector, Settings */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <SaveStatusBadge onClick={() => handleSelect('account')} />
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setProfileOpen(false);
                setNotifOpen((v) => !v);
              }}
              aria-label={dict.topbar.notificationsLabel}
              title={dict.topbar.notificationsLabel}
              className={`p-1.5 border-2 cursor-pointer transition-colors ${
                notifOpen
                  ? 'border-[#38bdf8] bg-[#241942] text-white'
                  : 'border-[#2f2250] bg-[#150e27] text-[#b9add0] hover:border-[#9b5de5] hover:text-white'
              }`}
            >
              <Bell className="w-4 h-4" />
            </button>

            {notifOpen && (
              <div className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-11 z-50 w-72 max-w-[calc(100vw-1rem)] pixel-frame-ornate p-3 space-y-2.5">
                <div className="flex items-center justify-between border-b border-[#2f2250] pb-1.5">
                  <span
                    className="text-[11px] text-[#f1ecf9]"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {dict.topbar.notificationsTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label={dict.topbar.close}
                    className="text-[#82739d] hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="border-b border-[#1e1438] pb-2">
                    <div className="font-medium text-[#f472b6]">{dict.topbar.notificationsNoticeTitle}</div>
                    <p className="mt-0.5 text-[#b9add0] leading-snug">{dict.topbar.notificationsNoticeBody}</p>
                  </div>
                  <p className="text-[#38bdf8] leading-snug">{dict.topbar.notificationsCombatBody}</p>
                  <p className="text-[11px] text-[#82739d] leading-snug">{dict.topbar.notificationsNoServer}</p>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleSelect('ranking')}
            aria-label={dict.topbar.rankingShortcut}
            title={dict.topbar.rankingShortcut}
            className={`p-1.5 border-2 cursor-pointer transition-colors ${
              activeSection === 'ranking'
                ? 'border-[#f5c451] bg-[#241942] text-[#f5c451]'
                : 'border-[#2f2250] bg-[#150e27] text-[#b9add0] hover:border-[#f5c451] hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
          </button>

          <label className="hidden sm:flex items-center gap-1 border-2 border-[#2f2250] bg-[#150e27] px-1.5 py-1 hover:border-[#9b5de5]">
            <Globe className="w-3.5 h-3.5 text-[#b9add0] shrink-0" />
            <select
              value={locale}
              onChange={(e) => {
                soundFX.playUiClick();
                setLocale(e.target.value as SupportedLocale);
              }}
              aria-label={dict.menu.languageLabel}
              className="bg-transparent text-[11px] font-mono text-[#f1ecf9] focus:outline-none cursor-pointer pr-1"
            >
              {locales.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#0f0a1d] text-[#f1ecf9]">
                  {opt.short}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => handleSelect('settings')}
            aria-label={dict.nav.settings}
            title={dict.nav.settings}
            className={`p-1.5 border-2 cursor-pointer transition-colors ${
              activeSection === 'settings'
                ? 'border-[#f472b6] bg-[#241942] text-white'
                : 'border-[#2f2250] bg-[#150e27] text-[#b9add0] hover:border-[#9b5de5] hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Commander Profile Modal */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="w-full max-w-sm pixel-frame-ornate p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2f2250] pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {resolvedAvatarId ? (
                  <div
                    className="h-9 w-9 overflow-hidden border-2 bg-[#241942] shrink-0 flex items-center justify-center"
                    style={{ borderColor: frameHex, boxShadow: effectShadow }}
                  >
                    <PixelSpritePortrait
                      characterId={resolvedAvatarId}
                      ariaLabel={displayName}
                      className="h-full w-full [&_img]:h-9 [&_img]:w-9 [&_img]:border-0"
                    />
                  </div>
                ) : (
                  <div
                    className="flex h-9 w-9 items-center justify-center border-2 bg-[#241942] text-[#f5c451] shrink-0"
                    style={{ borderColor: frameHex, boxShadow: effectShadow }}
                  >
                    <Crown className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <h3
                    className="text-sm text-[#f1ecf9] truncate"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {displayName}
                  </h3>
                  {(activeTitleDef || activeEmblemDef) && (
                    <div className="text-[10px] truncate flex items-center gap-1.5">
                      {activeTitleDef && (
                        <span style={{ color: activeTitleDef.accentHex }}>
                          {dict.achievementsUi.rewards[activeTitleDef.localeKey]?.name}
                        </span>
                      )}
                      {activeEmblemDef && (
                        <span
                          className="border px-1"
                          style={{
                            borderColor: activeEmblemDef.accentHex,
                            color: activeEmblemDef.accentHex,
                          }}
                        >
                          {dict.achievementsUi.rewards[activeEmblemDef.localeKey]?.name}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="text-xs text-[#f5c451] font-mono tabular-nums flex items-center gap-1.5">
                    <span>
                      {dict.topbar.levelShort}
                      {displayLevel}
                    </span>
                    {profile && (
                      <span
                        className={`inline-flex items-center gap-0.5 text-[10px] ${
                          profile.emailVerified ? 'text-[#86efac]' : 'text-[#fde68a]'
                        }`}
                      >
                        {profile.emailVerified ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {profile.emailVerified
                          ? dict.auth.emailVerifiedBadge
                          : dict.auth.emailUnverifiedBadge}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label={dict.topbar.close}
                className="text-[#82739d] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profile && (
              <div className="space-y-1 text-[11px] border border-[#2f2250] bg-[#150e27] p-2.5">
                <div className="text-[#b9add0] break-all">{profile.email}</div>
                <div className="font-mono text-[#38bdf8] truncate">
                  {dict.auth.playerIdLabel}: {profile.uid}
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div className="border border-[#2f2250] bg-[#150e27] p-2.5">
                <dt className="text-[#82739d]">{dict.topbar.squadPowerLabel}</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-[#38bdf8]">{formatNumber(squadPower)}</dd>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-2.5">
                <dt className="text-[#82739d]">{dict.topbar.stageReachedLabel}</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-[#f472b6]">
                  {activeStage}-{activeWave}
                </dd>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-2.5">
                <dt className="text-[#82739d]">{dict.topbar.goldLabel}</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-[#f5c451]">{formatNumber(displayedGold)}</dd>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-2.5">
                <dt className="text-[#82739d]">{dict.topbar.gemsLabel}</dt>
                <dd className="mt-1 font-mono text-sm tabular-nums text-[#38bdf8]">{formatNumber(displayedGems)}</dd>
              </div>
            </dl>

            <div className="text-[11px] text-[#b9add0]">
              {profile?.createdAt ? (
                <>
                  {dict.auth.registeredAtLabel}:{' '}
                  <span className="font-mono">
                    {formatDate(profile.createdAt, { dateStyle: 'medium' })}
                  </span>
                </>
              ) : (
                <>
                  {dict.topbar.lastSavedLabel}: <span className="font-mono">{formatDate(new Date())}</span>
                </>
              )}
            </div>

            {!user && (
              <p className="text-[11px] leading-relaxed text-[#fde68a] border border-[#f5c451]/40 bg-[#231908] p-2">
                {dict.auth.guestWarningShort}
              </p>
            )}

            <button
              type="button"
              onClick={() => handleSelect('account')}
              className="w-full pixel-btn-primary py-2 text-xs flex items-center justify-center gap-2 cursor-pointer"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              <UserCircle className="w-4 h-4" />
              <span>{user ? dict.auth.manageAccountCta : dict.auth.signInCta}</span>
            </button>

            <p className="text-[10px] leading-relaxed text-[#82739d]">
              {dict.topbar.economyPendingNote}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Desktop Grouped Sidebar */}
        <aside className="hidden lg:flex w-52 shrink-0 flex-col border-r-2 border-[#2f2250] bg-[#0f0a1d] p-2.5 overflow-y-auto">
          {renderNavGroups(false)}
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 top-14 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 top-14 bg-black/75"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-64 max-w-[82vw] border-r-2 border-[#4e3882] bg-[#0f0a1d] p-3 overflow-y-auto space-y-4">
              {/* Mobile Resource & Locale Row */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[#2f2250] pb-3">
                <div className="flex items-center gap-1 px-2 py-1 border border-[#2f2250] bg-[#150e27] text-xs font-mono tabular-nums">
                  <Coins className="w-3.5 h-3.5 text-[#f5c451]" />
                  <span>{formatNumber(displayedGold)}</span>
                </div>
                <div className="flex items-center gap-1 px-2 py-1 border border-[#2f2250] bg-[#150e27] text-xs font-mono tabular-nums">
                  <Gem className="w-3.5 h-3.5 text-[#38bdf8]" />
                  <span>{formatNumber(displayedGems)}</span>
                </div>
                <select
                  value={locale}
                  onChange={(e) => {
                    soundFX.playUiClick();
                    setLocale(e.target.value as SupportedLocale);
                  }}
                  aria-label={dict.menu.languageLabel}
                  className="ml-auto border border-[#4e3882] bg-[#150e27] px-1.5 py-1 text-[11px] font-mono text-[#f1ecf9]"
                >
                  {locales.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.short}
                    </option>
                  ))}
                </select>
              </div>

              {renderNavGroups(true)}

              <div className="border-t border-[#2f2250] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    soundFX.playUiClick();
                    setDrawerOpen(false);
                    onReturnToMenu();
                  }}
                  className="w-full pixel-btn-secondary flex items-center justify-center gap-2 px-3 py-2 text-xs cursor-pointer"
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  <Home className="w-3.5 h-3.5" />
                  <span>{dict.nav.mainMenu}</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
