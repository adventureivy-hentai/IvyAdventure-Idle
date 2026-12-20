import { useEffect, useRef, useState } from 'react';
import { getSpriteDefinitionForCharacter, renderSpriteFrameToCanvas } from '../../game/assets';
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
 * or renders frame 0 from procedural PixelSpriteBuilder definitions when no disk PNG is present.
 */
export function PixelSpritePortrait({
  characterId,
  className = '',
  ariaLabel,
}: PixelSpritePortraitProps) {
  const [failed, setFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const portraitUrl = characterId
    ? characterAnimationRegistry.get(characterId)?.portrait ??
      characterAnimationRegistry.getDefaultPortraitUrl(characterId)
    : '';

  const fallbackDef = characterId ? getSpriteDefinitionForCharacter(characterId) : undefined;

  useEffect(() => {
    setFailed(false);
  }, [characterId]);

  useEffect(() => {
    if (!failed && portraitUrl) return;
    const target = canvasRef.current;
    if (!target || !fallbackDef) return;
    const rendered = renderSpriteFrameToCanvas(fallbackDef, 0, 3);
    target.width = rendered.width;
    target.height = rendered.height;
    const ctx = target.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, target.width, target.height);
      ctx.drawImage(rendered, 0, 0);
    }
  }, [failed, portraitUrl, fallbackDef]);

  if (!portraitUrl || failed) {
    if (fallbackDef) {
      return (
        <div
          role="img"
          aria-label={ariaLabel}
          className={`flex h-24 w-24 items-center justify-center border-2 border-[#4e3882] bg-[#150e27] p-1 ${className}`}
        >
          <canvas
            ref={canvasRef}
            className="pixelated max-h-full max-w-full object-contain"
          />
        </div>
      );
    }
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
