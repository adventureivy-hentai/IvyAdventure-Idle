export type AnimationStateKey =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'skill'
  | 'hurt'
  | 'death'
  | 'victory';

export const ALL_ANIMATION_STATES: readonly AnimationStateKey[] = [
  'idle',
  'walk',
  'attack',
  'skill',
  'hurt',
  'death',
  'victory',
];

export type CharacterCategory = 'hero' | 'monster' | 'boss' | 'pet';

export type SpriteAtlasFormat = 'spritesheet' | 'phaser_atlas_json' | 'aseprite_json';

export interface AnimationDefinition {
  startFrame: number;
  frameCount: number;
  frameRate: number;
  repeat: number;
  loop: boolean;
}

export interface CharacterAnimationsMap {
  idle: AnimationDefinition;
  walk?: AnimationDefinition;
  attack?: AnimationDefinition;
  skill?: AnimationDefinition;
  hurt?: AnimationDefinition;
  death?: AnimationDefinition;
  victory?: AnimationDefinition;
}

export interface CharacterAnimationConfig {
  id: string;
  name: string;
  category: CharacterCategory;
  format?: SpriteAtlasFormat;
  spriteSheet: string;
  atlasDataUrl?: string;
  portrait?: string;
  frameWidth: number;
  frameHeight: number;
  margin?: number;
  spacing?: number;
  scale: number;
  originX: number;
  originY: number;
  animations: CharacterAnimationsMap;
  temporary?: boolean;
  license?: string;
}

export interface ResolvedAnimationClip {
  readonly phaserKey: string;
  readonly requestedState: AnimationStateKey;
  readonly resolvedState: AnimationStateKey;
  readonly usedFallback: boolean;
  readonly definition: AnimationDefinition;
}

/** Deterministic fallback chain when an optional animation is missing. */
export const ANIMATION_FALLBACK_CHAIN: Record<AnimationStateKey, readonly AnimationStateKey[]> = {
  idle: ['idle'],
  walk: ['walk', 'idle'],
  attack: ['attack', 'idle'],
  skill: ['skill', 'attack', 'idle'],
  hurt: ['hurt', 'idle'],
  death: ['death', 'hurt', 'idle'],
  victory: ['victory', 'idle'],
};

export function getCharacterAnimationKey(characterId: string, state: AnimationStateKey): string {
  return `anim:${characterId}:${state}`;
}

export function getCharacterTextureKey(characterId: string): string {
  return `tex:${characterId}`;
}

/**
 * Computes how many frames fit inside an image given frame dimensions, margin, and spacing.
 */
export function computeSheetGrid(
  imageWidth: number,
  imageHeight: number,
  config: Pick<CharacterAnimationConfig, 'frameWidth' | 'frameHeight' | 'margin' | 'spacing'>,
): { cols: number; rows: number; totalFrames: number } {
  const margin = Math.max(0, config.margin ?? 0);
  const spacing = Math.max(0, config.spacing ?? 0);
  const fw = config.frameWidth;
  const fh = config.frameHeight;

  if (fw <= 0 || fh <= 0 || imageWidth <= margin * 2 || imageHeight <= margin * 2) {
    return { cols: 0, rows: 0, totalFrames: 0 };
  }

  const usableW = imageWidth - margin * 2;
  const usableH = imageHeight - margin * 2;
  const cols = Math.floor((usableW + spacing) / (fw + spacing));
  const rows = Math.floor((usableH + spacing) / (fh + spacing));
  return {
    cols: Math.max(0, cols),
    rows: Math.max(0, rows),
    totalFrames: Math.max(0, cols * rows),
  };
}

/**
 * Universal Spritesheet & Animation Registry.
 * Decouples character visual art from combat logic, stats, ownership, and progression.
 */
class CharacterAnimationRegistryImpl {
  private readonly configs = new Map<string, CharacterAnimationConfig>();
  private readonly registeredAnimKeys = new Set<string>();
  private readonly loadedAssetUrls = new Map<string, string>();
  private readonly versionMap = new Map<string, number>();

  public register(config: CharacterAnimationConfig): void {
    this.configs.set(config.id, {
      ...config,
      format: config.format ?? 'spritesheet',
      margin: config.margin ?? 0,
      spacing: config.spacing ?? 0,
    });
  }

  public registerMany(configs: readonly CharacterAnimationConfig[]): void {
    for (const cfg of configs) {
      this.register(cfg);
    }
  }

  public get(id: string): CharacterAnimationConfig | undefined {
    return this.configs.get(id);
  }

  public getAll(): readonly CharacterAnimationConfig[] {
    return Array.from(this.configs.values());
  }

  public getByCategory(category: CharacterCategory): readonly CharacterAnimationConfig[] {
    return this.getAll().filter((c) => c.category === category);
  }

  public getManifestUrl(id: string): string {
    return `/assets/characters/${id}/manifest.json`;
  }

  public getDefaultSheetUrl(id: string): string {
    return `/assets/characters/${id}/spritesheet.png`;
  }

