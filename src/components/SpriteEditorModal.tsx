import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Circle,
  Crosshair,
  Eraser,
  FlipHorizontal2,
  Move,
  PaintBucket,
  Pencil,
  Pipette,
  Redo2,
  Slash,
  Square,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { PLANT_ORDER, PLANTS_DB } from '../game/plantsData';
import { drawPlantSprite } from '../game/renderPlants';
import { drawZombieSprite } from '../game/renderZombies';
import { ALL_ENEMIES_DB, SELECTABLE_ENEMY_ORDER } from '../game/zombiesData';
import type { EnemyId, PlantId } from '../game/types';
import {
  CustomProjectileConfig,
  ProjectileTrailFx,
  createDefaultCustomProjectile,
  getWorkshopSpriteDataUrl,
} from '../game/workshopData';

type ToolKind = 'pencil' | 'eraser' | 'fill' | 'eyedropper' | 'line' | 'rect' | 'circle' | 'hitbox_move';
type Resolution = 32 | 64 | 128;

const PALETTE_SWATCHES = [
  '#22c55e',
  '#15803d',
  '#84cc16',
  '#facc15',
  '#f97316',
  '#ef4444',
  '#ec4899',
  '#a855f7',
  '#6366f1',
  '#38bdf8',
  '#14b8a6',
  '#92400e',
  '#d6d3d1',
  '#57534e',
  '#ffffff',
  '#0f172a',
];

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
}

function rgbaToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

interface SpriteEditorModalProps {
  mode: 'plant' | 'zombie';
  initialDataUrl?: string;
  initialTab?: 'sprite' | 'projectile';
  initialProjectile?: CustomProjectileConfig;
  onSave: (dataUrl: string) => void;
  onSaveProjectile?: (proj: CustomProjectileConfig) => void;
  onClose: () => void;
}

