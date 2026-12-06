import { useMemo, useState } from "react"
import { Check, ChevronDown, Search } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Flag } from "@/components/Flag"
import { BY_ISO, COUNTRIES, POPULAR, countryName, currencyName } from "@/data/countries"
import { t } from "@/i18n"
import { cn } from "@/lib/utils"

function matches(c, q) {
  if (!q) return true
  return (
    c.name.toLowerCase().includes(q) ||
    countryName(c.iso).toLowerCase().includes(q) ||
    c.cur.toLowerCase().includes(q) ||
    currencyName(c.cur).toLowerCase().includes(q) ||
    c.iso.toLowerCase() === q
  )
}

export function CountryPicker({ value, onChange, title, rates }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState("")
  const current = BY_ISO[value]
  const query = q.trim().toLowerCase()

  const list = useMemo(() => COUNTRIES.filter((c) => matches(c, query)), [query])
  const popular = useMemo(() => POPULAR.map((i) => BY_ISO[i]), [])

  const pick = (iso) => {
    onChange(iso)
    setOpen(false)
    setQ("")
  }

  const Row = ({ c }) => {
    const unavailable = rates && !rates[c.cur]
    return (
      <button
        type="button"
        disabled={unavailable}
        onClick={() => pick(c.iso)}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors",
          "hover:bg-neutral-100 focus-visible:bg-neutral-100 focus-visible:outline-none disabled:opacity-40",
          c.iso === value && "bg-neutral-100"
        )}
      >
        <Flag iso={c.iso} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-neutral-950">{countryName(c.iso)}</span>
          <span className="block truncate text-xs text-neutral-500">
            {unavailable ? t("rate_unavailable") : currencyName(c.cur)}
          </span>
        </span>
        <span className="font-mono text-xs font-medium text-neutral-500">{c.cur}</span>
        {c.iso === value && <Check className="size-4 text-neutral-950" />}
      </button>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (!o) setQ("")
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`${title} — ${countryName(current.iso)}`}
          className="group flex h-10 shrink-0 items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 pr-2.5 pl-1.5 transition-colors hover:border-neutral-400 hover:bg-white"
        >
          <Flag iso={current.iso} className="size-7 rounded-full" />
          <span className="text-sm font-semibold text-neutral-950">{current.cur}</span>
          <ChevronDown className="size-4 text-neutral-500" />
        </button>
      </DialogTrigger>

      <DialogContent className="gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-neutral-100 px-5 pt-5 pb-4 text-start">
          <DialogTitle className="text-base">{title}</DialogTitle>
          <DialogDescription className="text-xs">
            {t("pick_desc", { n: COUNTRIES.length })}
          </DialogDescription>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && list[0]) pick(list[0].iso)
              }}
              placeholder={t("pick_ph")}
              className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 pr-3 ps-10 pe-3 text-sm outline-none transition focus:border-neutral-950 focus:bg-white"
            />
          </div>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto overscroll-contain p-2">
          {!query && (
            <>
              <p className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                {t("popular")}
              </p>
              {popular.map((c) => (
                <Row key={`p-${c.iso}`} c={c} />
              ))}
              <p className="px-3 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                {t("all_countries")}
              </p>
            </>
          )}
          {list.map((c) => (
            <Row key={c.iso} c={c} />
          ))}
          {list.length === 0 && (
            <p className="py-10 text-center text-sm text-neutral-500">{t("no_match", { q })}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
