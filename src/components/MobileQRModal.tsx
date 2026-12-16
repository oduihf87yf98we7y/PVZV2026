import React, { useMemo, useState } from 'react';
import { Check, ClipboardCopy, Download, Play, QrCode, Smartphone, Wifi, X } from 'lucide-react';
import { buildMobileShareUrls, generateQrMatrix } from '../game/qrCode';

interface MobileQRModalProps {
  visible: boolean;
  onClose: () => void;
}

function LocalQrSvg({ value, testId }: { value: string; testId: string }) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const quiet = 4;
  const total = matrix.size + quiet * 2;

  return (
    <svg
      data-testid={testId}
      viewBox={`0 0 ${total} ${total}`}
      className="h-44 w-44 rounded-xl border-4 border-white bg-white"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Código QR para ${value}`}
    >
      <rect x={0} y={0} width={total} height={total} fill="#ffffff" />
      {matrix.modules.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width={1}
              height={1}
              fill="#0f172a"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export const MobileQRModal: React.FC<MobileQRModalProps> = ({ visible, onClose }) => {
  const [originInput, setOriginInput] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'http://localhost:3000/',
  );
  const [copiedWhich, setCopiedWhich] = useState<'install' | 'play' | null>(null);

  const { playUrl, installUrl, isLocalhost } = useMemo(
    () => buildMobileShareUrls(originInput),
    [originInput],
  );

  if (!visible) return null;

  const copyText = async (text: string, which: 'install' | 'play') => {
    try {
      await navigator.clipboard?.writeText(text);
    } catch {
      // Clipboard fallback ignored cleanly
    }
    setCopiedWhich(which);
    setTimeout(() => setCopiedWhich(null), 1600);
  };

  return (
    <div
      data-testid="mobile-qr-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-qr-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-emerald-500/60 bg-stone-900 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 bg-stone-950/75 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/20 text-emerald-300">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="mobile-qr-heading" className="font-display text-lg font-bold text-white">
                📱 Jugar en Celular (Códigos QR Locales)
              </h2>
              <p className="text-xs text-stone-400">
                Generados 100% sin internet externo · Escanea con la cámara de tu móvil
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-mobile-qr-btn"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-stone-800 text-stone-300 hover:bg-stone-700 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Editable LAN IP / Public URL */}
          <div className="rounded-xl border border-stone-700 bg-stone-950/75 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="qr-url-input" className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <Wifi className="h-4 w-4" />
                URL Pública o IP de Red Local (LAN)
              </label>
              {isLocalhost && (
                <span className="rounded-md border border-amber-500/50 bg-amber-950/70 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  localhost detectado
                </span>
              )}
            </div>
            <input
              id="qr-url-input"
              data-testid="qr-url-input"
              type="text"
              value={originInput}
              onChange={(e) => setOriginInput(e.target.value)}
              placeholder="http://192.168.1.50:3000/"
              className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 font-mono text-xs text-white focus:border-emerald-400 focus:outline-none"
            />
            {isLocalhost && (
              <p className="text-[11px] leading-snug text-amber-200/90">
                Tu celular no puede abrir <code className="font-mono text-amber-300">localhost</code> directamente. Cambia <code className="font-mono text-amber-300">localhost</code> por la IP Wi-Fi de tu PC (ej. <code className="font-mono text-emerald-300">http://192.168.1.50:3000</code>) o tu URL publicada y ambos QR se actualizarán al instante.
              </p>
            )}
          </div>

          {/* 2 Local SVG QR Codes */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* QR A: Install */}
            <div className="flex flex-col items-center rounded-2xl border border-emerald-500/50 bg-emerald-950/25 p-4 text-center">
              <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                <Download className="h-4 w-4" />
                QR 1 · Instalar en el Celular
              </div>
              <p className="mt-1 text-[11px] text-stone-300">
                Abre el juego con aviso directo de instalación PWA / pantalla de inicio
              </p>
              <div className="my-3">
                <LocalQrSvg value={installUrl} testId="qr-svg-install" />
              </div>
              <div
                data-testid="qr-install-url-text"
                className="w-full truncate rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 font-mono text-[10px] text-emerald-200"
                title={installUrl}
              >
                {installUrl}
              </div>
              <button
                type="button"
                onClick={() => copyText(installUrl, 'install')}
                className="mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-900/50 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-800/70 cursor-pointer"
              >
                {copiedWhich === 'install' ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                {copiedWhich === 'install' ? 'Enlace copiado' : 'Copiar enlace de instalación'}
              </button>
            </div>

            {/* QR B: Play Direct */}
            <div className="flex flex-col items-center rounded-2xl border border-amber-500/50 bg-amber-950/20 p-4 text-center">
              <div className="flex items-center gap-1.5 text-sm font-bold text-amber-300">
                <Play className="h-4 w-4" />
                QR 2 · Jugar Directo en el Celular
              </div>
              <p className="mt-1 text-[11px] text-stone-300">
                Abre directamente la versión táctil en pantalla completa desde tu navegador móvil
              </p>
              <div className="my-3">
                <LocalQrSvg value={playUrl} testId="qr-svg-play" />
              </div>
              <div
                data-testid="qr-play-url-text"
                className="w-full truncate rounded-lg border border-stone-800 bg-stone-950 px-2.5 py-1.5 font-mono text-[10px] text-amber-200"
                title={playUrl}
              >
                {playUrl}
              </div>
              <button
                type="button"
                onClick={() => copyText(playUrl, 'play')}
                className="mt-2.5 flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-900/40 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-800/60 cursor-pointer"
              >
                {copiedWhich === 'play' ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
                {copiedWhich === 'play' ? 'Enlace copiado' : 'Copiar enlace directo'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-stone-800 bg-stone-950/70 px-3.5 py-2.5 text-xs text-stone-300">
            <Smartphone className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              Consejo móvil: gira tu teléfono en <strong>horizontal (landscape)</strong> para jugar con todo el jardín, botones táctiles amplios y soporte offline.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
