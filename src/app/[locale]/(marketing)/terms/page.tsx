import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Reachvo",
  description: "Terms of service for using the Reachvo platform.",
};

export default function Terms() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight">Terms of Service</h1>
      <p className="mt-3 text-sm text-muted-foreground">Last updated: June 22, 2026</p>
      <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>By using Reachvo you agree to these terms. Reachvo is provided "as is". You're responsible for the content you create and the campaigns you run. Don't use Reachvo to spam, harass, or violate LinkedIn or email-provider terms.</p>
        <h2 className="text-lg font-semibold text-foreground">Subscription</h2>
        <p>Paid plans are billed monthly or annually via Stripe. You can cancel anytime — your plan stays active until the end of the billing period.</p>
        <h2 className="text-lg font-semibold text-foreground">Acceptable use</h2>
        <p>No spam, no scraping outside permitted use, no impersonation, no illegal content. We reserve the right to suspend accounts that violate these rules.</p>
        <h2 className="text-lg font-semibold text-foreground">Liability</h2>
        <p>Our liability is limited to fees paid in the prior 12 months. Use Reachvo at your own discretion.</p>
      </div>
    </div>
  );
}
