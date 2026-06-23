import type { Metadata } from "next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { blogPosts } from "@/lib/mock";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Blog — Reachvo",
  description: "Playbooks, deep dives, and benchmarks on LinkedIn growth, outreach, and email deliverability.",
  openGraph: {
    title: "Reachvo Blog",
    description: "LinkedIn growth, outreach, and email deliverability — practical playbooks from the Reachvo team.",
  },
};

export default function Blog() {
  const [feature, ...rest] = blogPosts;
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">The Reachvo blog</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">Playbooks, benchmarks, and deep dives on LinkedIn growth, outreach, and deliverability.</p>

      <Card className="mt-10 overflow-hidden border-border/60">
        <div className="grid gap-0 md:grid-cols-2">
          <div className="h-56 bg-gradient-to-br from-primary/20 to-accent/10 md:h-auto" />
          <CardContent className="p-8">
            <Badge variant="outline">{feature.category}</Badge>
            <h2 className="mt-3 text-2xl font-semibold">{feature.title}</h2>
            <p className="mt-2 text-muted-foreground">{feature.excerpt}</p>
            <div className="mt-4 inline-flex items-center text-sm font-medium text-primary">
              Read article <ArrowRight className="ml-1 h-4 w-4" />
            </div>
          </CardContent>
        </div>
      </Card>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {rest.map((p) => (
          <Card key={p.id} className="overflow-hidden border-border/60 transition hover:shadow-elegant">
            <div className="h-36 bg-gradient-to-br from-primary/15 to-accent/5" />
            <CardContent className="p-5">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <Badge variant="outline">{p.category}</Badge>
                <span>{p.readTime}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold leading-snug">{p.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{p.excerpt}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
