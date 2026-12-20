import { useEffect, useRef } from 'react';
import type { ForgeSection } from '../../modules/forge/types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface RuneParticle {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

interface PixelBlacksmithCanvasProps {
  activeSection: ForgeSection;
  isForging: boolean;
  strikeNonce: number;
  completionStatus: 'idle' | 'success' | 'error';
  forgeLevel: number;
  reducedMotion?: boolean;
  ariaLabel: string;
}

const VIRTUAL_W = 160;
const VIRTUAL_H = 68;

export function PixelBlacksmithCanvas({
  activeSection,
  isForging,
  strikeNonce,
  completionStatus,
  forgeLevel,
  reducedMotion = false,
  ariaLabel,
}: PixelBlacksmithCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strikeTimerRef = useRef(0);
  const completionFlashRef = useRef(0);
  const activeSectionRef = useRef<ForgeSection>(activeSection);
  const isForgingRef = useRef(isForging);
  const forgeLevelRef = useRef(forgeLevel);
  const sparksRef = useRef<Spark[]>([]);
  const runesRef = useRef<RuneParticle[]>([]);

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    isForgingRef.current = isForging;
  }, [isForging]);

  useEffect(() => {
    forgeLevelRef.current = forgeLevel;
  }, [forgeLevel]);

  // Burst sparks & runes on new hammer completion
  useEffect(() => {
    if (strikeNonce <= 0) return;
    strikeTimerRef.current = 28;
    if (completionStatus === 'success') {
      completionFlashRef.current = 26;
      const magic =
        activeSectionRef.current === 'awaken' || activeSectionRef.current === 'attributes'
          ? '#c084fc'
          : activeSectionRef.current === 'fuse'
            ? '#38bdf8'
            : '#facc15';

      for (let i = 0; i < 24; i++) {
        const angle = -Math.PI + Math.random() * Math.PI;
        const speed = 0.7 + Math.random() * 1.9;
        sparksRef.current.push({
          x: 92 + (Math.random() - 0.5) * 6,
          y: 42,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.5,
          life: 0,
          maxLife: 20 + Math.floor(Math.random() * 24),
          color: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#fb923c' : magic,
        });
      }
      for (let i = 0; i < 8; i++) {
        runesRef.current.push({
          x: 84 + Math.random() * 18,
          y: 42 - Math.random() * 6,
          vy: -0.25 - Math.random() * 0.25,
          life: 0,
          maxLife: 34 + Math.floor(Math.random() * 16),
          color: i % 2 === 0 ? '#c084fc' : '#38bdf8',
        });
      }
    }
  }, [strikeNonce, completionStatus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const drawFrame = () => {
      tick += 1;
      const forgingFast = isForgingRef.current || strikeTimerRef.current > 0;
      if (strikeTimerRef.current > 0) strikeTimerRef.current -= 1;
      if (completionFlashRef.current > 0) completionFlashRef.current -= 1;

      // Sky / gothic cavern stone backdrop
      px(0, 0, VIRTUAL_W, VIRTUAL_H, '#0d0914');
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 10; col++) {
          const bx = col * 16 + (row % 2 === 0 ? 0 : 8);
          const by = row * 11;
          px(bx, by, 14, 9, (col + row) % 2 === 0 ? '#140e20' : '#181126');
        }
      }
      // Stone floor & ember carpet
      px(0, 56, VIRTUAL_W, 12, '#1f162b');
      px(0, 56, VIRTUAL_W, 1, '#3b294d');

      // Ambient forge glow radius
      const pulse = Math.sin(tick * 0.14) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(249, 115, 22, ${0.09 + pulse * 0.06})`;
      ctx.fillRect(6, 16, 46, 40);

      // Stone forge furnace (left)
      px(8, 22, 34, 34, '#241a31');
      px(10, 20, 30, 3, '#382a4a');
      px(14, 8, 20, 14, '#1b1326'); // chimney
      px(12, 6, 24, 2, '#4b3863');
      // Hearth opening
      px(14, 34, 22, 18, '#09060c');
      // Glowing coals
      px(15, 48, 20, 4, '#b91c1c');
      px(17, 47, 16, 2, '#f97316');

      // Animated pixel flames
      const flamePhase = reducedMotion ? 0 : Math.floor(tick / 4) % 4;
      const flameHeights = [9, 12, 10, 13];
      for (let i = 0; i < 4; i++) {
        const fh = flameHeights[(flamePhase + i) % 4] + (forgingFast ? 3 : 0);
        const fx = 16 + i * 5;
        px(fx, 48 - fh, 4, fh, '#ef4444');
        px(fx + 1, 48 - Math.max(3, fh - 3), 2, Math.max(3, fh - 3), '#fb923c');
        px(fx + 1, 46, 2, 2, '#fef08a');
      }

      // Arcane Forge Pedestal (right background showing mastery/magic aura)
      px(130, 28, 20, 28, '#1a1228');
      px(128, 26, 24, 3, '#4c1d95');
      const magicColor =
        activeSectionRef.current === 'awaken'
          ? '#facc15'
          : activeSectionRef.current === 'fuse'
            ? '#38bdf8'
            : activeSectionRef.current === 'dismantle'
              ? '#fb7185'
              : '#c084fc';
      const crystalY = 18 + (reducedMotion ? 0 : Math.round(Math.sin(tick * 0.1) * 1.5));
      px(137, crystalY, 6, 7, magicColor);
      px(138, crystalY + 1, 4, 4, '#fdf4ff');
      // Mastery star pips above crystal
      const pips = Math.min(5, forgeLevelRef.current);
      for (let p = 0; p < pips; p++) {
        px(131 + p * 4, 13, 2, 2, '#facc15');
      }

      // Blacksmith character (center, between furnace & anvil)
      const hammerCycle = reducedMotion ? 0 : (tick * (forgingFast ? 0.42 : 0.12)) % (Math.PI * 2);
      const hammerStrike = Math.sin(hammerCycle) > 0.72;
      const bodyBob = hammerStrike ? 1 : 0;

      // Legs & boots
      px(62, 46, 4, 10, '#1e1b4b');
      px(69, 46, 4, 10, '#1e1b4b');
      px(61, 53, 5, 3, '#451a03');
      px(69, 53, 5, 3, '#451a03');

      // Torso + leather apron
      px(60, 32 + bodyBob, 14, 15, '#3b2f4a');
      px(62, 34 + bodyBob, 10, 13, '#78350f');
      px(62, 33 + bodyBob, 10, 2, '#d97706'); // brass trim

      // Head + gothic helm & glowing ember visor
      px(62, 21 + bodyBob, 10, 11, '#4c1d95');
      px(61, 23 + bodyBob, 12, 8, '#312e81');
      px(64, 25 + bodyBob, 7, 3, '#0f0a17');
      px(68, 26 + bodyBob, 3, 1, '#fb923c'); // visor eye glow
      px(64, 19 + bodyBob, 6, 2, '#c084fc'); // crest

      // Anvil (foreground center-right)
      px(84, 52, 20, 4, '#27272a');
      px(87, 47, 14, 5, '#3f3f46');
      px(82, 42, 24, 5, '#52525b');
      px(80, 43, 4, 3, '#71717a'); // horn
      px(105, 42, 5, 3, '#71717a'); // heel
      px(84, 42, 20, 1, '#a1a1aa'); // polished top highlight

      // Glowing red-hot metal billet on the anvil!
      const metalColor =
        activeSectionRef.current === 'awaken' || activeSectionRef.current === 'attributes'
          ? pulse > 0.5
            ? '#e879f9'
            : '#c084fc'
          : pulse > 0.5
            ? '#fb923c'
            : '#facc15';
      px(88, 40, 11, 2, metalColor);
      px(90, 39, 7, 1, '#fef08a');

      // Blacksmith arm & heavy hammer swinging onto the anvil
      if (hammerStrike) {
        // Hammer slamming down onto glowing metal
        px(73, 35, 11, 3, '#9a3412'); // outstretched arm
        px(79, 34, 12, 2, '#92400e'); // hammer haft
        px(89, 34, 6, 6, '#e4e4e7'); // hammer head striking metal
        px(90, 34, 4, 2, '#ffffff');
      } else {
        // Hammer raised back ready to strike
        px(68, 29 + bodyBob, 5, 6, '#9a3412');
        px(63, 18 + bodyBob, 2, 13, '#92400e');
        px(59, 13 + bodyBob, 9, 5, '#d4d4d8');
        px(60, 13 + bodyBob, 7, 2, '#ffffff');
      }

      // Emit ambient sparks on strike & from hearth
      if (!reducedMotion) {
        if (hammerStrike && tick % 2 === 0) {
          for (let i = 0; i < (forgingFast ? 5 : 2); i++) {
            sparksRef.current.push({
              x: 92,
              y: 40,
              vx: (Math.random() - 0.35) * 1.8,
              vy: -0.6 - Math.random() * 1.2,
              life: 0,
              maxLife: 14 + Math.floor(Math.random() * 16),
              color: i % 2 === 0 ? '#fef08a' : '#fb923c',
            });
          }
        }
        if (tick % 6 === 0) {
          sparksRef.current.push({
            x: 18 + Math.random() * 14,
            y: 44,
            vx: (Math.random() - 0.5) * 0.35,
            vy: -0.45 - Math.random() * 0.4,
            life: 0,
            maxLife: 22 + Math.floor(Math.random() * 18),
            color: Math.random() > 0.4 ? '#fb923c' : '#fde047',
          });
        }

        // Ambient runes during magical operations (awaken / fuse / attributes)
        if (
          (activeSectionRef.current === 'awaken' ||
            activeSectionRef.current === 'fuse' ||
            activeSectionRef.current === 'attributes') &&
          tick % 11 === 0
        ) {
          runesRef.current.push({
            x: 86 + Math.random() * 16,
            y: 40,
            vy: -0.25,
            life: 0,
            maxLife: 28,
            color: magicColor,
          });
        }

        // Update & draw sparks
        const nextSparks: Spark[] = [];
        for (const s of sparksRef.current) {
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.06; // gravity
          if (s.y > 55) {
            s.y = 55;
            s.vy *= -0.35;
          }
          s.life += 1;
          if (s.life < s.maxLife) {
            nextSparks.push(s);
            px(s.x, s.y, 1, 1, s.color);
          }
        }
        sparksRef.current = nextSparks;

        // Update & draw floating runes
        const nextRunes: RuneParticle[] = [];
        for (const r of runesRef.current) {
          r.y += r.vy;
          r.life += 1;
          if (r.life < r.maxLife) {
            nextRunes.push(r);
            px(r.x, r.y, 2, 2, r.color);
          }
        }
        runesRef.current = nextRunes;
      }

      // Completion aura flash around anvil
      if (completionFlashRef.current > 0) {
        const alpha = (completionFlashRef.current / 26) * 0.45;
        ctx.fillStyle = `rgba(250, 204, 21, ${alpha.toFixed(2)})`;
        ctx.fillRect(78, 30, 30, 18);
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      width={VIRTUAL_W}
      height={VIRTUAL_H}
      aria-label={ariaLabel}
      className="h-full w-full block [image-rendering:pixelated]"
    />
  );
}
