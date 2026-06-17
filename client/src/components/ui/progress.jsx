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

function SemiCircleProgress({ value = 0, size = 120, strokeWidth = 10, className }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = Math.PI * radius;
  const clampedValue = Math.min(Math.max(value || 0), 100);
  const offset = circumference - (clampedValue / 100) * circumference;

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      <svg width={size} height={size / 2 + strokeWidth} className="overflow-visible">
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="#e8f0ea"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <path
          d={`M ${strokeWidth / 2} ${size / 2} A ${radius} ${radius} 0 0 1 ${size - strokeWidth / 2} ${size / 2}`}
          fill="none"
          stroke="url(#gaugeGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-apple"
        />
        <defs>
          <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#235347" />
            <stop offset="100%" stopColor="#8eb69b" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-end justify-center pb-0.5">
        <span className="text-lg font-display font-bold text-foreground">{clampedValue}%</span>
      </div>
    </div>
  );
}

export { Progress, SemiCircleProgress };