export default function SpriteEditorModal({
  mode,
  initialDataUrl,
  initialTab = 'sprite',
  initialProjectile,
  onSave,
  onSaveProjectile,
  onClose,
}: SpriteEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'sprite' | 'projectile'>(
    onSaveProjectile ? initialTab : 'sprite',
  );
  const [resolution, setResolution] = useState<Resolution>(64);
  const [tool, setTool] = useState<ToolKind>('pencil');
  const [brushSize, setBrushSize] = useState<1 | 2 | 4>(2);
  const [color, setColor] = useState<string>(mode === 'plant' ? '#22c55e' : '#a855f7');
  const [symmetry, setSymmetry] = useState(false);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);
  const [templateTab, setTemplateTab] = useState<'plant' | 'zombie'>(mode);
  const [templateSearch, setTemplateSearch] = useState('');

  const [projCfg, setProjCfg] = useState<CustomProjectileConfig>(() =>
    createDefaultCustomProjectile(initialProjectile),
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const historyIdxRef = useRef(-1);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });

  // Stash separate dataUrls per tab so switching tabs never loses work
  const spriteDataUrlRef = useRef<string | undefined>(getWorkshopSpriteDataUrl(initialDataUrl) ?? initialDataUrl);
  const projDataUrlRef = useRef<string | undefined>(
    getWorkshopSpriteDataUrl(initialProjectile?.dataUrl) ?? initialProjectile?.dataUrl,
  );
  const loadedTabRef = useRef<'sprite' | 'projectile' | null>(null);

  const isDrawingRef = useRef(false);
  const isDraggingHitboxRef = useRef(false);
  const startPtRef = useRef<{ x: number; y: number } | null>(null);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const shapeSnapshotRef = useRef<ImageData | null>(null);

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: historyIdxRef.current > 0,
      canRedo: historyIdxRef.current < historyRef.current.length - 1,
    });
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const trimmed = historyRef.current.slice(0, historyIdxRef.current + 1);
    trimmed.push(snap);
    if (trimmed.length > 40) trimmed.shift();
    historyRef.current = trimmed;
    historyIdxRef.current = trimmed.length - 1;
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  const handleUndo = useCallback(() => {
    if (historyIdxRef.current <= 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current -= 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  const handleRedo = useCallback(() => {
    if (historyIdxRef.current >= historyRef.current.length - 1) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyIdxRef.current += 1;
    ctx.putImageData(historyRef.current[historyIdxRef.current], 0, 0);
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  const loadDataUrlOntoCanvas = useCallback(
    (srcUrl: string | undefined, targetRes: Resolution, drawDefaultProjectile: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = targetRes;
      canvas.height = targetRes;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, targetRes, targetRes);

      if (srcUrl && srcUrl.startsWith('data:image/')) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, targetRes, targetRes);
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(img, 0, 0, targetRes, targetRes);
          historyRef.current = [ctx.getImageData(0, 0, targetRes, targetRes)];
          historyIdxRef.current = 0;
          syncHistoryMeta();
        };
        img.src = srcUrl;
      } else {
        if (drawDefaultProjectile) {
          // Starter orb so projectile editor isn't blank on first open
          const cx = targetRes / 2;
          const cy = targetRes / 2;
          const r = targetRes * 0.24;
          const grd = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.15, cx, cy, r);
          grd.addColorStop(0, '#ecfccb');
          grd.addColorStop(0.55, '#4ade80');
          grd.addColorStop(1, '#15803d');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#052e16';
          ctx.lineWidth = Math.max(1, targetRes / 32);
          ctx.stroke();
        }
        historyRef.current = [ctx.getImageData(0, 0, targetRes, targetRes)];
        historyIdxRef.current = 0;
        syncHistoryMeta();
      }
    },
    [syncHistoryMeta],
  );

  // Initial mount load
  useEffect(() => {
    if (loadedTabRef.current !== null) return;
    loadedTabRef.current = activeTab;
    const src = activeTab === 'projectile' ? projDataUrlRef.current : spriteDataUrlRef.current;
    loadDataUrlOntoCanvas(src, resolution, activeTab === 'projectile');
  }, [activeTab, loadDataUrlOntoCanvas, resolution]);

  const switchEditorTab = (nextTab: 'sprite' | 'projectile') => {
    if (nextTab === activeTab) return;
    const canvas = canvasRef.current;
    if (canvas) {
      const currentUrl = canvas.toDataURL('image/png');
      if (activeTab === 'sprite') spriteDataUrlRef.current = currentUrl;
      else projDataUrlRef.current = currentUrl;
    }
    loadedTabRef.current = nextTab;
    setActiveTab(nextTab);
    if (nextTab === 'sprite' && tool === 'hitbox_move') {
      setTool('pencil');
    }
    const nextUrl = nextTab === 'projectile' ? projDataUrlRef.current : spriteDataUrlRef.current;
    loadDataUrlOntoCanvas(nextUrl, resolution, nextTab === 'projectile');
  };

  // Resize while preserving current artwork
  const handleChangeResolution = (nextRes: Resolution) => {
    if (nextRes === resolution) return;
    const canvas = canvasRef.current;
    if (!canvas) {
      setResolution(nextRes);
      return;
    }
    const backup = document.createElement('canvas');
    backup.width = canvas.width;
    backup.height = canvas.height;
    backup.getContext('2d')?.drawImage(canvas, 0, 0);

    setResolution(nextRes);
    requestAnimationFrame(() => {
      const target = canvasRef.current;
      const ctx = target?.getContext('2d');
      if (!target || !ctx) return;
      target.width = nextRes;
      target.height = nextRes;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, nextRes, nextRes);
      ctx.drawImage(backup, 0, 0, nextRes, nextRes);
      historyRef.current = [ctx.getImageData(0, 0, nextRes, nextRes)];
      historyIdxRef.current = 0;
      syncHistoryMeta();
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const getPixelCoords = (e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(resolution - 1, Math.floor(((e.clientX - rect.left) / rect.width) * resolution)));
    const y = Math.max(0, Math.min(resolution - 1, Math.floor(((e.clientY - rect.top) / rect.height) * resolution)));
    return { x, y };
  };

  const stampBrush = (ctx: CanvasRenderingContext2D, cx: number, cy: number, erase: boolean) => {
    const half = Math.floor(brushSize / 2);
    const apply = (px: number, py: number) => {
      if (erase) ctx.clearRect(px - half, py - half, brushSize, brushSize);
      else {
        ctx.fillStyle = color;
        ctx.fillRect(px - half, py - half, brushSize, brushSize);
      }
    };
    apply(cx, cy);
    if (symmetry) {
      apply(resolution - 1 - cx, cy);
    }
  };

  const drawBresenhamLine = (ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, erase: boolean) => {
    let cx = x0;
    let cy = y0;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    while (true) {
      stampBrush(ctx, cx, cy, erase);
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  };

  const floodFillAt = (ctx: CanvasRenderingContext2D, startX: number, startY: number) => {
    const img = ctx.getImageData(0, 0, resolution, resolution);
    const data = img.data;
    const [tr, tg, tb, ta] = hexToRgba(color);

    const runFill = (sx: number, sy: number) => {
      const idx0 = (sy * resolution + sx) * 4;
      const sr = data[idx0];
      const sg = data[idx0 + 1];
      const sb = data[idx0 + 2];
      const sa = data[idx0 + 3];
      if (sr === tr && sg === tg && sb === tb && sa === ta) return;

      const queue: number[] = [sx, sy];
      const visited = new Uint8Array(resolution * resolution);
      while (queue.length > 0) {
        const py = queue.pop()!;
        const px = queue.pop()!;
        if (px < 0 || py < 0 || px >= resolution || py >= resolution) continue;
        const pIdx = py * resolution + px;
        if (visited[pIdx]) continue;
        visited[pIdx] = 1;
        const dIdx = pIdx * 4;
        if (
          Math.abs(data[dIdx] - sr) > 12 ||
          Math.abs(data[dIdx + 1] - sg) > 12 ||
          Math.abs(data[dIdx + 2] - sb) > 12 ||
          Math.abs(data[dIdx + 3] - sa) > 12
        ) {
          continue;
        }
        data[dIdx] = tr;
        data[dIdx + 1] = tg;
        data[dIdx + 2] = tb;
        data[dIdx + 3] = ta;
        queue.push(px + 1, py, px - 1, py, px, py + 1, px, py - 1);
      }
    };

    runFill(startX, startY);
    if (symmetry) {
      runFill(resolution - 1 - startX, startY);
    }
    ctx.putImageData(img, 0, 0);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);

    if (tool === 'hitbox_move' && activeTab === 'projectile') {
      isDraggingHitboxRef.current = true;
      const rect = canvas.getBoundingClientRect();
      const ox = Math.max(-40, Math.min(40, Math.round((e.clientX - rect.left - rect.width / 2) / 4)));
      const oy = Math.max(-40, Math.min(40, Math.round((e.clientY - rect.top - rect.height / 2) / 4)));
      setProjCfg((p) => ({ ...p, enabled: true, hitboxOffsetX: ox, hitboxOffsetY: oy }));
      return;
    }

    const pt = getPixelCoords(e);

    if (tool === 'eyedropper') {
      const px = ctx.getImageData(pt.x, pt.y, 1, 1).data;
      if (px[3] > 10) setColor(rgbaToHex(px[0], px[1], px[2]));
      setTool('pencil');
      return;
    }

    if (tool === 'fill') {
      floodFillAt(ctx, pt.x, pt.y);
      pushHistory();
      return;
    }

    isDrawingRef.current = true;
    startPtRef.current = pt;
    lastPtRef.current = pt;
    if (tool === 'line' || tool === 'rect' || tool === 'circle') {
      shapeSnapshotRef.current = ctx.getImageData(0, 0, resolution, resolution);
    } else {
      stampBrush(ctx, pt.x, pt.y, tool === 'eraser');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isDraggingHitboxRef.current && activeTab === 'projectile') {
      const rect = canvas.getBoundingClientRect();
      const ox = Math.max(-40, Math.min(40, Math.round((e.clientX - rect.left - rect.width / 2) / 4)));
      const oy = Math.max(-40, Math.min(40, Math.round((e.clientY - rect.top - rect.height / 2) / 4)));
      setProjCfg((p) => ({ ...p, enabled: true, hitboxOffsetX: ox, hitboxOffsetY: oy }));
      return;
    }
    if (!isDrawingRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pt = getPixelCoords(e);

    if (tool === 'pencil' || tool === 'eraser') {
      const prev = lastPtRef.current ?? pt;
      drawBresenhamLine(ctx, prev.x, prev.y, pt.x, pt.y, tool === 'eraser');
      lastPtRef.current = pt;
      return;
    }

    if ((tool === 'line' || tool === 'rect' || tool === 'circle') && shapeSnapshotRef.current && startPtRef.current) {
      ctx.putImageData(shapeSnapshotRef.current, 0, 0);
      const s = startPtRef.current;
      if (tool === 'line') {
        drawBresenhamLine(ctx, s.x, s.y, pt.x, pt.y, false);
      } else if (tool === 'rect') {
        const minX = Math.min(s.x, pt.x);
        const maxX = Math.max(s.x, pt.x);
        const minY = Math.min(s.y, pt.y);
        const maxY = Math.max(s.y, pt.y);
        drawBresenhamLine(ctx, minX, minY, maxX, minY, false);
        drawBresenhamLine(ctx, minX, maxY, maxX, maxY, false);
        drawBresenhamLine(ctx, minX, minY, minX, maxY, false);
        drawBresenhamLine(ctx, maxX, minY, maxX, maxY, false);
      } else if (tool === 'circle') {
        const rx = Math.max(1, Math.abs(pt.x - s.x));
        const ry = Math.max(1, Math.abs(pt.y - s.y));
        const steps = Math.max(24, Math.ceil((rx + ry) * 3));
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const cx = Math.round(s.x + Math.cos(ang) * rx);
          const cy = Math.round(s.y + Math.sin(ang) * ry);
          if (cx >= 0 && cy >= 0 && cx < resolution && cy < resolution) {
            stampBrush(ctx, cx, cy, false);
          }
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isDraggingHitboxRef.current) {
      isDraggingHitboxRef.current = false;
      try {
        canvasRef.current?.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore release errors
      }
      return;
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    try {
      canvasRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }
    shapeSnapshotRef.current = null;
    pushHistory();
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, resolution, resolution);
    pushHistory();
  };

  const handleLoadTemplate = (kind: 'plant' | 'zombie', id: string) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, resolution, resolution);
    ctx.save();
    if (kind === 'plant') {
      drawPlantSprite(ctx, id as PlantId, resolution / 2, resolution * 0.54, resolution / 64, {
        time: 0.4,
        armed: true,
        grown: true,
      });
    } else {
      const def = ALL_ENEMIES_DB[id as EnemyId];
      const sc = def?.isZomboss ? resolution / 160 : def?.isGargantuar ? resolution / 108 : resolution / 78;
      drawZombieSprite(ctx, id as EnemyId, resolution / 2, resolution * 0.62, sc, {
        time: 0.4,
        hasArmor: (def?.armorHp ?? 0) > 0,
        armorRatio: 1,
        hasShield: Boolean(def?.shieldHp),
        shieldRatio: 1,
        hasPole: id === 'polevaulter',
      });
    }
    ctx.restore();
    setShowTemplatePicker(false);
    pushHistory();
  };

  const handleImportPng = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result || '');
      if (!url.startsWith('data:image/')) return;
      const img = new Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, resolution, resolution);
        const ratio = Math.min(resolution / img.width, resolution / img.height);
        const dw = img.width * ratio;
        const dh = img.height * ratio;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(img, (resolution - dw) / 2, (resolution - dh) / 2, dw, dh);
        pushHistory();
      };
      img.src = url;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const filteredTemplates =
    templateTab === 'plant'
      ? PLANT_ORDER.filter((id) =>
          (PLANTS_DB[id]?.name ?? id).toLowerCase().includes(templateSearch.toLowerCase()),
        ).slice(0, 48)
      : SELECTABLE_ENEMY_ORDER.filter((id) =>
          (ALL_ENEMIES_DB[id]?.name ?? id).toLowerCase().includes(templateSearch.toLowerCase()),
        ).slice(0, 48);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-amber-700/70 bg-gradient-to-b from-amber-950 via-stone-900 to-stone-950 text-amber-50 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-800/60 bg-amber-950/60 px-4 py-3">
          <div>
            <h2 className="font-display text-xl font-bold text-amber-200">
              Editor de Sprites de Crazy Dave (PC)
            </h2>
            <p className="text-xs text-amber-300/80">
              {activeTab === 'projectile'
                ? 'Dibuja o importa el proyectil custom y configura su hitbox real (visible en Modo Técnico F3/F4)'
                : 'Dibuja pixel-art o vector desde cero, carga plantillas o importa PNG transparente'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onSaveProjectile && (
              <div className="flex rounded-xl border border-amber-700/70 bg-stone-950/80 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => switchEditorTab('sprite')}
                  className={`rounded-lg px-3 py-1.5 font-bold transition ${
                    activeTab === 'sprite' ? 'bg-amber-500 text-stone-950' : 'text-amber-200 hover:bg-stone-800'
                  }`}
                >
                  Sprite Base
                </button>
                <button
                  type="button"
                  data-testid="sprite-editor-projectile-tab"
                  onClick={() => switchEditorTab('projectile')}
                  className={`flex items-center gap-1 rounded-lg px-3 py-1.5 font-bold transition ${
                    activeTab === 'projectile' ? 'bg-cyan-500 text-stone-950' : 'text-cyan-200 hover:bg-stone-800'
                  }`}
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  Editor de Proyectil
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={handleUndo}
              disabled={!historyMeta.canUndo}
              title="Deshacer (Ctrl+Z)"
              className="rounded-lg border border-amber-700/60 bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-stone-700 disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!historyMeta.canRedo}
              title="Rehacer (Ctrl+Y)"
              className="rounded-lg border border-amber-700/60 bg-stone-800 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-stone-700 disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-stone-700 bg-stone-800 p-1.5 text-stone-300 hover:bg-stone-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 md:grid-cols-[240px_1fr_270px]">
          {/* Left Tools */}
          <div className="space-y-3 rounded-xl border border-amber-800/50 bg-stone-900/70 p-3">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Herramientas</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'pencil', label: 'Lápiz', icon: Pencil },
                  { id: 'eraser', label: 'Borrador', icon: Eraser },
                  { id: 'fill', label: 'Relleno', icon: PaintBucket },
                  { id: 'eyedropper', label: 'Gotero', icon: Pipette },
                  { id: 'line', label: 'Línea', icon: Slash },
                  { id: 'rect', label: 'Rect', icon: Square },
                  { id: 'circle', label: 'Círculo', icon: Circle },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTool(id)}
                  title={label}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border py-2 text-[10px] font-semibold transition ${
                    tool === id
                      ? 'border-amber-400 bg-amber-600/30 text-amber-100'
                      : 'border-stone-700 bg-stone-800/80 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
              {activeTab === 'projectile' ? (
                <button
                  type="button"
                  onClick={() => setTool(tool === 'hitbox_move' ? 'pencil' : 'hitbox_move')}
                  title="Arrastrar hitbox sobre el lienzo"
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border py-2 text-[10px] font-semibold transition ${
                    tool === 'hitbox_move'
                      ? 'border-cyan-400 bg-cyan-600/35 text-cyan-100'
                      : 'border-stone-700 bg-stone-800/80 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <Move className="h-4 w-4" />
                  Hitbox
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSymmetry((s) => !s)}
                  title="Simetría horizontal"
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border py-2 text-[10px] font-semibold transition ${
                    symmetry
                      ? 'border-emerald-400 bg-emerald-600/30 text-emerald-100'
                      : 'border-stone-700 bg-stone-800/80 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                  Simetría
                </button>
              )}
            </div>

            <div>
              <div className="mb-1 text-xs font-bold text-amber-300">Grosor del pincel</div>
              <div className="flex gap-1.5">
                {([1, 2, 4] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setBrushSize(sz)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                      brushSize === sz
                        ? 'border-amber-400 bg-amber-600/30 text-amber-100'
                        : 'border-stone-700 bg-stone-800 text-stone-300'
                    }`}
                  >
                    {sz}px
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-xs font-bold text-amber-300">Resolución del lienzo</div>
              <div className="flex gap-1.5">
                {([32, 64, 128] as const).map((res) => (
                  <button
                    key={res}
                    type="button"
                    onClick={() => handleChangeResolution(res)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs font-bold ${
                      resolution === res
                        ? 'border-amber-400 bg-amber-600/30 text-amber-100'
                        : 'border-stone-700 bg-stone-800 text-stone-300'
                    }`}
                  >
                    {res}×{res}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              {activeTab === 'sprite' && (
                <button
                  type="button"
                  onClick={() => setShowTemplatePicker((v) => !v)}
                  className="w-full rounded-lg border border-amber-600/60 bg-amber-700/30 px-3 py-2 text-xs font-bold text-amber-100 hover:bg-amber-700/50"
                >
                  Cargar sprite existente como plantilla
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-600/60 bg-sky-700/30 px-3 py-2 text-xs font-bold text-sky-100 hover:bg-sky-700/50"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar imagen PNG
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/*"
                onChange={handleImportPng}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleClear}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-700/60 bg-rose-900/30 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-800/50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpiar lienzo
              </button>
            </div>
          </div>

          {/* Center Canvas + Live Projectile Hitbox Overlay */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-amber-800/50 bg-stone-950/70 p-4">
            <div
              className="relative overflow-hidden rounded-lg border-2 border-amber-600/70 shadow-xl"
              style={{
                width: 360,
                height: 360,
                backgroundImage:
                  'linear-gradient(45deg, #292524 25%, transparent 25%), linear-gradient(-45deg, #292524 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #292524 75%), linear-gradient(-45deg, transparent 75%, #292524 75%)',
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
                backgroundColor: '#1c1917',
              }}
            >
              {symmetry && activeTab === 'sprite' && (
                <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-emerald-400/60" />
              )}
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                style={{ width: 360, height: 360, imageRendering: 'pixelated' }}
                className={`touch-none ${tool === 'hitbox_move' ? 'cursor-move' : 'cursor-crosshair'}`}
              />
              {activeTab === 'projectile' && (
                <>
                  {/* Center reference crosshair */}
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/20" />
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/20" />
                  {/* Exact Hitbox Shape Preview (1 world px = 4 editor px) */}
                  {projCfg.hitboxShape === 'circle' ? (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute rounded-full border-2 border-dashed border-cyan-300 bg-cyan-400/15 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                      style={{
                        width: projCfg.hitboxRadius * 8,
                        height: projCfg.hitboxRadius * 8,
                        left: 180 + projCfg.hitboxOffsetX * 4 - projCfg.hitboxRadius * 4,
                        top: 180 + projCfg.hitboxOffsetY * 4 - projCfg.hitboxRadius * 4,
                      }}
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute border-2 border-dashed border-cyan-300 bg-cyan-400/15 shadow-[0_0_12px_rgba(34,211,238,0.45)]"
                      style={{
                        width: projCfg.hitboxWidth * 4,
                        height: projCfg.hitboxHeight * 4,
                        left: 180 + projCfg.hitboxOffsetX * 4 - projCfg.hitboxWidth * 2,
                        top: 180 + projCfg.hitboxOffsetY * 4 - projCfg.hitboxHeight * 2,
                      }}
                    />
                  )}
                </>
              )}
            </div>
            <p className="mt-2 text-xs text-amber-300/75">
              {activeTab === 'projectile'
                ? 'Contorno cian = Hitbox exacta en el juego (1 px motor = 4 px lienzo) • Ctrl+Z / Ctrl+Y'
                : `Lienzo ${resolution}×${resolution}px • Fondo transparente • Atajos: Ctrl+Z / Ctrl+Y`}
            </p>
          </div>

          {/* Right Color & Template / Projectile Hitbox Drawer */}
          <div className="space-y-3 rounded-xl border border-amber-800/50 bg-stone-900/70 p-3">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">Paleta de Color</div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-9 w-12 cursor-pointer rounded border border-amber-700 bg-transparent"
              />
              <span className="font-mono text-xs text-amber-100">{color.toUpperCase()}</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {PALETTE_SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => setColor(sw)}
                  style={{ backgroundColor: sw }}
                  className={`h-7 rounded border transition ${
                    color.toLowerCase() === sw.toLowerCase()
                      ? 'scale-105 border-2 border-amber-300 ring-2 ring-amber-400/50'
                      : 'border-stone-700'
                  }`}
                />
              ))}
            </div>

            {activeTab === 'projectile' && (
              <div className="space-y-2 rounded-xl border border-cyan-700/60 bg-cyan-950/35 p-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-cyan-300">Hitbox y Física</span>
                  <label className="flex cursor-pointer items-center gap-1 text-[11px] text-cyan-200">
                    <input
                      type="checkbox"
                      checked={projCfg.enabled}
                      onChange={(e) => setProjCfg((p) => ({ ...p, enabled: e.target.checked }))}
                      className="accent-cyan-400"
                    />
                    Activo
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProjCfg((p) => ({ ...p, enabled: true, hitboxShape: 'rect' }))}
                    className={`rounded-lg border py-1 font-bold ${
                      projCfg.hitboxShape === 'rect'
                        ? 'border-cyan-400 bg-cyan-600/35 text-cyan-50'
                        : 'border-stone-700 bg-stone-900 text-stone-300'
                    }`}
                  >
                    Rectángulo
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjCfg((p) => ({ ...p, enabled: true, hitboxShape: 'circle' }))}
                    className={`rounded-lg border py-1 font-bold ${
                      projCfg.hitboxShape === 'circle'
                        ? 'border-cyan-400 bg-cyan-600/35 text-cyan-50'
                        : 'border-stone-700 bg-stone-900 text-stone-300'
                    }`}
                  >
                    Círculo
                  </button>
                </div>

                <label className="block">
                  <span className="text-cyan-200">Offset X ({projCfg.hitboxOffsetX} px)</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={projCfg.hitboxOffsetX}
                    onChange={(e) =>
                      setProjCfg((p) => ({ ...p, enabled: true, hitboxOffsetX: Number(e.target.value) }))
                    }
                    className="w-full accent-cyan-400"
                  />
                </label>
                <label className="block">
                  <span className="text-cyan-200">Offset Y ({projCfg.hitboxOffsetY} px)</span>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={projCfg.hitboxOffsetY}
                    onChange={(e) =>
                      setProjCfg((p) => ({ ...p, enabled: true, hitboxOffsetY: Number(e.target.value) }))
                    }
                    className="w-full accent-cyan-400"
                  />
                </label>

                {projCfg.hitboxShape === 'circle' ? (
                  <label className="block">
                    <span className="text-cyan-200">Radio Hitbox ({projCfg.hitboxRadius} px)</span>
                    <input
                      type="range"
                      min={4}
                      max={54}
                      value={projCfg.hitboxRadius}
                      onChange={(e) =>
                        setProjCfg((p) => ({ ...p, enabled: true, hitboxRadius: Number(e.target.value) }))
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>
                ) : (
                  <>
                    <label className="block">
                      <span className="text-cyan-200">Ancho Hitbox ({projCfg.hitboxWidth} px)</span>
                      <input
                        type="range"
                        min={8}
                        max={96}
                        value={projCfg.hitboxWidth}
                        onChange={(e) =>
                          setProjCfg((p) => ({ ...p, enabled: true, hitboxWidth: Number(e.target.value) }))
                        }
                        className="w-full accent-cyan-400"
                      />
                    </label>
                    <label className="block">
                      <span className="text-cyan-200">Alto Hitbox ({projCfg.hitboxHeight} px)</span>
                      <input
                        type="range"
                        min={8}
                        max={96}
                        value={projCfg.hitboxHeight}
                        onChange={(e) =>
                          setProjCfg((p) => ({ ...p, enabled: true, hitboxHeight: Number(e.target.value) }))
                        }
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  </>
                )}

                <label className="block">
                  <span className="text-amber-200">Velocidad ({projCfg.speed} px/s)</span>
                  <input
                    type="range"
                    min={180}
                    max={950}
                    step={10}
                    value={projCfg.speed}
                    onChange={(e) => setProjCfg((p) => ({ ...p, speed: Number(e.target.value) }))}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-amber-200">Giro / Rotación ({projCfg.spinSpeed.toFixed(1)} rad/s)</span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={projCfg.spinSpeed}
                    onChange={(e) => setProjCfg((p) => ({ ...p, spinSpeed: Number(e.target.value) }))}
                    className="w-full accent-amber-400"
                  />
                </label>
                <label className="block">
                  <span className="text-amber-200">Estela del proyectil</span>
                  <select
                    value={projCfg.trail}
                    onChange={(e) =>
                      setProjCfg((p) => ({ ...p, trail: e.target.value as ProjectileTrailFx }))
                    }
                    className="mt-1 w-full rounded border border-stone-700 bg-stone-900 px-2 py-1 text-amber-100"
                  >
                    <option value="none">Ninguna</option>
                    <option value="fire">Fuego</option>
                    <option value="ice">Hielo</option>
                    <option value="stars">Estrellas</option>
                    <option value="poison">Veneno</option>
                    <option value="electric">Electricidad</option>
                  </select>
                </label>
              </div>
            )}

            {showTemplatePicker && activeTab === 'sprite' && (
              <div className="mt-3 space-y-2 rounded-lg border border-amber-700/60 bg-stone-950/80 p-2">
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setTemplateTab('plant')}
                    className={`flex-1 rounded py-1 text-[11px] font-bold ${
                      templateTab === 'plant' ? 'bg-emerald-700 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Plantas
                  </button>
                  <button
                    type="button"
                    onClick={() => setTemplateTab('zombie')}
                    className={`flex-1 rounded py-1 text-[11px] font-bold ${
                      templateTab === 'zombie' ? 'bg-purple-700 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    Zombis
                  </button>
                </div>
                <input
                  type="text"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                  placeholder="Buscar plantilla..."
                  className="w-full rounded border border-stone-700 bg-stone-900 px-2 py-1 text-xs text-amber-100"
                />
                <div className="grid max-h-40 grid-cols-2 gap-1 overflow-y-auto">
                  {filteredTemplates.map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => handleLoadTemplate(templateTab, tid)}
                      className="truncate rounded border border-stone-700 bg-stone-800 px-1.5 py-1 text-left text-[10px] text-amber-100 hover:border-amber-400"
                    >
                      {templateTab === 'plant'
                        ? PLANTS_DB[tid as PlantId]?.name ?? tid
                        : ALL_ENEMIES_DB[tid as EnemyId]?.name ?? tid}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-amber-800/60 bg-amber-950/60 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-700 bg-stone-800 px-4 py-2 text-sm font-semibold text-stone-200 hover:bg-stone-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="sprite-editor-save-btn"
            onClick={() => {
              const url = canvasRef.current?.toDataURL('image/png');
              if (!url) return;
              if (activeTab === 'projectile' && onSaveProjectile) {
                onSaveProjectile({
                  ...projCfg,
                  enabled: true,
                  dataUrl: url,
                });
              } else {
                onSave(url);
              }
            }}
            className={`rounded-xl px-5 py-2 text-sm font-bold text-white shadow-lg active:scale-95 ${
              activeTab === 'projectile'
                ? 'bg-cyan-600 hover:bg-cyan-500'
                : 'bg-emerald-600 hover:bg-emerald-500'
            }`}
          >
            {activeTab === 'projectile' ? 'Guardar Proyectil y Hitbox' : 'Guardar Sprite'}
          </button>
        </div>
      </div>
    </div>
  );
}
