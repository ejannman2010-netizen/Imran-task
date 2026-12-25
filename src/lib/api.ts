const DEFAULT_REMOTE_API =
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL) ||
  'https://ais-pre-tgp6jec4y7k4rblvllbax2-1019937991973.asia-southeast1.run.app';

export function isNativeContainer(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  return proto === 'capacitor:' || proto === 'ionic:' || (host === 'localhost' && proto === 'https:' && !window.location.port);
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (isNativeContainer()) {
    return `${DEFAULT_REMOTE_API.replace(/\/$/, '')}${cleanPath}`;
  }
  return cleanPath;
}
