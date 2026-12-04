import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Demos, { buildDemoSEO, getDemoBySlug } from '@/lib/Meta';
import { isBookmarked, pushRecent, toggleBookmark } from '@/lib/bookmarks';
import { normalizePath } from '@/lib/utils';

const RECENT_VISIBLE = 5;

function currentSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const path = normalizePath(window.location.pathname);
  const demo = Demos.find((item) => normalizePath(item.path) === path);
  return demo ? demo.slug : null;
}

function nameOf(slug: string): string {
  return Demos.find((item) => item.slug === slug)?.name ?? slug;
}

export function RevisitBar() {
  const slug = currentSlug();
  const [bookmarked, setBookmarked] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [notice, setNotice] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const manualRef = useRef<HTMLInputElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!slug) return;
    setBookmarked(isBookmarked(slug));
    setRecent(pushRecent(slug).filter((item) => item !== slug));
  }, [slug]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  function flash(message: string) {
    setNotice(message);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setNotice(''), 2600);
  }

  function handleToggleBookmark() {
    if (!slug) return;
    const next = toggleBookmark(slug);
    setBookmarked(next);
    flash(next ? '已收藏，下次打开可直接找到' : '已取消收藏');
  }

  async function handleShare() {
    if (!slug) return;
    const url = buildDemoSEO(slug).canonical;
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: getDemoBySlug(slug).name, url });
        return;
      }
    } catch {
      // 用户取消或系统分享不可用，回退到复制链接
    }
    try {
      await navigator.clipboard.writeText(url);
      setManualUrl('');
      flash('链接已复制');
    } catch {
      setManualUrl(url);
      window.setTimeout(() => manualRef.current?.select(), 0);
      flash('请手动复制下方链接');
    }
  }

  return (
    <div
      data-demo-revisit
      className="flex flex-col gap-3 border-t pt-4 text-xs text-muted-foreground"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={bookmarked ? 'secondary' : 'outline'}
          aria-pressed={bookmarked}
          onClick={handleToggleBookmark}
        >
          {bookmarked ? (
            <BookmarkCheck className="w-4 h-4 mr-1" />
          ) : (
            <Bookmark className="w-4 h-4 mr-1" />
          )}
          {bookmarked ? '已保存' : '保存本页'}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={handleShare}>
          <Share2 className="w-4 h-4 mr-1" />
          分享
        </Button>
        {notice ? (
          <span aria-live="polite" className="text-muted-foreground">
            {notice}
          </span>
        ) : null}
      </div>

      {manualUrl ? (
        <input
          ref={manualRef}
          readOnly
          value={manualUrl}
          onClick={(event) => event.currentTarget.select()}
          className="w-full rounded-md border bg-background px-2 py-1 text-xs"
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="shrink-0">最近浏览</span>
        {recent.length > 0 ? (
          recent.slice(0, RECENT_VISIBLE).map((item) => (
            <Link
              key={item}
              to={Demos.find((demo) => demo.slug === item)?.path ?? '/'}
              className="rounded border px-2 py-0.5 hover:bg-muted"
            >
              {nameOf(item)}
            </Link>
          ))
        ) : (
          <span>暂无记录</span>
        )}
      </div>
    </div>
  );
}