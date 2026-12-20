import type { SupportedLocale } from '../../shared/types';

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const USERNAME_REGEX = /^[a-zA-Z0-9_]+$/;
export const EMAIL_MAX_LENGTH = 160;
export const MIN_PASSWORD_LENGTH = 6;

export const AVAILABLE_AVATARS = [
  'hero_lilith_vampire',
  'hero_seraphine_priestess',
  'hero_ravenna_assassin',
  'hero_morgana_witch',
  'hero_valeria_knight',
  'hero_nyx_succubus',
  'hero_evelyn_huntress',
  'hero_celestia_empress',
  'hero_akasha_berserker',
  'hero_isabella_nun',
  'hero_lyra_crimson',
  'hero_kael_shadow',
  'hero_soren_gale',
  'hero_mira_thorn',
  'hero_vael_astral',
] as const;

export type AvatarId = (typeof AVAILABLE_AVATARS)[number];

export interface PlayerProfile {
  readonly uid: string;
  readonly username: string;
  readonly usernameLower: string;
  readonly email: string;
  readonly commanderLevel: number;
  readonly language: SupportedLocale;
  readonly avatarId: AvatarId;
  readonly stage: number;
  readonly wave: number;
  readonly emailVerified: boolean;
  readonly guildId?: string | null;
  readonly guildName?: string | null;
  readonly createdAt: Date | null;
  readonly updatedAt: Date | null;
}

export type AuthErrorKey =
  | 'invalidEmail'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidCredentials'
  | 'tooManyRequests'
  | 'networkError'
  | 'providerDisabled'
  | 'userDisabled'
  | 'usernameInvalid'
  | 'usernameTaken'
  | 'passwordMismatch'
  | 'requiresRecentLogin'
  | 'permissionDenied'
  | 'generic';

export interface RegisterPayload {
  email: string;
  password: string;
  username: string;
  language: SupportedLocale;
  avatarId: AvatarId;
}
