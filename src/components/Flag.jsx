import { cn } from "@/lib/utils"
import { flagUrl } from "@/data/countries"

export function Flag({ iso, className }) {
  return (
    <span
      className={cn(
        "relative inline-block shrink-0 overflow-hidden rounded-[5px] bg-neutral-100 ring-1 ring-black/10",
        "h-5 w-7",
        className
      )}
    >
      <img
        src={flagUrl(iso, 80)}
        srcSet={`${flagUrl(iso, 160)} 2x`}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover"
      />
    </span>
  )
}
