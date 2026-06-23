import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About — Reachvo",
  description: "Reachvo is building the premium AI workspace for LinkedIn growth, outreach, and email deliverability.",
  openGraph: {
    title: "About Reachvo",
    description: "Building the premium AI workspace for LinkedIn growth and outreach.",
  },
};

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">We're building the future of B2B growth.</h1>
      <p className="mt-6 text-lg text-muted-foreground">
        Reachvo started with a simple frustration: LinkedIn growth, outreach automation, content creation, and email
        deliverability all live in different tools. We're stitching them into one premium workspace — designed for
        creators, founders, and revenue teams who refuse to ship from spreadsheets.
      </p>
      <h2 className="mt-12 text-2xl font-semibold">Our values</h2>
      <ul className="mt-4 space-y-3 text-muted-foreground">
        <li>· <strong className="text-foreground">Craft.</strong> Premium feel, every screen, every interaction.</li>
        <li>· <strong className="text-foreground">Speed.</strong> Ship fast. Polish faster.</li>
        <li>· <strong className="text-foreground">Honesty.</strong> Real benchmarks. Real metrics. No vanity.</li>
        <li>· <strong className="text-foreground">Privacy.</strong> Your data is yours — always.</li>
      </ul>
    </div>
  );
}
