import { useState } from 'react';
import { characterAnimationRegistry } from '../../game/registry';

interface PixelSpritePortraitProps {
  characterId?: string;
  spriteKey?: string;
  scale?: number;
  className?: string;
  ariaLabel: string;
}

/**
 * Displays a character's portrait directly from /assets/characters/{characterId}/portrait.png
 * so replacing the PNG on disk immediately updates the UI without code changes.
 */
export function PixelSpritePortrait({
  characterId,
  className = '',
  ariaLabel,
}: PixelSpritePortraitProps) {
  const [failed, setFailed] = useState(false);

  const portraitUrl = characterId
    ? characterAnimationRegistry.get(characterId)?.portrait ??
      characterAnimationRegistry.getDefaultPortraitUrl(characterId)
    : '';

  if (!portraitUrl || failed) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className={`flex h-28 w-28 items-center justify-center border-2 border-[#4e3882] bg-[#150e27] text-xs font-mono text-[#b9add0] ${className}`}
      >
        {ariaLabel.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <div className={`flex items-end justify-center ${className}`}>
      <img
        src={portraitUrl}
        alt={ariaLabel}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="pixelated h-32 w-auto max-w-full object-contain border-2 border-[#4e3882]"
      />
    </div>
  );
}
