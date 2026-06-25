"use client";

import { Link, usePathname } from "@/i18n/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/logo";
import { Linkedin } from "@/components/icons/linkedin";
import {
  LayoutDashboard,
  Flame,
  Sparkles,
  Send,
  Mail,
  ShieldCheck,
  BarChart3,
  Settings,
  CreditCard,
  Rocket,
  Users,
  Kanban,
  TrendingUp,
  MessageSquare,
  CheckSquare,
  PenSquare,
  CalendarDays,
  FileText,
} from "lucide-react";

const groups = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/launchpad", label: "Launchpad", icon: Rocket },
    ],
  },
  {
    label: "Grow",
    items: [
      { href: "/linkedin", label: "LinkedIn Intelligence", icon: Linkedin },
      { href: "/viral", label: "Viral Finder", icon: Flame },
    ],
  },
  {
    label: "CRM",
    items: [
      { href: "/crm/contacts", label: "Contacts", icon: Users },
      { href: "/crm/outreach-pipeline", label: "Pipeline", icon: Kanban },
      { href: "/crm/deals", label: "Deals", icon: TrendingUp },
      { href: "/crm/inbox", label: "Inbox", icon: MessageSquare },
      { href: "/crm/tasks", label: "Tasks", icon: CheckSquare },
    ],
  },
  {
    label: "Outreach",
    items: [
      { href: "/outreach/linkedin", label: "LinkedIn Campaigns", icon: Send },
      { href: "/outreach/email", label: "Email Campaigns", icon: Mail },
      { href: "/warmup", label: "Email Warmup", icon: ShieldCheck },
    ],
  },
  {
    label: "Social Planner",
    items: [
      { href: "/social/compose", label: "Content Studio", icon: PenSquare },
      { href: "/social/calendar", label: "Calendar", icon: CalendarDays },
    ],
  },
  {
    label: "Measure",
    items: [{ href: "/analytics", label: "Analytics", icon: BarChart3 }],
  },
  {
    label: "Reports",
    items: [{ href: "/reports", label: "Reports", icon: FileText }],
  },
  {
    label: "Account",
    items: [
      { href: "/settings/profile", label: "Settings", icon: Settings },
      { href: "/settings/billing", label: "Billing", icon: CreditCard },
    ],
  },
] as const;

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="px-2 py-2">
          <Logo labelClassName="group-data-[collapsible=icon]:hidden" />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.label}>
                        <Link href={item.href} className="flex items-center gap-2">
                          <item.icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <div className="rounded-lg border border-border/60 bg-gradient-primary/10 p-3 text-xs group-data-[collapsible=icon]:hidden">
          <div className="font-semibold text-foreground">Upgrade to Pro</div>
          <p className="mt-0.5 text-muted-foreground">Unlock unlimited AI, campaigns & warmup.</p>
          <Link href="/settings/billing" className="mt-2 inline-block font-medium text-primary hover:underline">
            See plans →
          </Link>
        </div>
        <Link
          href="/settings/billing"
          aria-label="Upgrade to Pro"
          className="hidden group-data-[collapsible=icon]:grid mx-auto h-8 w-8 place-items-center rounded-md bg-gradient-primary text-primary-foreground shadow-glow"
        >
          <Sparkles className="h-4 w-4" />
        </Link>
      </SidebarFooter>
    </Sidebar>
  );
}
