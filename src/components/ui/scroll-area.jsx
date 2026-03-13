import * as React from "react";
import { cn } from "@/lib/utils";

const ScrollArea = React.forwardRef(function ScrollArea({ className, ...props }, ref) {
  return <div ref={ref} className={cn("things-scroll overflow-y-auto", className)} {...props} />;
});

export { ScrollArea };
