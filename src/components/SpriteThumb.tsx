import { useEffect, useRef } from 'react';
import { drawAnyPlantSprite, drawAnyZombieSprite } from '../game/renderCache';
import { EnemyId, PlantId } from '../game/types';
import { resolveEnemyDef } from '../game/workshopData';

export function PlantThumb({
  plantId,
  size = 44,
  animated = false,
  popKey = 0,
  staggerIndex = 0,
}: {
  plantId: PlantId;
  size?: number;
  animated?: boolean;
  popKey?: number;
  staggerIndex?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    drawAnyPlantSprite(ctx, plantId, size / 2, size / 2 + 3, size / 58, {
      time: 0.3 + (staggerIndex % 7) * 0.25,
      armed: true,
      hidden: false,
      grown: true,
    });
  }, [plantId, size, staggerIndex]);

  const delayMs = (staggerIndex % 8) * 180;

  return (
    <span
      key={popKey > 0 ? `pop-${popKey}` : 'idle'}
      className={`inline-flex shrink-0 pointer-events-none ${
        popKey > 0 ? 'animate-sprite-pop' : animated ? 'animate-sprite-idle' : ''
      }`}
      style={animated && popKey === 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="shrink-0"
      />
    </span>
  );
}

export function ZombieThumb({
  enemyId,
  size = 44,
  animated = false,
  popKey = 0,
  staggerIndex = 0,
}: {
  enemyId: EnemyId;
  size?: number;
  animated?: boolean;
  popKey?: number;
  staggerIndex?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const def = resolveEnemyDef(enemyId);
    const isBoss = Boolean(def?.isZomboss || enemyId === 'zomboss_mecha');
    const isGarg = Boolean(def?.isGargantuar);
    const thumbScale = isBoss ? size / 148 : isGarg ? size / 96 : size / 70;
    const thumbY = isBoss ? size / 2 + size * 0.14 : size / 2 + size * 0.12;
    drawAnyZombieSprite(ctx, enemyId, size / 2 + 1, thumbY, thumbScale, {
      time: 0.4 + (staggerIndex % 7) * 0.25,
      hasArmor: (def?.armorHp ?? 0) > 0,
      armorRatio: 1,
      hasShield: Boolean(def?.shieldHp),
      shieldRatio: 1,
      hasPole: enemyId === 'polevaulter',
    });
  }, [enemyId, size, staggerIndex]);

  const delayMs = (staggerIndex % 8) * 180;

  return (
    <span
      key={popKey > 0 ? `pop-${popKey}` : 'idle'}
      className={`inline-flex shrink-0 pointer-events-none ${
        popKey > 0 ? 'animate-sprite-pop' : animated ? 'animate-sprite-idle' : ''
      }`}
      style={animated && popKey === 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        style={{ width: size, height: size }}
        className="shrink-0"
      />
    </span>
  );
}
