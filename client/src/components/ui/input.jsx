import { cn } from "@/lib/utils";

const Input = ({ className, type, ...props }) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-border/60 bg-white px-3.5 py-2 text-sm",
        "placeholder:text-muted-foreground/40",
        "transition-all duration-200 ease-apple",
        "focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40 focus:bg-white",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
};

export { Input };
