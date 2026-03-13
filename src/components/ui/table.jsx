import * as React from "react";
import { cn } from "@/lib/utils";

const Table = React.forwardRef(function Table({ className, ...props }, ref) {
  return (
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm text-[color:var(--text)]", className)}
      {...props}
    />
  );
});

const TableHeader = React.forwardRef(function TableHeader({ className, ...props }, ref) {
  return (
    <thead ref={ref} className={cn("bg-[color:var(--panel-soft)]", className)} {...props} />
  );
});

const TableBody = React.forwardRef(function TableBody({ className, ...props }, ref) {
  return (
    <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />
  );
});

const TableRow = React.forwardRef(function TableRow({ className, ...props }, ref) {
  return (
    <tr
      ref={ref}
      className={cn("border-b border-[color:var(--line)] transition-colors hover:bg-white/60", className)}
      {...props}
    />
  );
});

const TableHead = React.forwardRef(function TableHead({ className, ...props }, ref) {
  return (
    <th
      ref={ref}
      className={cn("h-12 px-4 text-left align-middle text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[color:var(--muted)]", className)}
      {...props}
    />
  );
});

const TableCell = React.forwardRef(function TableCell({ className, ...props }, ref) {
  return (
    <td ref={ref} className={cn("p-4 align-middle", className)} {...props} />
  );
});

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
