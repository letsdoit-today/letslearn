import { useEffect } from 'react';
import { track } from '@/lib/analytics';
import Demos from '@/lib/Meta';
import { normalizePath } from '@/lib/utils';

const TIR_SESSION_KEY = 'ld:tir:';
const tirFallbackSeen = new Set<string>();

function slugFromPath(path: string): string | null {
  const normalized = normalizePath(path);
  const demo = Demos.find((item) => normalizePath(item.path) === normalized);
  return demo ? demo.slug : null;
}

function currentSlug(): string | null {
  if (typeof window === 'undefined') return null;
  return slugFromPath(window.location.pathname);
}

export function trackSliderChange(slider: string): void {
  const slug = currentSlug();
  if (!slug) return;
  track('slider_change', { slug, slider });
}

export function trackPlayClick(): void {
  const slug = currentSlug();
  if (!slug) return;
  track('play_click', { slug });
}

export function trackTirReached(): void {
  const slug = currentSlug();
  if (!slug) return;

  let seen = tirFallbackSeen.has(slug);
  if (!seen) {
    try {
      seen = sessionStorage.getItem(TIR_SESSION_KEY + slug) === '1';
      sessionStorage.setItem(TIR_SESSION_KEY + slug, '1');
    } catch {
      // 隐私模式等场景无 sessionStorage，退化为内存去重
    }
  }
  if (seen) return;

  tirFallbackSeen.add(slug);
  track('tir_reached', { slug });
}

export function useEngagementEvents(): void {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target?.closest('a');
      if (!link || !link.closest('[data-demo-below]')) return;
      if (link.closest('[data-demo-revisit]')) return;

      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || /^(https?:)?\/\//.test(href)) return;

      const from = currentSlug();
      if (!from) return;

      const to = slugFromPath(href) ?? normalizePath(href);
      if (to === from) return;

      track('hub_click', { slug: from, to });
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
}