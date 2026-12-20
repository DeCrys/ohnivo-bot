import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@ohnivo/shared";
import { cn } from "@/lib/utils";

/**
 * The Gathos robot mark from the brand logo asset, paired with the wordmark.
 */
export function Logo({
  className,
  href = "/",
  showWordmark = true,
}: {
  className?: string;
  href?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label={showWordmark ? undefined : BRAND.name}
      className={cn("focus-ring group inline-flex min-h-[44px] items-center gap-2 rounded-control", className)}
    >
      <Image
        src="/Gathos-logo.png"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 object-contain"
      />
      {showWordmark ? (
        <span className="text-[19px] font-medium tracking-tight text-chalk">
          Gathos
          <span className="text-spark-300">.</span>
        </span>
      ) : null}
    </Link>
  );
}