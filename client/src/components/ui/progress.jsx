import { cn } from "@/lib/utils";

function Progress({ className, value = 0, ...props }) {
  const clampedValue = Math.min(Math.max(value || 0), 100);
  return (
    <div
      className={cn("relative h-4 w-full overflow-hidden rounded-full bg-secondary", className)}
      {...props}
    >
      <div
        className="h-full w-full flex-1 bg-primary transition-all duration-500 ease-in-out"
        style={{ transform: `translateX(-${100 - clampedValue}%)` }}
      />
    </div>
  );
}

export { Progress };
