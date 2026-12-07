import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode, Ref } from "react";

import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "sm";

/*
 * Design.md §6 buttons. Primary = terracotta-600 with a white label (4.9:1);
 * secondary = forest-700 with white (7.6:1); ghost = forest-700 text with a
 * sage-600 border. Minimum heights: 48px (md) and 44px (sm) touch targets.
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-terracotta-600 text-white hover:bg-forest-900 disabled:hover:bg-terracotta-600",
  secondary: "bg-forest-700 text-white hover:bg-forest-900 disabled:hover:bg-forest-700",
  ghost:
    "border border-sage-600 bg-transparent text-forest-700 hover:bg-sage-100 disabled:hover:bg-transparent",
  danger: "bg-danger text-white hover:bg-forest-900 disabled:hover:bg-danger",
};

const SIZES: Record<ButtonSize, string> = {
  md: "min-h-12 px-6 text-body",
  sm: "min-h-11 px-4 text-small",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  fullWidth = false,
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-pill font-semibold no-underline",
    "transition-colors duration-150 ease-enter",
    "disabled:cursor-not-allowed disabled:opacity-60",
    VARIANTS[variant],
    SIZES[size],
    fullWidth && "w-full",
  );
}

type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Shows a spinner, sets aria-busy and disables the button. */
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  loadingLabel,
  icon,
  className,
  children,
  disabled,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonClasses(variant, size, fullWidth), className)}
      {...props}
    >
      {loading ? (
        <LoaderCircle aria-hidden="true" className="size-5 motion-safe:animate-spin" strokeWidth={1.5} />
      ) : (
        icon
      )}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}

type ButtonLinkProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
} & ComponentProps<typeof Link>;

/** A link styled as a button (navigation, not an action). */
export function ButtonLink({ variant, size, fullWidth, icon, className, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={cn(buttonClasses(variant, size, fullWidth), className)} {...props}>
      {icon}
      {children}
    </Link>
  );
}
