import { useEffect, useState } from 'react';

export interface DeviceMode {
  isTouchDevice: boolean;
  isMobileViewport: boolean;
  isPortrait: boolean;
  isCompactLandscape: boolean;
  supportsHover: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

function readDeviceMode(): DeviceMode {
  if (typeof window === 'undefined') {
    return {
      isTouchDevice: false,
      isMobileViewport: false,
      isPortrait: false,
      isCompactLandscape: false,
      supportsHover: true,
      viewportWidth: 1280,
      viewportHeight: 720,
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const anyCoarse = window.matchMedia?.('(any-pointer: coarse)')?.matches ?? false;
  const supportsHover = window.matchMedia?.('(hover: hover)')?.matches ?? !coarsePointer;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;

  const isTouchDevice = coarsePointer || (hasTouch && (anyCoarse || vw < 1100));
  const isMobileViewport = vw < 900 || vh < 560;
  const isPortrait = vh > vw;
  const isCompactLandscape = !isPortrait && vh <= 520;

  return {
    isTouchDevice,
    isMobileViewport,
    isPortrait,
    isCompactLandscape,
    supportsHover,
    viewportWidth: vw,
    viewportHeight: vh,
  };
}

export function useDeviceMode(): DeviceMode {
  const [mode, setMode] = useState<DeviceMode>(() => readDeviceMode());

  useEffect(() => {
    const update = () => setMode(readDeviceMode());
    const coarseMql = window.matchMedia?.('(pointer: coarse)');
    const hoverMql = window.matchMedia?.('(hover: hover)');

    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    coarseMql?.addEventListener?.('change', update);
    hoverMql?.addEventListener?.('change', update);

    update();

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      coarseMql?.removeEventListener?.('change', update);
      hoverMql?.removeEventListener?.('change', update);
    };
  }, []);

  return mode;
}
