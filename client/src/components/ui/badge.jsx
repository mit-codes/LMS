import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-secondary text-secondary-foreground",
        outline: "text-foreground",
        success: "border-transparent bg-success-light text-success-foreground",
        warning: "border-transparent bg-warning-light text-warning-foreground",
        destructive: "border-transparent bg-destructive/10 text-destructive",
        info: "border-transparent bg-info-light text-info-foreground",
        orange: "border-transparent bg-orange-light text-orange-foreground",
        new: "border-transparent bg-blue-100 text-blue-700",
        contacted: "border-transparent bg-purple-100 text-purple-700",
        demo: "border-transparent bg-orange-100 text-orange-700",
        converted: "border-transparent bg-green-100 text-green-700",
        pending: "border-transparent bg-yellow-100 text-yellow-700",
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
