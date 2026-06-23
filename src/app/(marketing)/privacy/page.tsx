import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Reachvo",
  description: "How Reachvo collects, uses, and protects your data.",
};

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 prose prose-invert">
      <h1 className="text-4xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: June 22, 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>This page is maintained by the Reachvo team to answer common privacy questions about how we handle your data. It is not a legal certification. Reachvo, Inc. ("we", "us") operates the Reachvo workspace at reachvo.com.</p>
        <h2 className="text-lg font-semibold text-foreground">What we collect</h2>
        <p>Account information you provide (name, email, workspace), data you create in Reachvo (drafts, campaigns, prospects), and metadata from connected accounts you authorize (LinkedIn profile, email inboxes).</p>
        <h2 className="text-lg font-semibold text-foreground">How we use it</h2>
        <p>To operate the product, personalize AI suggestions, monitor deliverability, and improve Reachvo. We do not sell your data.</p>
        <h2 className="text-lg font-semibold text-foreground">Subprocessors</h2>
        <p>We use a small set of vetted infrastructure providers for hosting, payments, and email delivery. The full list is available on request.</p>
        <h2 className="text-lg font-semibold text-foreground">Your rights</h2>
        <p>You can export or delete your data at any time from Settings → Workspace. For requests, email privacy@reachvo.com.</p>
      </div>
    </div>
  );
}
