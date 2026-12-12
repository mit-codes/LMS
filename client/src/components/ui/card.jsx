import { cn } from "@/lib/utils";

function Card({ className, hover = false, ...props }) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-white text-slate-900 border border-slate-200/80 shadow-card transition-all duration-300 ease-apple",
        hover && "hover:shadow-card-hover hover:-translate-y-0.5 hover:border-amber-400/50 cursor-pointer",
        className
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }) {
  return (
    <div className={cn("flex flex-col space-y-1.5 p-6 pb-3", className)} {...props} />
  );
}

function CardTitle({ className, ...props }) {
  return (
    <h3
      className={cn("font-heading text-base font-semibold leading-none tracking-tight", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }) {
  return (
    <p className={cn("text-sm text-muted-foreground/70", className)} {...props} />
  );
}

function CardContent({ className, ...props }) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}

function CardFooter({ className, ...props }) {
  return (
    <div className={cn("flex items-center p-6 pt-0", className)} {...props} />
  );
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };
