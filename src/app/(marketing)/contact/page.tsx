import type { Metadata } from "next";
import ContactClient from "./contact-client";

export const metadata: Metadata = {
  title: "Contact — Reachvo",
  description: "Get in touch with the Reachvo team. Sales, support, partnerships, and press.",
  openGraph: {
    title: "Contact Reachvo",
    description: "Talk to sales, support, or partnerships.",
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
