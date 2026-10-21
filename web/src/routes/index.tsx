import { createFileRoute, Link } from '@tanstack/react-router';

import { Badge } from '@arki/ui/badge';
import { Button } from '@arki/ui/button';

import { useXray } from '~/components/xray/xray-provider';
import { site } from '~/config';

export const Route = createFileRoute('/')({
  component: LandingPage,
});

const RUNNING_ON = [
  '@arki/dot',
  '@arki/db',
  '@arki/env',
  '@arki/log',
  '@arki/contracts',
  '@arki/ui',
  '@arki/design-systems',
] as const;

function LandingPage() {
  const xray = useXray();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-6 py-16 lg:py-24">
      <section className="flex flex-col gap-6">
        <p className="text-sm font-medium tracking-wide text-primary uppercase">The @arki demo</p>
        <h1 className="max-w-3xl font-serif text-5xl leading-[1.05] tracking-tight text-balance lg:text-6xl">
          {site.tagline}
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          {site.brand} is a small coastal maker brand. Drop Studio turns its brand book and supplier sheets into a
          collection, a campaign and a storefront. Everything you click is traced, and the rail on the right shows the
          framework doing the work.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <EntryCard
          eyebrow="Shopper"
          title="Shop the drop"
          body="Browse the launch catalog, open a product, and watch each page become a receipt in the X-ray rail."
          action={
            <Button asChild>
              <Link to="/shop">Open the shop</Link>
            </Button>
          }
        />
        <EntryCard
          eyebrow="Merchant"
          title="Launch a collection"
          body="Write a brand brief; the studio drafts a collection with a real model, you edit it and publish it to the shop."
          action={
            <Button asChild>
              <Link to="/studio">Open the studio</Link>
            </Button>
          }
        />
        <EntryCard
          eyebrow="Developer"
          title="Show me the framework"
          body="Open the X-ray rail and read the DOT boot waterfall, the oRPC spans and the SQL behind every click."
          action={
            <Button variant="outline" asChild>
              <Link
                to="/shop"
                onClick={() => {
                  xray.setOpen(true);
                }}
              >
                Open the X-ray
              </Link>
            </Button>
          }
        />
      </section>

      <section className="flex flex-col gap-4 border-t border-border pt-8">
        <p className="text-sm text-muted-foreground">Running on</p>
        <ul className="flex flex-wrap gap-2">
          {RUNNING_ON.map(pkg => (
            <li key={pkg}>
              <Badge variant="secondary" className="font-mono text-xs font-normal">
                {pkg}
              </Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

type EntryCardProps = {
  eyebrow: string;
  title: string;
  body: string;
  action: React.ReactNode;
};

function EntryCard({ eyebrow, title, body, action }: EntryCardProps) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{eyebrow}</p>
      <h2 className="font-serif text-2xl tracking-tight">{title}</h2>
      <p className="flex-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
      <div>{action}</div>
    </article>
  );
}
