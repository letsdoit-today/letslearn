import { Link } from 'react-router-dom';
import type { Demo } from '@/lib/Meta';

export function RelatedDemos({ demos }: { demos: Demo[] }) {
  if (demos.length === 0) return null;

  return (
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {demos.map((demo) => (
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
  );
}