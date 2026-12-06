import { TrendingDown, TrendingUp, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

/** 30-day change chip: arrow icon + signed % — never color alone. */
export function ChangeBadge({ pct, dark, className }) {
  if (pct == null || !Number.isFinite(pct)) return null
  const flat = Math.abs(pct) < 0.005
  const up = pct > 0
  const Icon = flat ? Minus : up ? TrendingUp : TrendingDown
  return (
    <span
      title="30-day change"
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
        flat
          ? dark
            ? "bg-white/10 text-neutral-300"
            : "bg-neutral-100 text-neutral-600"
          : up
            ? dark
              ? "bg-emerald-400/15 text-emerald-300"
              : "bg-emerald-50 text-emerald-700"
            : dark
              ? "bg-red-400/15 text-red-300"
              : "bg-red-50 text-red-700",
        className
      )}
    >
      <Icon className="size-3" />
      {up && !flat ? "+" : ""}
      {pct.toFixed(2)}%
    </span>
  )
}
