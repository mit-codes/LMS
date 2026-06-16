import { cn } from "@/lib/utils";

function Progress({ className, value = 0, ...props }) {
  const clampedValue = Math.min(Math.max(value || 0), 100);
  return (
    <div
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-muted", className)}
      {...props}
    >
      <div
        className="h-full w-full flex-1 rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-700 ease-apple"
        style={{ transform: `translateX(-${100 - clampedValue}%)` }}
      />
    </div>
  );
}

export { Progress };
