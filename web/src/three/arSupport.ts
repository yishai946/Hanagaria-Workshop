// Which phone AR viewer this device has (kept apart from ar.ts so the exporters load only on click).
export type ArSupport = 'ios' | 'android' | null;
export function arSupport(): ArSupport {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; Chrome/Firefox on iOS are WebKit and open Quick Look too.
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (apple || document.createElement('a').relList.supports?.('ar')) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return null;
}
