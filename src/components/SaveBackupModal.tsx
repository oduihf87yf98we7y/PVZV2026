import React, { useRef, useState } from 'react';
import { Check, Download, FileJson, Smartphone, Upload, X } from 'lucide-react';
import { downloadSaveBackup, importSaveCode } from '../game/settings';
import { SaveData } from '../game/types';

interface SaveBackupModalProps {
  visible: boolean;
  save: SaveData;
  isStandalone: boolean;
  canPromptInstall: boolean;
  onInstallApp: () => void;
  onImportSave: (nextSave: SaveData) => void;
  onClose: () => void;
}

export const SaveBackupModal: React.FC<SaveBackupModalProps> = ({
  visible,
  save,
  isStandalone,
  canPromptInstall,
  onInstallApp,
  onImportSave,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  if (!visible) return null;

  const handleDownloadJson = () => {
    downloadSaveBackup(save);
    setStatus({ ok: true, text: 'Respaldo pvz_v2026_save_v1.json descargado correctamente.' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importSaveCode(text);
      if (!res.ok) {
        setStatus({ ok: false, text: 'El archivo seleccionado no es un respaldo válido de PVZ V2026.' });
        return;
      }
      onImportSave(res.save);
      setStatus({ ok: true, text: '¡Progreso restaurado desde el archivo .json!' });
    } catch {
      setStatus({ ok: false, text: 'No se pudo leer el archivo seleccionado.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      data-testid="save-backup-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl border-2 border-sky-500/50 bg-stone-900 p-5 text-stone-100 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-stone-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-400/50 bg-sky-500/20 text-sky-300">
              <FileJson className="h-5 w-5" />
            </div>
            <div>
              <h2 id="backup-modal-heading" className="font-display text-lg font-bold text-white">
                💾 Descargar Juego y Respaldo
              </h2>
              <p className="text-xs text-stone-400">
                Instala la app offline o guarda/pasa tu progreso en un archivo .json
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-backup-modal-btn"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-stone-800 text-stone-300 hover:bg-stone-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* PWA 1-Tap Offline App Install */}
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
            <Smartphone className="h-4 w-4" />
            <span>Instalar PVZ V2026 en tu dispositivo (Offline)</span>
          </div>
          <p className="text-xs text-stone-300">
            Juega en pantalla completa y sin conexión en PC, Android o iPhone/iPad.
          </p>
          {isStandalone ? (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-900/40 px-3 py-2 text-xs font-bold text-emerald-200">
              ✅ El juego ya está instalado en modo aplicación independiente.
            </div>
          ) : (
            <button
              type="button"
              data-testid="backup-modal-install-btn"
              data-install-ready={canPromptInstall ? 'true' : 'false'}
              onClick={onInstallApp}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              ⬇️ Instalar Juego ahora
            </button>
          )}
        </div>

        {/* JSON Export / Import */}
        <div className="rounded-xl border border-sky-500/40 bg-stone-950/75 p-4 space-y-3">
          <div>
            <div className="text-sm font-bold text-sky-300">Respaldo portátil (.json)</div>
            <p className="text-xs text-stone-400">
              Exporta tu progreso ({save.unlockedPlants.length} plantas, {save.coins} monedas) para transferirlo entre PC y celular.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              data-testid="export-json-backup-btn"
              onClick={handleDownloadJson}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-500 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Descargar .JSON
            </button>
            <button
              type="button"
              data-testid="import-json-backup-btn"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-500/60 bg-amber-950/60 px-4 py-2 text-xs font-bold text-amber-200 hover:bg-amber-900/70 cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              Cargar .JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          {status && (
            <div
              data-testid="backup-status-msg"
              className={`flex items-center gap-1.5 text-xs font-semibold ${
                status.ok ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {status.ok && <Check className="h-3.5 w-3.5" />}
              <span>{status.text}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
