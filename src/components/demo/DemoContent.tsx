import { getDemoContent } from '@/lib/content';

export function DemoContent({ slug, heading }: { slug: string; heading: string }) {
  const content = getDemoContent(slug);

  return (
    <section data-demo-content className="space-y-4">
      <h2 className="text-lg font-semibold tracking-tight">{heading}</h2>
      <p className="text-sm leading-6 text-muted-foreground">{content.intro}</p>

      {content.sections.map((section) => (
        <div key={section.heading} className="space-y-1">
          <h3 className="text-base font-semibold">{section.heading}</h3>
          <p className="text-sm leading-6 text-muted-foreground">{section.body}</p>
        </div>
      ))}

      <div className="space-y-1 rounded-lg border bg-muted/40 p-3">
        <h3 className="text-base font-semibold">例题</h3>
        <p className="text-sm leading-6">{content.example.question}</p>
        <p className="text-sm leading-6 text-muted-foreground">{content.example.answer}</p>
      </div>

      <div className="space-y-1">
        <h3 className="text-base font-semibold">常见误区</h3>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
          {content.misconceptions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="space-y-2">
        <h3 className="text-base font-semibold">常见问题</h3>
        {content.faq.map((item) => (
          <div key={item.question} className="space-y-1">
            <h4 className="text-sm font-semibold">{item.question}</h4>
            <p className="text-sm leading-6 text-muted-foreground">{item.answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}