import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors duration-200 ease-apple focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-amber-500/20 bg-amber-500/15 text-amber-800 font-semibold",
        secondary: "border-transparent bg-amber-100 text-amber-900 font-medium",
        outline: "text-foreground border-border/60",
        success: "border-transparent bg-emerald-100 text-emerald-800 font-medium",
        warning: "border-transparent bg-amber-100 text-amber-900 font-medium",
        destructive: "border-transparent bg-destructive/10 text-destructive font-medium",
        info: "border-transparent bg-blue-100 text-blue-800 font-medium",
        orange: "border-transparent bg-orange-100 text-orange-800 font-medium",
        new: "border-transparent bg-blue-50 text-blue-600",
        contacted: "border-transparent bg-purple-50 text-purple-600",
        demo: "border-transparent bg-orange-50 text-orange-600",
        converted: "border-transparent bg-emerald-50 text-emerald-600",
        pending: "border-transparent bg-amber-50 text-amber-600",
        accent: "border-amber-500/30 bg-[#0f1117] text-amber-400 font-semibold",
        trend: "border-transparent bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-[10px] font-bold px-2 py-0.5 shadow-sm",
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
