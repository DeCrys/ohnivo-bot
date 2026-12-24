import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function BackLink({
  href,
  children,
  className,
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        buttonClasses(
          "secondary",
          "sm",
          "group w-fit gap-1.5 bg-white/[0.03] text-chalk hover:border-white/20",
        ),
        className,
      )}
    >
      <ArrowLeft
        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
        aria-hidden="true"
      />
      {children}
    </Link>
  );
}
