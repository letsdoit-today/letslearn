declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

const PROD_HOST = 'learn.letsdoit.today';
const HMT_QUEUE_LIMIT = 20;
const LABEL_MAX_LENGTH = 60;

export type TrackParams = Record<string, string | number | undefined>;

type HmtQueue = { push?: (command: unknown[]) => void };

function isProdHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname === PROD_HOST;
}

function readHmt(): HmtQueue | null {
  const hmt = (window as unknown as { _hmt?: unknown })._hmt;
  if (!hmt || typeof (hmt as HmtQueue).push !== 'function') return null;
  return hmt as HmtQueue;
}

function capQueue(): void {
  const hmt = (window as unknown as { _hmt?: unknown })._hmt;
  if (!Array.isArray(hmt) || hmt.length <= HMT_QUEUE_LIMIT) return;
  hmt.splice(0, hmt.length - HMT_QUEUE_LIMIT);
}

function toLabel(slug: string, detail?: string): string {
  const raw = detail ? `${slug}:${detail}` : slug;
  return raw.length > LABEL_MAX_LENGTH ? raw.slice(0, LABEL_MAX_LENGTH) : raw;
}

export function track(name: string, params: TrackParams = {}): void {
  if (!isProdHost()) return;

  const slug = typeof params.slug === 'string' ? params.slug : '';
  const detail = typeof params.slider === 'string' ? params.slider : typeof params.to === 'string' ? params.to : undefined;

  if (typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }

  const hmt = readHmt();
  if (hmt?.push) {
    hmt.push(['_trackEvent', name, slug, toLabel(slug, detail)]);
    capQueue();
  }
}