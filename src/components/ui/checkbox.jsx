import * as React from "react";
import { cn } from "@/lib/utils";

const Checkbox = React.forwardRef(function Checkbox(
  { className, checked, onCheckedChange, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        "h-4 w-4 rounded-[4px] border border-[color:var(--line-strong)] bg-[color:var(--surface)] accent-[color:var(--accent)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] focus:ring-4 focus:ring-[color:var(--accent-soft)]",
        className
      )}
      checked={Boolean(checked)}
      onChange={(event) => onCheckedChange?.(event.target.checked)}
      {...props}
    />
  );
});

export { Checkbox };
