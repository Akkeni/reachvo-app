import type { Metadata } from "next";
import PricingClient from "./pricing-client";

export const metadata: Metadata = {
  title: "Pricing — Reachvo",
  description: "Simple pricing for creators, founders, and teams. Free forever plan. Pro at $49/mo. Agency at $149/mo.",
  openGraph: {
    title: "Reachvo Pricing",
    description: "Free, Pro, and Agency plans for every stage of growth.",
  },
};

export default function PricingPage() {
  return <PricingClient />;
}
