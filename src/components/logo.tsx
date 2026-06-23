import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground shadow-glow",
        className,
      )}
    >
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="currentColor">
        <path d="M10 23V9h7.2c2.7 0 4.6 1.7 4.6 4.3 0 1.9-1.1 3.4-2.9 4l3.3 5.7h-3.4l-3-5.2h-2.5V23H10zm3.3-8h3.4c1.3 0 2.1-.7 2.1-1.8 0-1.1-.8-1.8-2.1-1.8h-3.4V15z" />
      </svg>
    </span>
  );
}

export function Logo({ className = "", labelClassName = "" }: { className?: string; labelClassName?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-display font-bold", className)} aria-label="Reachvo home">
      <LogoMark />
      <span className={cn("text-lg tracking-tight", labelClassName)}>Reachvo</span>
    </Link>
  );
}