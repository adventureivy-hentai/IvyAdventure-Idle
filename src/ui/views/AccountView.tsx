import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Copy,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  KeyRound,
  Info,
} from 'lucide-react';
import type { SupportedLocale } from '../../shared/types';
import { useI18n } from '../../modules/localization';
import {
  AVAILABLE_AVATARS,
  MIN_PASSWORD_LENGTH,
  USERNAME_MAX,
  USERNAME_MIN,
  checkUsernameAvailable,
  mapAuthErrorKey,
  useAuth,
  validateUsernameFormat,
  type AuthErrorKey,
  type AvatarId,
} from '../../modules/auth';
import type { BiomeKey } from '../../game/battlefield';
import type { RegionProgressMap } from '../../modules/save';
import { soundFX } from '../../game/audio';
import { PixelSpritePortrait } from '../components/PixelSpritePortrait';
import { CloudSavePanel } from '../components/CloudSavePanel';

type AuthTab = 'signin' | 'register' | 'reset';

interface AccountViewProps {
  onContinueAsGuest: () => void;
  activeBiome: BiomeKey;
  formation: string[];
  regionProgress: RegionProgressMap;
}

export function AccountView({
  onContinueAsGuest,
  activeBiome,
  formation,
  regionProgress,
}: AccountViewProps) {
  const { dict, locale, setLocale, locales, formatDate, formatNumber } = useI18n();
  const {
    authReady,
    user,
    profile,
    loading,
    register,
    login,
    logout,
    sendVerificationEmail,
    refreshVerification,
    requestPasswordReset,
    saveLanguage,
    saveAvatar,
    changeUsername,
    setGuestMode,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [username, setUsername] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('hero_lyra_crimson');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLocale>(locale);
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameCheck, setUsernameCheck] = useState<'idle' | 'available' | 'taken'>('idle');

  const [editUsername, setEditUsername] = useState('');
  const [editUsernameCheck, setEditUsernameCheck] = useState<'idle' | 'available' | 'taken'>('idle');
  const [checkingEditUsername, setCheckingEditUsername] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<AuthErrorKey | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const clearFeedback = () => {
    setErrorKey(null);
    setNotice(null);
  };

  const handleCheckRegisterUsername = async () => {
    soundFX.playUiClick();
    clearFeedback();
    if (!validateUsernameFormat(username)) {
      setUsernameCheck('taken');
      setErrorKey('usernameInvalid');
      return;
    }
    setCheckingUsername(true);
    try {
      const ok = await checkUsernameAvailable(username);
      setUsernameCheck(ok ? 'available' : 'taken');
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
      setUsernameCheck('idle');
    } finally {
      setCheckingUsername(false);
    }
  };

  const handleCheckEditUsername = async () => {
    if (!profile) return;
    soundFX.playUiClick();
    clearFeedback();
    const candidate = editUsername.trim();
    if (!validateUsernameFormat(candidate)) {
      setEditUsernameCheck('taken');
      setErrorKey('usernameInvalid');
      return;
    }
    if (candidate.toLowerCase() === profile.usernameLower) {
      setEditUsernameCheck('available');
      return;
    }
    setCheckingEditUsername(true);
    try {
      const ok = await checkUsernameAvailable(candidate);
      setEditUsernameCheck(ok ? 'available' : 'taken');
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
      setEditUsernameCheck('idle');
    } finally {
      setCheckingEditUsername(false);
    }
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await login(email, password);
      setPassword('');
      setNotice(dict.auth.signedInNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    soundFX.playUiClick();
    clearFeedback();

    if (!validateUsernameFormat(username)) {
      setErrorKey('usernameInvalid');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setErrorKey('weakPassword');
      return;
    }
    if (password !== confirmPassword) {
      setErrorKey('passwordMismatch');
      return;
    }

    setBusy(true);
    try {
      await register({
        email,
        password,
        username,
        language: preferredLanguage,
        avatarId,
      });
      setLocale(preferredLanguage);
      setPassword('');
      setConfirmPassword('');
      setUsernameCheck('idle');
      setNotice(dict.auth.registeredSuccessNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: FormEvent) => {
    e.preventDefault();
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setNotice(dict.auth.resetSentNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await logout();
      setNotice(dict.auth.signedOutNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSendVerification = async () => {
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await sendVerificationEmail();
      setNotice(dict.auth.verificationSentNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      const verified = await refreshVerification();
      setNotice(
        verified ? dict.auth.verificationConfirmedNotice : dict.auth.verificationPendingNotice,
      );
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleProfileResetEmail = async () => {
    if (!profile?.email) return;
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await requestPasswordReset(profile.email);
      setNotice(dict.auth.resetSentNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleProfileLanguageChange = async (nextLocale: SupportedLocale) => {
    soundFX.playUiClick();
    clearFeedback();
    setLocale(nextLocale);
    setBusy(true);
    try {
      await saveLanguage(nextLocale);
      setNotice(dict.auth.profileUpdatedNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleProfileAvatarChange = async (nextAvatar: AvatarId) => {
    soundFX.playUiClick();
    clearFeedback();
    setBusy(true);
    try {
      await saveAvatar(nextAvatar);
      setNotice(dict.auth.profileUpdatedNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    soundFX.playUiClick();
    clearFeedback();
    const candidate = editUsername.trim();
    if (!validateUsernameFormat(candidate)) {
      setErrorKey('usernameInvalid');
      return;
    }
    setBusy(true);
    try {
      await changeUsername(candidate);
      setEditUsername('');
      setEditUsernameCheck('idle');
      setNotice(dict.auth.usernameUpdatedNotice);
    } catch (err) {
      setErrorKey(mapAuthErrorKey(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCopyPlayerId = async () => {
    if (!profile) return;
    soundFX.playUiClick();
    try {
      await navigator.clipboard.writeText(profile.uid);
      setNotice(dict.auth.copiedNotice);
    } catch {
      // Clipboard API unavailable in restricted iframe
    }
  };

  const isWorking = loading || busy;

  if (!authReady) {
    return (
      <div className="mx-auto max-w-3xl pixel-panel p-6 text-center text-sm text-[#b9add0]">
        {dict.auth.working}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-[#2f2250] pb-4">
        <h2
          className="text-xl sm:text-2xl tracking-wide text-[#f1ecf9]"
          style={{ fontFamily: 'var(--font-pixel)' }}
        >
          {dict.auth.heading}
        </h2>
        <p className="mt-2 text-sm text-[#b9add0]">{dict.auth.subtitle}</p>
      </header>

      {/* Feedback banners */}
      {errorKey && (
        <div
          role="alert"
          className="border-2 border-[#e03a5a] bg-[#2a0c18] p-4 space-y-2 text-sm text-[#fecdd3]"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f87171]" />
            <span>{dict.auth.errors[errorKey]}</span>
          </div>
          {errorKey === 'providerDisabled' && (
            <div className="border-t border-[#5a1c31] pt-2 text-xs text-[#fde68a]">
              <div className="font-semibold">{dict.auth.providerHelpTitle}</div>
              <p className="mt-0.5 text-[#f5d0d8]">{dict.auth.providerHelpBody}</p>
            </div>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 border-2 border-[#38bdf8] bg-[#0f1f33] p-4 text-sm text-[#e0f2fe]"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#38bdf8]" />
          <span>{notice}</span>
        </div>
      )}

      {/* SIGNED-IN VIEW */}
      {user && profile ? (
        <div className="space-y-5">
          {/* Identity Summary Card */}
          <section className="pixel-frame-ornate p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-[#2f2250] pb-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden border-2 border-[#f5c451] bg-[#150e27] flex items-center justify-center">
                <PixelSpritePortrait
                  characterId={profile.avatarId}
                  ariaLabel={dict.heroes.roster[profile.avatarId]?.name ?? profile.avatarId}
                  className="h-full w-full [&_img]:h-20 [&_img]:w-20 [&_img]:border-0"
                />
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className="text-base sm:text-lg text-[#f1ecf9] truncate"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {profile.username}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] border-2 ${
                      profile.emailVerified
                        ? 'border-[#22c55e] bg-[#0a291a] text-[#86efac]'
                        : 'border-[#f5c451] bg-[#2a1f0a] text-[#fde68a]'
                    }`}
                    style={{ fontFamily: 'var(--font-pixel)' }}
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
                </div>
                <div className="text-xs text-[#b9add0] break-all">{profile.email}</div>
                <div className="text-[11px] font-mono tabular-nums text-[#f5c451]">
                  {dict.auth.commanderLevelLabel}: {formatNumber(profile.commanderLevel)} ·{' '}
                  {dict.auth.progressLabel}: {profile.stage}-{profile.wave}
                </div>
              </div>
            </div>

            {!profile.emailVerified && (
              <div className="border-2 border-[#f5c451] bg-[#231908] p-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#fde68a] leading-relaxed">
                  {dict.auth.unverifiedBannerBody}
                </p>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={handleSendVerification}
                    className="pixel-btn-secondary px-3 py-1.5 text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{dict.auth.sendVerification}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isWorking}
                    onClick={handleRefreshVerification}
                    className="pixel-btn-primary px-3 py-1.5 text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{dict.auth.refreshVerification}</span>
                  </button>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="border border-[#2f2250] bg-[#150e27] p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <dt className="text-[#82739d]">{dict.auth.playerIdLabel}</dt>
                  <dd className="mt-1 font-mono text-[11px] text-[#38bdf8] truncate">
                    {profile.uid}
                  </dd>
                </div>
                <button
                  type="button"
                  onClick={handleCopyPlayerId}
                  className="pixel-btn-secondary px-2 py-1 text-[10px] flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  <span>{dict.auth.copyPlayerId}</span>
                </button>
              </div>
              <div className="border border-[#2f2250] bg-[#150e27] p-3">
                <dt className="text-[#82739d]">{dict.auth.registeredAtLabel}</dt>
                <dd className="mt-1 font-mono text-[11px] text-[#f1ecf9]">
                  {profile.createdAt
                    ? formatDate(profile.createdAt, { dateStyle: 'medium' })
                    : '—'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Profile Settings */}
          <section className="pixel-panel p-5 space-y-5">
            <h3
              className="text-sm text-[#f1ecf9] border-b border-[#2f2250] pb-2"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.auth.profileSectionTitle}
            </h3>

            {/* Rename Username */}
            <form onSubmit={handleRenameSubmit} className="space-y-2">
              <label className="block text-xs font-medium text-[#b9add0]" htmlFor="edit-username">
                {dict.auth.usernameLabel}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="edit-username"
                  type="text"
                  value={editUsername}
                  minLength={USERNAME_MIN}
                  maxLength={USERNAME_MAX}
                  onChange={(e) => {
                    setEditUsername(e.target.value);
                    setEditUsernameCheck('idle');
                  }}
                  placeholder={profile.username}
                  className="flex-1 border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={checkingEditUsername || !editUsername.trim()}
                  onClick={handleCheckEditUsername}
                  className="pixel-btn-secondary px-3 py-2 text-xs cursor-pointer disabled:opacity-50"
                >
                  {checkingEditUsername ? dict.auth.checking : dict.auth.checkUsername}
                </button>
                <button
                  type="submit"
                  disabled={isWorking || !editUsername.trim()}
                  className="pixel-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                >
                  {dict.auth.changeUsername}
                </button>
              </div>
              <div className="text-[11px] text-[#82739d]">
                {editUsernameCheck === 'available' ? (
                  <span className="text-[#86efac]">{dict.auth.usernameAvailable}</span>
                ) : editUsernameCheck === 'taken' ? (
                  <span className="text-[#fca5a5]">{dict.auth.usernameUnavailable}</span>
                ) : (
                  dict.auth.usernameHint
                )}
              </div>
            </form>

            {/* Avatar Picker */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#b9add0]">{dict.auth.avatarLabel}</div>
              <div className="grid grid-cols-5 gap-2">
                {AVAILABLE_AVATARS.map((id) => {
                  const selected = profile.avatarId === id;
                  const heroName = dict.heroes.roster[id]?.name ?? id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={isWorking}
                      onClick={() => handleProfileAvatarChange(id)}
                      title={heroName}
                      className={`p-1 border-2 bg-[#150e27] flex flex-col items-center gap-1 cursor-pointer transition-colors disabled:opacity-60 ${
                        selected
                          ? 'border-[#f472b6] bg-[#241942]'
                          : 'border-[#2f2250] hover:border-[#9b5de5]'
                      }`}
                    >
                      <PixelSpritePortrait
                        characterId={id}
                        ariaLabel={heroName}
                        className="h-12 w-12 [&_img]:h-12 [&_img]:w-12 [&_img]:border-0"
                      />
                      <span className="text-[9px] text-[#b9add0] truncate w-full text-center">
                        {heroName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preferred Language */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2 border-t border-[#2f2250]">
              <div>
                <div className="text-xs font-medium text-[#f1ecf9]">{dict.auth.languageLabel}</div>
                <div className="text-[11px] text-[#82739d]">{dict.account.languageSavedAccount}</div>
              </div>
              <select
                value={locale}
                disabled={isWorking}
                onChange={(e) => handleProfileLanguageChange(e.target.value as SupportedLocale)}
                className="border-2 border-[#4e3882] bg-[#0f0a1d] px-3 py-2 text-xs text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none cursor-pointer"
              >
                {locales.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Email & Recovery + Logout */}
          <section className="pixel-panel p-5 space-y-4">
            <h3
              className="text-sm text-[#f1ecf9] border-b border-[#2f2250] pb-2"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.auth.securitySectionTitle}
            </h3>
            <p className="text-xs text-[#82739d]">{dict.auth.sessionPersistentNote}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isWorking}
                onClick={handleProfileResetEmail}
                className="pixel-btn-secondary px-4 py-2 text-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{dict.auth.sendResetFromProfile}</span>
              </button>

              <button
                type="button"
                disabled={isWorking}
                onClick={handleLogout}
                className="border-2 border-[#e03a5a] bg-[#2a0c18] hover:bg-[#3f1224] px-4 py-2 text-xs text-[#fecdd3] flex items-center gap-2 cursor-pointer disabled:opacity-50"
                style={{ fontFamily: 'var(--font-pixel)' }}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{dict.auth.logout}</span>
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* GUEST / UNAUTHENTICATED VIEW */
        <div className="space-y-5">
          {/* Guest Notice Card */}
          <div className="border-2 border-[#4e3882] bg-[#150e27] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f5c451]">
                <Info className="w-4 h-4 shrink-0" />
                <span>{dict.auth.guestNoticeTitle}</span>
              </div>
              <p className="text-xs text-[#b9add0] leading-relaxed">{dict.auth.guestNoticeBody}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundFX.playUiClick();
                setGuestMode(true);
                onContinueAsGuest();
              }}
              className="pixel-btn-secondary px-3.5 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: 'var(--font-pixel)' }}
            >
              {dict.auth.continueAsGuest}
            </button>
          </div>

          {/* Auth Tabs */}
          <div className="pixel-panel overflow-hidden">
            <div className="grid grid-cols-3 border-b-2 border-[#2f2250] bg-[#0f0a1d]">
              {(
                [
                  { id: 'signin', label: dict.auth.tabSignIn },
                  { id: 'register', label: dict.auth.tabRegister },
                  { id: 'reset', label: dict.auth.tabReset },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      soundFX.playUiClick();
                      clearFeedback();
                      setTab(item.id);
                    }}
                    className={`px-3 py-3 text-[11px] sm:text-xs text-center border-b-2 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#241942] border-[#f472b6] text-white'
                        : 'border-transparent text-[#b9add0] hover:text-white'
                    }`}
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {tab === 'signin' && (
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="signin-email">
                      {dict.auth.emailLabel}
                    </label>
                    <input
                      id="signin-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="signin-password">
                      {dict.auth.passwordLabel}
                    </label>
                    <input
                      id="signin-password"
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isWorking}
                    className="w-full pixel-btn-primary py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isWorking ? dict.auth.working : dict.auth.submitSignIn}</span>
                  </button>
                </form>
              )}

              {tab === 'register' && (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="reg-username">
                      {dict.auth.usernameLabel}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="reg-username"
                        type="text"
                        required
                        minLength={USERNAME_MIN}
                        maxLength={USERNAME_MAX}
                        autoComplete="username"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          setUsernameCheck('idle');
                        }}
                        className="flex-1 border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={checkingUsername || !username.trim()}
                        onClick={handleCheckRegisterUsername}
                        className="pixel-btn-secondary px-3 py-2 text-xs shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {checkingUsername ? dict.auth.checking : dict.auth.checkUsername}
                      </button>
                    </div>
                    <div className="text-[11px] text-[#82739d]">
                      {usernameCheck === 'available' ? (
                        <span className="text-[#86efac]">{dict.auth.usernameAvailable}</span>
                      ) : usernameCheck === 'taken' ? (
                        <span className="text-[#fca5a5]">{dict.auth.usernameUnavailable}</span>
                      ) : (
                        dict.auth.usernameHint
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="reg-email">
                      {dict.auth.emailLabel}
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs text-[#b9add0]" htmlFor="reg-password">
                        {dict.auth.passwordLabel}
                      </label>
                      <input
                        id="reg-password"
                        type="password"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs text-[#b9add0]" htmlFor="reg-confirm">
                        {dict.auth.confirmPasswordLabel}
                      </label>
                      <input
                        id="reg-confirm"
                        type="password"
                        required
                        minLength={MIN_PASSWORD_LENGTH}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs text-[#b9add0]">{dict.auth.avatarLabel}</div>
                    <div className="grid grid-cols-5 gap-2">
                      {AVAILABLE_AVATARS.map((id) => {
                        const selected = avatarId === id;
                        const heroName = dict.heroes.roster[id]?.name ?? id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => {
                              soundFX.playUiClick();
                              setAvatarId(id);
                            }}
                            title={heroName}
                            className={`p-1 border-2 bg-[#150e27] flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#f472b6] bg-[#241942]'
                                : 'border-[#2f2250] hover:border-[#9b5de5]'
                            }`}
                          >
                            <PixelSpritePortrait
                              characterId={id}
                              ariaLabel={heroName}
                              className="h-11 w-11 [&_img]:h-11 [&_img]:w-11 [&_img]:border-0"
                            />
                            <span className="text-[9px] text-[#b9add0] truncate w-full text-center">
                              {heroName}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="reg-lang">
                      {dict.auth.languageLabel}
                    </label>
                    <select
                      id="reg-lang"
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value as SupportedLocale)}
                      className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                    >
                      {locales.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isWorking}
                    className="w-full pixel-btn-primary py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{isWorking ? dict.auth.working : dict.auth.submitRegister}</span>
                  </button>
                </form>
              )}

              {tab === 'reset' && (
                <form onSubmit={handleReset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#b9add0]" htmlFor="reset-email">
                      {dict.auth.emailLabel}
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full border-2 border-[#2f2250] bg-[#0f0a1d] px-3 py-2 text-sm text-[#f1ecf9] focus:border-[#f472b6] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isWorking}
                    className="w-full pixel-btn-primary py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    style={{ fontFamily: 'var(--font-pixel)' }}
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>{isWorking ? dict.auth.working : dict.auth.submitReset}</span>
                  </button>
                </form>
              )}

              <p className="border-t border-[#2f2250] pt-3 text-[11px] text-[#82739d]">
                {dict.auth.emailPasswordOnlyNote} {dict.auth.sessionPersistentNote}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stage 08 Cloud Save & Recovery Panel */}
      <CloudSavePanel
        activeBiome={activeBiome}
        formation={formation}
        regionProgress={regionProgress}
      />
    </div>
  );
}
