import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = {
  default: "border border-transparent bg-[color:var(--primary-bg)] text-[color:var(--accent)]",
  secondary: "border border-[color:var(--border)] bg-[color:var(--surface2)] text-[color:var(--muted-strong)]",
  outline: "border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--muted-strong)]",
};

const Badge = React.forwardRef(function Badge({ className, variant = "default", ...props }, ref) {
  return (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[0.72rem] font-medium tracking-[0.02em]",
        badgeVariants[variant] || badgeVariants.default,
        className
      )}
      {...props}
    />
  );
});

export { Badge };
