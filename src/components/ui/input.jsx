import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef(function Input({ className, type = "text", ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-10 w-full rounded-[10px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3.5 py-2 text-[0.92rem] text-[color:var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-all placeholder:text-[color:var(--muted)] focus:border-[color:var(--accent)] focus:bg-[color:var(--surface)] focus:outline-none focus:ring-4 focus:ring-[color:var(--accent-soft)]",
        className
      )}
      {...props}
    />
  );
});

export { Input };
