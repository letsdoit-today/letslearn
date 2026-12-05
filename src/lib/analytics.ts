type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    clarity?: ClarityFn;
  }
}

const PROD_HOST = 'learn.letsdoit.today';
const CLARITY_QUEUE_LIMIT = 20;

export type TrackParams = Record<string, string | number | undefined>;

let taggedSlug: string | null = null;

function isProdHost(): boolean {
  return typeof window !== 'undefined' && window.location.hostname === PROD_HOST;
}

function capQueue(clarity: ClarityFn): void {
  const q = clarity.q;
  if (!Array.isArray(q) || q.length <= CLARITY_QUEUE_LIMIT) return;
  q.splice(0, q.length - CLARITY_QUEUE_LIMIT);
}

function setSlugTag(clarity: ClarityFn, slug: string): void {
  if (!slug || taggedSlug === slug) return;
  clarity('set', 'slug', slug);
  taggedSlug = slug;
  capQueue(clarity);
}

export function track(name: string, params: TrackParams = {}): void {
  if (!isProdHost()) return;

  if (typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }

  const clarity = window.clarity;
  if (typeof clarity !== 'function') return;

  const slug = typeof params.slug === 'string' ? params.slug : '';
  setSlugTag(clarity, slug);
  clarity('event', name);
  capQueue(clarity);
}