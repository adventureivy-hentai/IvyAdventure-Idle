import {
  ALL_ANIMATION_STATES,
  computeSheetGrid,
  type AnimationStateKey,
  type CharacterAnimationConfig,
} from './CharacterAnimationRegistry';

export type ValidationSeverity = 'error' | 'warning' | 'info';

export interface ValidationIssue {
  readonly severity: ValidationSeverity;
  readonly code: string;
  readonly message: string;
  readonly state?: AnimationStateKey;
}

export interface AssetValidationReport {
  readonly characterId: string;
  readonly isValid: boolean;
  readonly sheetWidth: number;
  readonly sheetHeight: number;
  readonly cols: number;
  readonly rows: number;
  readonly totalFrames: number;
  readonly manifestExists: boolean;
  readonly sheetExists: boolean;
  readonly portraitExists: boolean;
  readonly issues: readonly ValidationIssue[];
}

export function validateCharacterConfig(
  config: CharacterAnimationConfig,
  sheetWidth: number,
  sheetHeight: number,
  availability: { manifestExists: boolean; sheetExists: boolean; portraitExists: boolean },
): AssetValidationReport {
  const issues: ValidationIssue[] = [];

  if (!availability.manifestExists) {
    issues.push({
      severity: 'warning',
      code: 'MANIFEST_MISSING',
      message: `manifest.json not found for "${config.id}"; using fallback registry configuration.`,
    });
  }

  if (!availability.sheetExists) {
    issues.push({
      severity: 'error',
      code: 'SHEET_MISSING',
      message: `Spritesheet missing at ${config.spriteSheet}.`,
    });
  }

  if (!availability.portraitExists) {
    issues.push({
      severity: 'warning',
      code: 'PORTRAIT_MISSING',
      message: `portrait.png not found for "${config.id}".`,
    });
  }

  if (config.frameWidth <= 0 || config.frameHeight <= 0) {
    issues.push({
      severity: 'error',
      code: 'INVALID_FRAME_SIZE',
      message: `Frame dimensions must be positive (got ${config.frameWidth}x${config.frameHeight}).`,
    });
  }

  const margin = config.margin ?? 0;
  const spacing = config.spacing ?? 0;
  if (margin < 0 || spacing < 0) {
    issues.push({
      severity: 'error',
      code: 'NEGATIVE_OFFSET',
      message: `Margin and spacing must be >= 0 (got margin=${margin}, spacing=${spacing}).`,
    });
  }

  const grid = computeSheetGrid(sheetWidth, sheetHeight, config);

  if (sheetWidth > 0 && sheetHeight > 0) {
    if (grid.totalFrames === 0) {
      issues.push({
        severity: 'error',
        code: 'SHEET_TOO_SMALL',
        message: `Image (${sheetWidth}x${sheetHeight}) cannot fit a single ${config.frameWidth}x${config.frameHeight} frame.`,
      });
    } else {
      const expectedW = margin * 2 + grid.cols * config.frameWidth + Math.max(0, grid.cols - 1) * spacing;
      const expectedH = margin * 2 + grid.rows * config.frameHeight + Math.max(0, grid.rows - 1) * spacing;
      if (expectedW !== sheetWidth || expectedH !== sheetHeight) {
        issues.push({
          severity: 'warning',
          code: 'REMAINDER_PIXELS',
          message: `Sheet (${sheetWidth}x${sheetHeight}) has unused remainder pixels outside the ${grid.cols}x${grid.rows} grid (${expectedW}x${expectedH}).`,
        });
      }
    }
  }

  for (const state of ALL_ANIMATION_STATES) {
    const def = config.animations[state];
    if (!def) {
      issues.push({
        severity: state === 'idle' ? 'error' : 'info',
        code: state === 'idle' ? 'MISSING_REQUIRED_IDLE' : 'OPTIONAL_ANIM_MISSING',
        state,
        message:
          state === 'idle'
            ? 'Required "idle" animation definition is missing.'
            : `Optional "${state}" animation omitted; fallback chain will be used.`,
      });
      continue;
    }

    if (def.frameCount <= 0) {
      issues.push({
        severity: 'error',
        code: 'INVALID_FRAME_COUNT',
        state,
        message: `"${state}" frameCount must be > 0 (got ${def.frameCount}).`,
      });
    }
    if (def.startFrame < 0) {
      issues.push({
        severity: 'error',
        code: 'NEGATIVE_START_FRAME',
        state,
        message: `"${state}" startFrame cannot be negative (got ${def.startFrame}).`,
      });
    }
    if (def.frameRate <= 0) {
      issues.push({
        severity: 'error',
        code: 'INVALID_FRAME_RATE',
        state,
        message: `"${state}" frameRate must be > 0 (got ${def.frameRate}).`,
      });
    }

    const endFrame = def.startFrame + def.frameCount - 1;
    if (grid.totalFrames > 0 && endFrame >= grid.totalFrames) {
      issues.push({
        severity: 'error',
        code: 'FRAME_OUT_OF_RANGE',
        state,
        message: `"${state}" expects frames ${def.startFrame}..${endFrame}, but sheet only has ${grid.totalFrames} frames (0..${grid.totalFrames - 1}).`,
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === 'error');
  return {
    characterId: config.id,
    isValid: !hasErrors,
    sheetWidth,
    sheetHeight,
    cols: grid.cols,
    rows: grid.rows,
    totalFrames: grid.totalFrames,
    manifestExists: availability.manifestExists,
    sheetExists: availability.sheetExists,
    portraitExists: availability.portraitExists,
    issues,
  };
}
