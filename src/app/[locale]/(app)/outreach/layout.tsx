"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/outreach/linkedin", label: "LinkedIn campaigns" },
  { href: "/outreach/email", label: "Email campaigns" },
];

export default function OutreachLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
