import { SAVE_KEY, loadAndMigrateSave, saveGameData } from './storage';
import { SaveData } from './types';

export const SETTINGS_KEY = 'pvz_v2026_settings_v1';

export type AppLanguage = 'es' | 'en' | 'pt' | 'fr';
export type VisualQuality = 'ultra' | 'standard' | 'performance';

export interface AppSettings {
  language: AppLanguage;
  musicVolume: number; // 0..100
  sfxVolume: number; // 0..100
  quality: VisualQuality;
  screenShake: boolean;
  showHealthAndDamage: boolean;
  debugMode: boolean;
  defaultSpeed: 1 | 1.5;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'es',
  musicVolume: 55,
  sfxVolume: 80,
  quality: 'ultra',
  screenShake: true,
  showHealthAndDamage: true,
  debugMode: false,
  defaultSpeed: 1,
};

function clampVolume(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function sanitizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const obj = raw as Record<string, unknown>;
  const lang = obj.language;
  const quality = obj.quality;
  const speed = obj.defaultSpeed;

  return {
    language: lang === 'es' || lang === 'en' || lang === 'pt' || lang === 'fr' ? lang : DEFAULT_SETTINGS.language,
    musicVolume: clampVolume(obj.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(obj.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    quality:
      quality === 'ultra' || quality === 'standard' || quality === 'performance'
        ? quality
        : DEFAULT_SETTINGS.quality,
    screenShake: typeof obj.screenShake === 'boolean' ? obj.screenShake : DEFAULT_SETTINGS.screenShake,
    showHealthAndDamage:
      typeof obj.showHealthAndDamage === 'boolean'
        ? obj.showHealthAndDamage
        : DEFAULT_SETTINGS.showHealthAndDamage,
    debugMode: typeof obj.debugMode === 'boolean' ? obj.debugMode : DEFAULT_SETTINGS.debugMode,
    defaultSpeed: speed === 1.5 ? 1.5 : 1,
  };
}

export function loadSettings(): AppSettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

export function getQualityDpr(quality: VisualQuality): number {
  if (typeof window === 'undefined') return 1;
  const deviceDpr = window.devicePixelRatio || 1;
  if (quality === 'ultra') return Math.min(2, Math.max(1.5, deviceDpr));
  if (quality === 'standard') return Math.min(1.25, deviceDpr);
  return 1;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveCode(save: SaveData): string {
  const payload = JSON.stringify({
    app: 'pvz_v2026',
    save,
  });
  return `PVZ26:${utf8ToBase64(payload)}`;
}

export function exportSaveJson(save: SaveData): string {
  return JSON.stringify(
    {
      app: 'pvz_v2026',
      key: SAVE_KEY,
      exportedAt: new Date().toISOString(),
      save,
    },
    null,
    2,
  );
}

export function downloadSaveBackup(save: SaveData): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const json = exportSaveJson(save);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${SAVE_KEY}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function importSaveCode(
  code: string,
): { ok: true; save: SaveData } | { ok: false; reason: 'empty' | 'invalid' } {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };

  try {
    let jsonText: string;
    if (trimmed.startsWith('{')) {
      jsonText = trimmed;
    } else {
      const rawB64 = trimmed.startsWith('PVZ26:') ? trimmed.slice(6) : trimmed;
      jsonText = base64ToUtf8(rawB64);
    }
    const parsed = JSON.parse(jsonText) as Record<string, unknown>;
    const candidate =
      parsed && typeof parsed === 'object' && parsed.app === 'pvz_v2026' && parsed.save && typeof parsed.save === 'object'
        ? (parsed.save as Record<string, unknown>)
        : parsed;

    if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.unlockedPlants)) {
      return { ok: false, reason: 'invalid' };
    }

    const prevRaw = typeof localStorage !== 'undefined' ? localStorage.getItem(SAVE_KEY) : null;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SAVE_KEY, JSON.stringify(candidate));
    }
    const migrated = loadAndMigrateSave();
    saveGameData(migrated);
    if (typeof localStorage !== 'undefined' && !migrated) {
      if (prevRaw) localStorage.setItem(SAVE_KEY, prevRaw);
    }
    return { ok: true, save: migrated };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
