import React, { useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Download,
  Globe,
  GraduationCap,
  RotateCcw,
  Sliders,
  Smartphone,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { LANGUAGE_LABELS, useI18n } from '../game/i18n';
import {
  AppLanguage,
  AppSettings,
  VisualQuality,
  downloadSaveBackup,
  exportSaveCode,
  importSaveCode,
} from '../game/settings';
import { SaveData } from '../game/types';

interface SettingsModalProps {
  save: SaveData;
  settings: AppSettings;
  isStandalone: boolean;
  canPromptInstall: boolean;
  onInstallApp: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onToggleMute: () => void;
  onToggleUnlockAll: () => void;
  onImportSave: (nextSave: SaveData) => void;
  onResetSave: () => void;
  onReplayTutorial?: () => void;
  onClose: () => void;
}

const LANGUAGES: AppLanguage[] = ['es', 'en', 'pt', 'fr'];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  save,
  settings,
  isStandalone,
  canPromptInstall,
  onInstallApp,
  onUpdateSettings,
  onToggleMute,
  onToggleUnlockAll,
  onImportSave,
  onResetSave,
  onReplayTutorial,
  onClose,
}) => {
  const { t } = useI18n();
  const [importInput, setImportInput] = useState('');
  const [transferMsg, setTransferMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [exportedPreview, setExportedPreview] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCopySave = async () => {
    const code = exportSaveCode(save);
    setExportedPreview(code);
    try {
      await navigator.clipboard?.writeText(code);
      setTransferMsg({ kind: 'ok', text: t('settingsCopiedOk') });
    } catch {
      setTransferMsg({ kind: 'ok', text: t('settingsCopiedOk') });
    }
  };

  const handleLoadSave = () => {
    const res = importSaveCode(importInput);
    if (!res.ok) {
      setTransferMsg({
        kind: 'err',
        text: res.reason === 'empty' ? t('settingsEmptyCode') : t('settingsInvalidCode'),
      });
      return;
    }
    onImportSave(res.save);
    setImportInput('');
    setTransferMsg({ kind: 'ok', text: t('settingsLoadedOk') });
  };

  return (
    <div
      data-testid="settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-stone-700 bg-stone-900 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 bg-stone-950/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-xl font-bold text-white">{t('settingsTitle')}</h2>
          </div>
          <button
            type="button"
            data-testid="close-settings-btn"
            onClick={onClose}
            aria-label={t('close')}
            className="rounded-lg bg-stone-800 p-1.5 text-stone-300 hover:bg-stone-700 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Language */}
          <section className="rounded-xl border border-stone-800 bg-stone-950/60 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
              <Globe className="h-4 w-4" />
              <span>{t('settingsLangTitle')}</span>
            </div>
            <p className="mt-0.5 text-xs text-stone-400">{t('settingsLangDesc')}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LANGUAGES.map((lang) => {
                const active = settings.language === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    data-testid={`lang-btn-${lang}`}
                    onClick={() => onUpdateSettings({ language: lang })}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'border-emerald-400 bg-emerald-600 text-white shadow'
                        : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {LANGUAGE_LABELS[lang]}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Audio */}
          <section className="rounded-xl border border-stone-800 bg-stone-950/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                {save.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                <span>{t('settingsAudioSection')}</span>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  save.muted ? 'bg-rose-700 text-white' : 'bg-emerald-700 text-white'
                }`}
              >
                {t('settingsQuickMute')}: {save.muted ? t('muted') : t('active')}
              </button>
            </div>

            <div>
              <div className="flex justify-between text-xs text-stone-300">
                <span>{t('settingsMusicVol')}</span>
                <span className="font-mono-nums font-bold text-emerald-300">{settings.musicVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.musicVolume}
                data-testid="music-volume-slider"
                onChange={(e) => {
                  const musicVolume = Number(e.target.value);
                  onUpdateSettings({ musicVolume });
                  soundEngine.setVolumes(musicVolume, settings.sfxVolume);
                }}
                className="mt-1 w-full accent-emerald-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-stone-300">
                <span>{t('settingsSfxVol')}</span>
                <span className="font-mono-nums font-bold text-amber-300">{settings.sfxVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={settings.sfxVolume}
                data-testid="sfx-volume-slider"
                onChange={(e) => {
                  const sfxVolume = Number(e.target.value);
                  onUpdateSettings({ sfxVolume });
                  soundEngine.setVolumes(settings.musicVolume, sfxVolume);
                }}
                onPointerUp={() => soundEngine.playTestSfx()}
                onKeyUp={() => soundEngine.playTestSfx()}
                className="mt-1 w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </section>

          {/* Graphics */}
          <section className="rounded-xl border border-stone-800 bg-stone-950/60 p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-sky-300">
              <Sparkles className="h-4 w-4" />
              <span>{t('settingsGraphicsSection')}</span>
            </div>

            <div>
              <div className="text-xs font-medium text-stone-300 mb-2">{t('settingsQuality')}</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(
                  [
                    ['ultra', t('settingsQualityUltra')],
                    ['standard', t('settingsQualityStandard')],
                    ['performance', t('settingsQualityPerf')],
                  ] as [VisualQuality, string][]
                ).map(([q, label]) => (
                  <button
                    key={q}
                    type="button"
                    data-testid={`quality-btn-${q}`}
                    onClick={() => onUpdateSettings({ quality: q })}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                      settings.quality === q
                        ? 'border-sky-400 bg-sky-600 text-white'
                        : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <div className="text-xs font-semibold text-white">{t('settingsScreenShake')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsScreenShakeDesc')}</div>
              </div>
              <button
                type="button"
                data-testid="toggle-shake-btn"
                onClick={() => onUpdateSettings({ screenShake: !settings.screenShake })}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  settings.screenShake ? 'bg-emerald-600 text-white' : 'bg-stone-700 text-stone-300'
                }`}
              >
                {settings.screenShake ? t('on') : t('off')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">{t('settingsDamageInd')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsDamageIndDesc')}</div>
              </div>
              <button
                type="button"
                data-testid="toggle-damage-ind-btn"
                onClick={() => onUpdateSettings({ showHealthAndDamage: !settings.showHealthAndDamage })}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  settings.showHealthAndDamage ? 'bg-emerald-600 text-white' : 'bg-stone-700 text-stone-300'
                }`}
              >
                {settings.showHealthAndDamage ? t('on') : t('off')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-stone-800/80 pt-2.5">
              <div>
                <div className="text-xs font-semibold text-white">{t('settingsDebugMode')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsDebugModeDesc')}</div>
              </div>
              <button
                type="button"
                data-testid="toggle-debug-mode-btn"
                onClick={() => onUpdateSettings({ debugMode: !settings.debugMode })}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  settings.debugMode ? 'bg-cyan-600 text-white' : 'bg-stone-700 text-stone-300'
                }`}
              >
                {settings.debugMode ? t('on') : t('off')}
              </button>
            </div>
          </section>

          {/* Gameplay & Transfer */}
          <section className="rounded-xl border border-stone-800 bg-stone-950/60 p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-semibold text-white">{t('settingsDefaultSpeed')}</div>
              <div className="flex gap-2">
                {([1, 1.5] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    data-testid={`speed-btn-${spd}`}
                    onClick={() => onUpdateSettings({ defaultSpeed: spd })}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      settings.defaultSpeed === spd
                        ? 'border-emerald-400 bg-emerald-600 text-white'
                        : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {spd === 1 ? t('settingsSpeedNormal') : t('settingsSpeedFast')}
                  </button>
                ))}
              </div>
            </div>

            {!isStandalone ? (
              <div className="flex items-center justify-between gap-3 border-t border-stone-800 pt-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <Smartphone className="h-4 w-4" />
                  <span>{t('pwaBannerTitle')}</span>
                </div>
                <button
                  type="button"
                  data-testid="settings-install-app-btn"
                  data-install-ready={canPromptInstall ? 'true' : 'false'}
                  onClick={onInstallApp}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t('installAppBtn')}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 border-t border-stone-800 pt-3 text-xs font-medium text-emerald-300">
                <Smartphone className="h-4 w-4" />
                <span>{t('pwaInstalledNotice')}</span>
              </div>
            )}

            <div className="border-t border-stone-800 pt-3 space-y-2.5">
              <div>
                <div className="text-xs font-bold text-amber-300">{t('settingsTransferTitle')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsTransferDesc')}</div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="copy-save-btn"
                  onClick={handleCopySave}
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-950/60 hover:bg-amber-900/70 px-3 py-1.5 text-xs font-bold text-amber-200 cursor-pointer"
                >
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  {t('settingsCopySave')}
                </button>
                <button
                  type="button"
                  data-testid="settings-download-json-btn"
                  onClick={() => {
                    downloadSaveBackup(save);
                    setTransferMsg({ kind: 'ok', text: 'Respaldo .json descargado.' });
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/60 hover:bg-sky-900/70 px-3 py-1.5 text-xs font-bold text-sky-200 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar .JSON
                </button>
              </div>
              {exportedPreview && (
                <textarea
                  readOnly
                  value={exportedPreview}
                  rows={2}
                  data-testid="exported-save-code"
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 font-mono text-[11px] text-stone-300"
                />
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={importInput}
                  data-testid="import-save-input"
                  onChange={(e) => setImportInput(e.target.value)}
                  placeholder={t('settingsCodePlaceholder')}
                  className="flex-1 rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 font-mono text-xs text-stone-200 placeholder:text-stone-500"
                />
                <button
                  type="button"
                  data-testid="load-save-btn"
                  onClick={handleLoadSave}
                  className="flex items-center gap-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t('settingsLoadSave')}
                </button>
              </div>
              {transferMsg && (
                <div
                  data-testid="transfer-status-msg"
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    transferMsg.kind === 'ok' ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {transferMsg.kind === 'ok' && <Check className="h-3.5 w-3.5" />}
                  <span>{transferMsg.text}</span>
                </div>
              )}
            </div>

            <div className="border-t border-stone-800 pt-3 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-white">{t('settingsSandboxTitle')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsSandboxDesc')}</div>
              </div>
              <button
                type="button"
                onClick={onToggleUnlockAll}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  save.sandboxUnlockAll ? 'bg-amber-600 text-stone-950' : 'bg-stone-700 text-stone-200'
                }`}
              >
                {save.sandboxUnlockAll ? t('on') : t('off')}
              </button>
            </div>

            {onReplayTutorial && (
              <div className="flex items-center justify-between gap-3 border-t border-stone-800 pt-3">
                <div>
                  <div className="text-xs font-semibold text-amber-300">Tutorial Interactivo (3 Niveles)</div>
                  <div className="text-[11px] text-stone-400">
                    Repite la guía paso a paso de soles, pala, defensa y nutrientes.
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="settings-replay-tutorial-btn"
                  onClick={() => {
                    onClose();
                    onReplayTutorial();
                  }}
                  className="shrink-0 flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-950/70 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Repetir Tutorial</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-rose-300">{t('settingsResetTitle')}</div>
                <div className="text-[11px] text-stone-400">{t('settingsResetDesc')}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    return;
                  }
                  onResetSave();
                  setConfirmReset(false);
                  onClose();
                }}
                className={`shrink-0 flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  confirmReset
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-900/70 text-rose-200 hover:bg-rose-800'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {confirmReset ? t('done') + '?' : t('settingsResetBtn')}
              </button>
            </div>
          </section>
        </div>

        <div className="flex justify-end border-t border-stone-800 bg-stone-950/70 px-6 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-sm font-bold text-white cursor-pointer"
          >
            {t('done')}
          </button>
        </div>
      </div>
    </div>
  );
};
