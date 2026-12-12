import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const Avatar = forwardRef(({ className, src, alt, fallback, size = "default", ...props }, ref) => {
  const initials = fallback || (alt ? alt.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?');

  const sizes = {
    xs: "h-7 w-7 text-[10px]",
    sm: "h-8 w-8 text-xs",
    default: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
    xl: "h-16 w-16 text-lg",
  };

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex shrink-0 overflow-hidden rounded-full",
        "ring-2 ring-white shadow-soft",
        sizes[size],
        className
      )}
      {...props}
    >
      {src ? (
        <img src={src} alt={alt} className="aspect-square h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[#0f1117] to-[#1e2029] text-amber-400 font-bold border border-amber-500/30">
          {initials}
        </div>
      )}
    </div>
  );
});
Avatar.displayName = "Avatar";

function AvatarStack({ children, className, max = 4 }) {
  const items = Array.isArray(children) ? children.slice(0, max) : [children];
  const remaining = Array.isArray(children) ? Math.max(0, children.length - max) : 0;

  return (
    <div className={cn("flex items-center -space-x-2.5", className)}>
      {items.map((child, i) => (
        <div key={i} className="relative ring-2 ring-white rounded-full" style={{ zIndex: max - i }}>
          {child}
        </div>
      ))}
      {remaining > 0 && (
        <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground ring-2 ring-white">
          +{remaining}
        </div>
      )}
    </div>
  );
}

export { Avatar, AvatarStack };
