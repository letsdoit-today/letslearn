import { Link } from 'react-router-dom';
import Demos from '@/lib/Meta';
import { getHubByTopic } from '@/lib/hubs';
import { getRelatedDemos } from '@/lib/relatedDemos';

export function RelatedDemos({ slug }: { slug: string }) {
  const related = getRelatedDemos(slug);
  const current = Demos.find((demo) => demo.slug === slug);
  const hub = getHubByTopic(current?.topic);

  if (related.length === 0) return null;

  return (
    <section data-demo-related className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">相关演示</h2>
        {hub ? (
          <Link
            to={hub.path}
            className="text-xs font-medium text-primary transition-colors hover:underline"
          >
            查看{hub.stage}
            {hub.categoryLabel}「{hub.topic}」全部 {hub.members.length} 个演示
          </Link>
        ) : null}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {related.map((demo) => (
          <li key={demo.slug}>
            <Link
              to={demo.path}
              className="group flex h-full items-start gap-2 rounded-lg border p-3 transition-colors hover:border-primary/40 hover:bg-muted/40"
            >
              <demo.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-sm font-medium transition-colors group-hover:text-primary">
                  {demo.name}
                </div>
                <div className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                  {demo.description}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}