import { useEffect, useState } from 'react';

interface NetworkConnectionLike {
  effectiveType?: string;
  downlink?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface NetworkStatus {
  isOnline: boolean;
  effectiveType: string;
  saveData: boolean;
  isSlow: boolean;
  isSupportedDevice: boolean;
}

function getNavigatorConnection(): NetworkConnectionLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  const nav = navigator as Navigator & {
    connection?: NetworkConnectionLike;
    mozConnection?: NetworkConnectionLike;
    webkitConnection?: NetworkConnectionLike;
  };
  return nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
}

function checkModernDeviceSupport(): boolean {
  if (typeof window === 'undefined') return true;
  return Boolean(
    typeof window.fetch === 'function' &&
      typeof window.localStorage !== 'undefined' &&
      typeof window.IntersectionObserver !== 'undefined' &&
      typeof CSS !== 'undefined' &&
      CSS.supports('display', 'grid')
  );
}

export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>(() => {
    const conn = getNavigatorConnection();
    const eff = conn?.effectiveType ?? '4g';
    return {
      isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
      effectiveType: eff,
      saveData: Boolean(conn?.saveData),
      isSlow: eff === 'slow-2g' || eff === '2g',
      isSupportedDevice: checkModernDeviceSupport(),
    };
  });

  useEffect(() => {
    const update = () => {
      const conn = getNavigatorConnection();
      const eff = conn?.effectiveType ?? (navigator.onLine ? '4g' : 'offline');
      setStatus({
        isOnline: navigator.onLine,
        effectiveType: eff,
        saveData: Boolean(conn?.saveData),
        isSlow: eff === 'slow-2g' || eff === '2g',
        isSupportedDevice: checkModernDeviceSupport(),
      });
    };

    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    const conn = getNavigatorConnection();
    conn?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      conn?.removeEventListener?.('change', update);
    };
  }, []);

  return status;
}
