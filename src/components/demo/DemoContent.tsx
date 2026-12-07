import { getDemoContent } from '@/lib/content';

export function DemoContent({ slug }: { slug: string }) {
  const content = getDemoContent(slug);

  return (
    <section data-demo-content className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">{content.intro}</p>

      {content.sections.map((section) => (
        <div key={section.heading} className="space-y-1">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <span aria-hidden="true" className="h-3.5 w-[2px] shrink-0 rounded-sm bg-border" />
            {section.heading}
          </h3>
          <p className="text-sm leading-6 text-muted-foreground">{section.body}</p>
        </div>
      ))}
    </section>
  );
}