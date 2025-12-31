import { cn } from "@/lib/utils";

interface FullnessSelectorProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
}

const FULLNESS_OPTIONS = [
  {
    value: 1.0,
    label: "4/4",
    sublabel: "Full",
    fillHeight: "100%",
  },
  {
    value: 0.75,
    label: "3/4",
    sublabel: "75%",
    fillHeight: "75%",
  },
  {
    value: 0.5,
    label: "2/4",
    sublabel: "Half",
    fillHeight: "50%",
  },
  {
    value: 0.25,
    label: "1/4",
    sublabel: "25%",
    fillHeight: "25%",
  },
  {
    value: 0.1,
    label: "< 1/4",
    sublabel: "Nearly Empty",
    fillHeight: "10%",
  },
];

export function FullnessSelector({ value, onChange, className }: FullnessSelectorProps) {
  return (
    <div className={cn("grid grid-cols-3 gap-2 sm:grid-cols-5", className)}>
      {FULLNESS_OPTIONS.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "flex flex-col items-center gap-2 p-3 rounded-md border-2 transition-all hover-elevate active-elevate-2",
            value === option.value
              ? "border-primary bg-primary/5"
              : "border-border bg-card"
          )}
          data-testid={`fullness-option-${option.value}`}
          type="button"
        >
          <div className="relative w-12 h-16 border-2 border-border rounded-sm bg-card overflow-hidden">
            <div
              className={cn(
                "absolute bottom-0 left-0 right-0 transition-all",
                value === option.value ? "bg-primary" : "bg-muted"
              )}
              style={{ height: option.fillHeight }}
            />
          </div>
          
          <div className="text-center">
            <div className={cn(
              "text-sm font-medium",
              value === option.value ? "text-primary" : "text-foreground"
            )}>
              {option.label}
            </div>
            <div className="text-xs text-muted-foreground">
              {option.sublabel}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
