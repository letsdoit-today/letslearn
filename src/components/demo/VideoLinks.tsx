import { useEffect, useState } from 'react';
import { Youtube } from 'lucide-react';
import videos from '@/lib/videos.json';
import { track } from '@/lib/analytics';

type VideoEntry = { bilibili?: string; youtube?: string };
type ProbeState = 'pending' | 'ok' | 'fail';
type Platform = 'bilibili' | 'youtube';

const VIDEOS = videos as Record<string, VideoEntry>;

const CACHE_KEY = 'ld:video-yt:';
const CACHE_TTL_MS = 30 * 60 * 1000;
const PROBE_TIMEOUT_MS = 2000;
const ROW_HEIGHT = 'h-7';

function readProbeCache(slug: string): ProbeState | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY + slug);
    if (!raw) return null;
    const cached = JSON.parse(raw) as { ok?: unknown; at?: unknown };
    if (typeof cached.at !== 'number' || Date.now() - cached.at > CACHE_TTL_MS) return null;
    return cached.ok === true ? 'ok' : 'fail';
  } catch {
    return null;
  }
}

function writeProbeCache(slug: string, ok: boolean): void {
  try {
    sessionStorage.setItem(CACHE_KEY + slug, JSON.stringify({ ok, at: Date.now() }));
  } catch {
    return;
  }
}

async function probeYoutube(signal: AbortSignal): Promise<boolean> {
  try {
    await fetch('https://www.youtube.com/favicon.ico', {
      mode: 'no-cors',
      cache: 'no-store',
      signal,
    });
    return true;
  } catch {
    return false;
  }
}

function BilibiliIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M7 7 4 3" />
      <path d="M17 7 20 3" />
      <path d="M9 12v3" />
      <path d="M15 12v3" />
    </svg>
  );
}

function VideoLinkRow({
  platform,
  href,
  slug,
  label,
}: {
  platform: Platform;
  href: string;
  slug: string;
  label: string;
}) {
  const Icon = platform === 'bilibili' ? BilibiliIcon : Youtube;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track('video_click', { slug, platform })}
      className={`flex ${ROW_HEIGHT} items-center gap-2 rounded-md px-1 text-sm text-primary transition-colors hover:bg-primary/[0.06] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap">{label}</span>
      <span className="text-xs" aria-hidden="true">
        ↗
      </span>
    </a>
  );
}

export function VideoLinks({ slug }: { slug: string }) {
  const entry = VIDEOS[slug];
  const bilibiliUrl = entry?.bilibili;
  const youtubeUrl = entry?.youtube;
  const [probe, setProbe] = useState<ProbeState>('pending');

  useEffect(() => {
    if (!youtubeUrl) return;
    const cached = readProbeCache(slug);
    if (cached) {
      setProbe(cached);
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.webdriver) {
      setProbe('fail');
      return;
    }
    setProbe('pending');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    let active = true;
    probeYoutube(controller.signal).then((ok) => {
      clearTimeout(timer);
      if (!active) return;
      writeProbeCache(slug, ok);
      setProbe(ok ? 'ok' : 'fail');
    });
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug, youtubeUrl]);

  if (!bilibiliUrl && !youtubeUrl) return null;

  return (
    <div className="space-y-1.5">
      {bilibiliUrl ? (
        <VideoLinkRow
          platform="bilibili"
          href={bilibiliUrl}
          slug={slug}
          label="去 B站看视频讲解"
        />
      ) : null}
      {youtubeUrl
        ? probe === 'ok'
          ? (
              <VideoLinkRow
                platform="youtube"
                href={youtubeUrl}
                slug={slug}
                label="去 YouTube 看视频讲解"
              />
            )
          : <div className={ROW_HEIGHT} aria-hidden="true" />
        : null}
    </div>
  );
}