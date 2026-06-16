import { cn } from "@/lib/utils";

const Select = ({ className, children, ...props }) => {
  return (
    <select
      className={cn(
        "flex h-10 w-full rounded-xl border border-border/60 bg-white/60 px-3.5 py-2 text-sm",
        "transition-all duration-250 ease-apple",
        "focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 focus:bg-white",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "[&>option]:bg-white [&>option]:text-foreground",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
};

export { Select };
