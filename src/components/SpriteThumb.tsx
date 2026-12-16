import { useEffect, useRef } from 'react';
import { drawPlantSprite, drawZombieSprite } from '../game/renderer';
import { EnemyId, PlantId } from '../game/types';
import { ALL_ENEMIES_DB } from '../game/zombiesData';

export function PlantThumb({
  plantId,
  size = 44,
}: {
  plantId: PlantId;
  size?: number;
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
    drawPlantSprite(ctx, plantId, size / 2, size / 2 + 3, size / 58, {
      time: 0.3,
      armed: true,
      hidden: false,
      grown: true,
    });
  }, [plantId, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}

export function ZombieThumb({
  enemyId,
  size = 44,
}: {
  enemyId: EnemyId;
  size?: number;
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
    const def = ALL_ENEMIES_DB[enemyId];
    const isBoss = Boolean(def?.isZomboss || enemyId === 'zomboss_mecha');
    const isGarg = Boolean(def?.isGargantuar);
    const thumbScale = isBoss ? size / 148 : isGarg ? size / 96 : size / 70;
    const thumbY = isBoss ? size / 2 + size * 0.14 : size / 2 + size * 0.12;
    drawZombieSprite(ctx, enemyId, size / 2 + 1, thumbY, thumbScale, {
      time: 0.4,
      hasArmor: (def?.armorHp ?? 0) > 0,
      armorRatio: 1,
      hasShield: Boolean(def?.shieldHp),
      shieldRatio: 1,
      hasPole: enemyId === 'polevaulter',
    });
  }, [enemyId, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className="shrink-0 pointer-events-none"
      aria-hidden="true"
    />
  );
}
