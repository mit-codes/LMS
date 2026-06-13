import { cn } from "@/lib/utils";

const Select = ({ className, children, ...props }) => {
  return (
    <select
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 [&>option]:bg-background",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
};

export { Select };
