import { useEffect, useRef } from 'react';
import { gameEngine } from '../../game/engine';

interface GameContainerProps {
  scanlinesEnabled: boolean;
  className?: string;
}

/**
 * Isolated DOM mount point for the single Phaser 3 instance.
 * React never mutates Phaser's canvas directly; communication goes through gameEngine/EventBus.
 */
export function GameContainer({ scanlinesEnabled, className = '' }: GameContainerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    gameEngine.mount(el);
    return () => {
      gameEngine.destroy();
    };
  }, []);

  return (
    <div className={`relative overflow-hidden bg-[#090612] ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full flex items-center justify-center [&>canvas]:pixelated [&>canvas]:max-w-full [&>canvas]:max-h-full"
      />
      {scanlinesEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 crt-scanlines opacity-35"
        />
      )}
    </div>
  );
}
