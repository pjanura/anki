import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = {
  default:
    "border border-[color:var(--accent)] bg-[color:var(--accent)] text-white shadow-[0_12px_28px_rgba(31,111,235,0.22)] hover:brightness-[1.06]",
  outline:
    "border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--text)] shadow-[0_6px_20px_rgba(15,23,42,0.05)] hover:bg-[color:var(--surface2)]",
  secondary:
    "border border-[color:var(--border)] bg-[color:var(--surface2)] text-[color:var(--muted-strong)] hover:bg-[color:var(--panel-muted)]",
};

const buttonSizes = {
  default: "h-10 px-4 py-2",
  sm: "h-8 px-3",
  icon: "h-9 w-9",
};

const Button = React.forwardRef(function Button(
  { className, variant = "default", size = "default", type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[0.9rem] font-medium tracking-[-0.01em] transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[color:var(--accent-soft)] disabled:pointer-events-none disabled:opacity-50 ring-offset-[color:var(--surface)] active:translate-y-px",
        buttonVariants[variant] || buttonVariants.default,
        buttonSizes[size] || buttonSizes.default,
        className
      )}
      {...props}
    />
  );
});

export { Button };
