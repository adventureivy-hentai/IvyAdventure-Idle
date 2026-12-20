import { useState, type ReactNode } from 'react';
import {
  Swords,
  Users,
  Backpack,
  Hammer,
  Store,
  ScrollText,
  Skull,
  Shield,
  Settings,
  SlidersHorizontal,
  Film,
  Menu,
  X,
} from 'lucide-react';
import type { NavSection } from '../../shared/types';
import { useI18n } from '../../modules/localization';
import { soundFX } from '../../game/audio';

interface NavigationShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onReturnToMenu: () => void;
  children: ReactNode;
}

const NAV_ITEMS: readonly { key: NavSection; icon: typeof Swords }[] = [
  { key: 'battlefield', icon: Swords },
  { key: 'heroes', icon: Users },
  { key: 'inventory', icon: Backpack },
  { key: 'forge', icon: Hammer },
  { key: 'shop', icon: Store },
  { key: 'quests', icon: ScrollText },
  { key: 'dungeons', icon: Skull },
  { key: 'guilds', icon: Shield },
  { key: 'sprite_lab', icon: Film },
  { key: 'settings', icon: Settings },
  { key: 'admin', icon: SlidersHorizontal },
];

export function NavigationShell({
  activeSection,
  onSelectSection,
  onReturnToMenu,
  children,
}: NavigationShellProps) {
  const { dict } = useI18n();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleSelect = (key: NavSection) => {
    soundFX.playUiClick();
    onSelectSection(key);
    setDrawerOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#090612] text-[#f1ecf9]">
      {/* Strict 3-zone Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-6 border-b-2 border-[#2f2250] bg-[#0f0a1d] px-4 sm:px-6 h-14">
        {/* Zone 1: Single wordmark (with mobile drawer button) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            className="lg:hidden p-1.5 text-[#b9add0] hover:text-white cursor-pointer"
          >
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span
            className="text-sm sm:text-base tracking-wider text-[#f1ecf9] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-pixel)' }}
          >
            {dict.app.title}
          </span>
        </div>

        {/* Zone 2: Primary quick links (4 concise single-line links) */}
        <nav className="hidden md:flex items-center gap-6 text-sm text-[#b9add0]">
          {(['battlefield', 'heroes', 'dungeons', 'settings'] as const).map((key) => {
            const active = activeSection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelect(key)}
                className={`py-1 whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                  active
                    ? 'border-[#f472b6] text-white'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {dict.nav[key]}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={() => {
            soundFX.playUiClick();
            onReturnToMenu();
          }}
          className="pixel-btn-secondary px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 cursor-pointer"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.nav.mainMenu}
        </button>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-52 shrink-0 flex-col border-r-2 border-[#2f2250] bg-[#0f0a1d] p-3">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map(({ key, icon: Icon }) => {
              const active = activeSection === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={`flex items-center gap-3 px-3 py-2.5 text-left text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                    active
                      ? 'bg-[#241942] border-[#9b5de5] text-white'
                      : 'border-transparent text-[#b9add0] hover:bg-[#150e27] hover:text-white'
                  }`}
                  style={{ fontFamily: 'var(--font-pixel)' }}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{dict.nav[key]}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 top-14 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 top-14 bg-black/70"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-60 max-w-[80vw] border-r-2 border-[#2f2250] bg-[#0f0a1d] p-3 overflow-y-auto">
              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map(({ key, icon: Icon }) => {
                  const active = activeSection === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelect(key)}
                      className={`flex items-center gap-3 px-3 py-3 text-left text-xs whitespace-nowrap shrink-0 cursor-pointer border-2 transition-colors ${
                        active
                          ? 'bg-[#241942] border-[#9b5de5] text-white'
                          : 'border-transparent text-[#b9add0] hover:bg-[#150e27] hover:text-white'
                      }`}
                      style={{ fontFamily: 'var(--font-pixel)' }}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{dict.nav[key]}</span>
                    </button>
                  );
                })}
              </nav>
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
