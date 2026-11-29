import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { routes } from "@/config/routes";
import { cn } from "@/utils/cn";

interface LogoProps {
  variant?: "full" | "icon" | "light-on-dark" | "dark-on-light";
  className?: string;
  priority?: boolean;
  href?: string;
}

export function Logo({
  variant = "full",
  className,
  priority = false,
  href = routes.home,
}: LogoProps) {
  const iconOnly = variant === "icon";
  const content = iconOnly ? (
    <Image
      src="/brand/scissors.svg"
      alt={brand.logoAlt}
      width={48}
      height={48}
      sizes="48px"
      priority={priority}
      fetchPriority={priority ? "high" : "auto"}
    />
  ) : (
    <Image
      src={brand.logo}
      alt={brand.logoAlt}
      width={720}
      height={288}
      sizes="176px"
      priority={priority}
      fetchPriority={priority ? "high" : "auto"}
      className={cn(
        "h-auto w-full object-contain",
        variant === "dark-on-light" && "opacity-95",
      )}
    />
  );

  return (
    <Link
      href={href}
      aria-label={brand.name}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-indigo-950 text-indigo-50 shadow-soft transition-opacity hover:opacity-90",
        iconOnly ? "size-12 p-1" : "h-14 w-44 px-3",
        className,
      )}
    >
      {content}
    </Link>
  );
}
