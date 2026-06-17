import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-200 ease-apple focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/10 text-primary",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "text-foreground border-border/60",
        success: "border-transparent bg-success-light text-success-foreground",
        warning: "border-transparent bg-warning-light text-warning-foreground",
        destructive: "border-transparent bg-destructive/10 text-destructive",
        info: "border-transparent bg-info-light text-info-foreground",
        orange: "border-transparent bg-orange-light text-orange-foreground",
        new: "border-transparent bg-blue-50 text-blue-600",
        contacted: "border-transparent bg-purple-50 text-purple-600",
        demo: "border-transparent bg-orange-50 text-orange-600",
        converted: "border-transparent bg-emerald-50 text-emerald-600",
        pending: "border-transparent bg-amber-50 text-amber-600",
        accent: "border-transparent bg-accent/15 text-primary",
        trend: "border-transparent bg-primary text-primary-foreground text-[10px] font-semibold px-2 py-0.5",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({ className, variant, ...props }) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