  public getDefaultPortraitUrl(id: string): string {
    return `/assets/characters/${id}/portrait.png`;
  }

  public getAssetVersion(id: string): number {
    return this.versionMap.get(id) ?? 0;
  }

  public bumpAssetVersion(id: string): number {
    const next = this.getAssetVersion(id) + 1;
    this.versionMap.set(id, next);
    return next;
  }

  /**
   * Resolves a requested state using the fallback chain so missing optional
   * animations never break playback.
   */
  public resolveAnimation(id: string, requestedState: AnimationStateKey): ResolvedAnimationClip | null {
    const cfg = this.configs.get(id);
    if (!cfg) return null;

    const chain = ANIMATION_FALLBACK_CHAIN[requestedState];
    for (const candidate of chain) {
      const def = cfg.animations[candidate];
      if (def && def.frameCount > 0 && def.frameRate > 0) {
        return {
          phaserKey: getCharacterAnimationKey(id, candidate),
          requestedState,
          resolvedState: candidate,
          usedFallback: candidate !== requestedState,
          definition: def,
        };
      }
    }
    return null;
  }

  /**
   * Loads a character's manifest.json from /assets/characters/{id}/manifest.json.
   * Preserves fallback config if manifest is missing or malformed.
   */
  public async loadManifestFromDisk(id: string, cacheBust = false): Promise<CharacterAnimationConfig | null> {
    const suffix = cacheBust ? `?v=${Date.now()}` : '';
    const url = `${this.getManifestUrl(id)}${suffix}`;
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const manifest = (await res.json()) as CharacterAnimationConfig;
      if (!manifest || !manifest.id || !manifest.frameWidth || !manifest.frameHeight) {
        return null;
      }
      this.register(manifest);
      return this.get(id) ?? null;
    } catch {
      return null;
    }
  }

  /**
   * Checks whether an asset URL actually exists without crashing gameplay.
   */
  public async checkAssetExists(url: string): Promise<boolean> {
    if (url.startsWith('blob:') || url.startsWith('data:')) return true;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      return res.ok;
    } catch {
      return false;
    }
  }

  /**
   * Registers a loaded HTMLImageElement / HTMLCanvasElement into Phaser TextureManager
   * using the character's exact frame dimensions, margin, and spacing.
   * Safely replaces previous texture when reloading art.
   */
  public registerTextureInPhaser(
    textures: Phaser.Textures.TextureManager,
    config: CharacterAnimationConfig,
    source: HTMLImageElement | HTMLCanvasElement,
    sourceUrl?: string,
  ): string {
    const key = getCharacterTextureKey(config.id);
    if (textures.exists(key)) {
      textures.remove(key);
    }
    textures.addSpriteSheet(key, source as HTMLImageElement, {
      frameWidth: config.frameWidth,
      frameHeight: config.frameHeight,
      margin: config.margin ?? 0,
      spacing: config.spacing ?? 0,
    });
    if (sourceUrl) {
      this.loadedAssetUrls.set(config.id, sourceUrl);
    }
    return key;
  }

  /**
   * Registers all valid animations for a character in Phaser.
   * Prevents duplicate animation keys and skips out-of-range states safely.
   */
  public registerAnimationsInPhaser(
    anims: Phaser.Animations.AnimationManager,
    textures: Phaser.Textures.TextureManager,
    characterId: string,
    overwrite = false,
  ): string[] {
    const cfg = this.configs.get(characterId);
    const texKey = getCharacterTextureKey(characterId);
    if (!cfg || !textures.exists(texKey)) return [];

    const texture = textures.get(texKey);
    const maxFrameIndex = Math.max(0, texture.frameTotal - 1);
    const created: string[] = [];

    for (const state of ALL_ANIMATION_STATES) {
      const def = cfg.animations[state];
      if (!def || def.frameCount <= 0 || def.frameRate <= 0) continue;

      const animKey = getCharacterAnimationKey(characterId, state);

      if (anims.exists(animKey)) {
        if (!overwrite) continue;
        anims.remove(animKey);
        this.registeredAnimKeys.delete(animKey);
      }

      const start = Math.max(0, def.startFrame);
      const end = Math.min(maxFrameIndex - 1, start + def.frameCount - 1);
      if (start > end) continue;

      anims.create({
        key: animKey,
        frames: anims.generateFrameNumbers(texKey, { start, end }),
        frameRate: def.frameRate,
        repeat: def.loop ? -1 : def.repeat,
      });

      this.registeredAnimKeys.add(animKey);
      created.push(animKey);
    }

    return created;
  }

  public getRegisteredAnimationKeys(): readonly string[] {
    return Array.from(this.registeredAnimKeys);
  }

  public getLoadedUrl(characterId: string): string | undefined {
    return this.loadedAssetUrls.get(characterId);
  }

  public clearPhaserAnimationTracking(): void {
    this.registeredAnimKeys.clear();
  }
}

export const characterAnimationRegistry = new CharacterAnimationRegistryImpl();
