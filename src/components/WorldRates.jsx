import { useMemo, useState } from "react"
import { motion } from "motion/react"
import { LayoutGrid, List, Search, Star, X } from "lucide-react"
import { Flag } from "@/components/Flag"
import { BY_ISO, COUNTRIES, REGIONS, currencyName, currencySymbol } from "@/data/countries"
import { changePct, convert, fmt, pairSeries } from "@/lib/rates"
import { ChangeBadge } from "@/components/Charts"
import { cn } from "@/lib/utils"

const SORTS = {
  name: "Name A–Z",
  high: "Highest amount",
  low: "Lowest amount",
}

export function WorldRates({ baseIso, baseAmount, rates, history, home, pinned, onTogglePin, onPick }) {
  const [q, setQ] = useState("")
  const [region, setRegion] = useState("All")
  const [sort, setSort] = useState("name")
  const [view, setView] = useState("grid")

  const base = BY_ISO[baseIso]
  const homeCur = BY_ISO[home].cur
  const amount = Number.isFinite(baseAmount) ? baseAmount : 0

  const rows = useMemo(() => {
    const query = q.trim().toLowerCase()
    let list = COUNTRIES.map((c) => ({
      ...c,
      value: convert(amount, base.cur, c.cur, rates),
      unit: convert(1, base.cur, c.cur, rates),
      inHome: convert(1, c.cur, homeCur, rates),
      pct: changePct(pairSeries(history, base.cur, c.cur, rates)),
    })).filter((c) => {
      if (region === "Pinned" && !pinned.includes(c.iso)) return false
      if (region !== "All" && region !== "Pinned" && c.region !== region) return false
      if (!query) return true
      return (
        c.name.toLowerCase().includes(query) ||
        c.cur.toLowerCase().includes(query) ||
        currencyName(c.cur).toLowerCase().includes(query)
      )
    })
    if (sort === "name") {
      // home country first, then pinned, then A–Z
      const rank = (c) => (c.iso === home ? 0 : pinned.includes(c.iso) ? 1 : 2)
      list.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
    } else {
      const dir = sort === "high" ? -1 : 1
      list.sort((a, b) => ((a.unit ?? Infinity) - (b.unit ?? Infinity)) * dir)
    }
    return list
  }, [q, region, sort, amount, base.cur, rates, history, pinned, home, homeCur])

  const tabs = ["All", ...REGIONS, "Pinned"]

  return (
    <section id="world" className="mx-auto max-w-6xl scroll-mt-16 border-t border-neutral-200 px-5 pt-20 pb-24">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-500">All countries</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
            <span className="tabular-nums">
              {currencySymbol(base.cur)}
              {fmt(amount, base.cur)}
            </span>{" "}
            {base.cur} in every country
          </h2>
        </div>
        <p className="max-w-sm text-sm text-neutral-500 md:text-right">
          What your {currencyName(base.cur)} is worth in all {COUNTRIES.length} countries. Select one to open it in
          the converter.
        </p>
      </div>

      {/* Controls */}
      <div className="sticky top-16 z-30 -mx-5 mt-8 bg-white/90 px-5 py-3 backdrop-blur-xl">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search country or currency…"
              className="h-10 w-full rounded-full border border-neutral-200 bg-white pr-9 pl-10 text-sm outline-none transition focus:border-neutral-950"
            />
            {q && (
              <button
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-neutral-400 hover:text-neutral-950"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setRegion(t)}
                className={cn(
                  "relative h-9 shrink-0 rounded-full px-3.5 text-sm transition-colors",
                  region === t ? "font-medium text-white" : "text-neutral-600 hover:bg-neutral-100"
                )}
              >
                {region === t && (
                  <motion.span
                    layoutId="region-pill"
                    className="absolute inset-0 rounded-full bg-neutral-950"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
                  />
                )}
                <span className="relative flex items-center gap-1">
                  {t === "Pinned" && <Star className="size-3" />}
                  {t}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="h-9 flex-1 rounded-full border border-neutral-200 bg-white px-3 text-sm outline-none lg:flex-none"
            >
              {Object.entries(SORTS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
            <div className="flex rounded-full border border-neutral-200 p-0.5">
              {[
                ["grid", LayoutGrid],
                ["list", List],
              ].map(([v, Icon]) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  aria-label={`${v} view`}
                  className={cn(
                    "grid size-8 place-items-center rounded-full transition",
                    view === v ? "bg-neutral-950 text-white" : "text-neutral-500 hover:text-neutral-950"
                  )}
                >
                  <Icon className="size-3.5" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 mb-4 text-sm text-neutral-500">
        Showing <span className="font-semibold text-neutral-950">{rows.length}</span> of {COUNTRIES.length}{" "}
        countries
      </p>

      {!rates ? (
        <div className="grid gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse bg-neutral-50" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 py-16 text-center text-sm text-neutral-500">
          {region === "Pinned" ? "No pinned countries yet — tap the star on any card." : "No countries match your search."}
        </div>
      ) : view === "grid" ? (
        <div className="grid gap-px overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-200 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((c) => (
            <RateCard
              key={c.iso}
              c={c}
              home={home}
              homeCur={homeCur}
              pinned={pinned.includes(c.iso)}
              onTogglePin={onTogglePin}
              onPick={onPick}
            />
          ))}
          {/* white fillers so a partial last row has no grey holes (2 cols @sm, 4 cols @lg) */}
          {[0, 1, 2].map((i) => {
            const fill2 = (2 - (rows.length % 2)) % 2
            const fill4 = (4 - (rows.length % 4)) % 4
            return (
              <div
                key={`fill-${i}`}
                aria-hidden
                className={cn("hidden bg-white", i < fill2 && "sm:block", i < fill4 ? "lg:block" : "lg:hidden")}
              />
            )
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white">
          {rows.map((c) => (
            <RateRow
              key={c.iso}
              c={c}
              base={base}
              homeIso={home}
              pinned={pinned.includes(c.iso)}
              onTogglePin={onTogglePin}
              onPick={onPick}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function PinButton({ iso, pinned, onTogglePin, dark }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onTogglePin(iso)
      }}
      aria-label={pinned ? "Unpin" : "Pin"}
      className={cn(
        "grid size-8 place-items-center rounded-full transition",
        dark ? "hover:bg-white/10" : "hover:bg-neutral-100",
        pinned ? (dark ? "text-white" : "text-neutral-950") : dark ? "text-neutral-500" : "text-neutral-300"
      )}
    >
      <Star className={cn("size-4", pinned && "fill-current")} />
    </button>
  )
}

function RateCard({ c, home: homeIso, homeCur, pinned, onTogglePin, onPick }) {
  const home = c.iso === homeIso
  const missing = c.value == null
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !missing && onPick(c.iso)}
      onKeyDown={(e) => e.key === "Enter" && !missing && onPick(c.iso)}
      className={cn(
        "flex cursor-pointer flex-col p-5 transition-colors",
        home ? "bg-neutral-950 text-white" : "bg-white hover:bg-neutral-50",
        missing && "cursor-default opacity-60"
      )}
    >
      <div className="flex items-center gap-3">
        <Flag iso={c.iso} className="h-6 w-8 rounded" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{c.name}</p>
          <p className={cn("truncate text-xs", home ? "text-neutral-400" : "text-neutral-500")}>
            {currencyName(c.cur)}
          </p>
        </div>
        <PinButton iso={c.iso} pinned={pinned} onTogglePin={onTogglePin} dark={home} />
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <p className="min-w-0 truncate text-xl font-semibold tracking-tight tabular-nums">
          {missing ? "N/A" : fmt(c.value, c.cur)}{" "}
          <span className={cn("text-sm font-normal", home ? "text-neutral-400" : "text-neutral-500")}>{c.cur}</span>
        </p>
        <ChangeBadge pct={c.pct} dark={home} />
      </div>
      <p className={cn("mt-1 truncate text-xs tabular-nums", home ? "text-neutral-400" : "text-neutral-500")}>
        {c.cur === homeCur ? "Your currency" : `1 ${c.cur} = ${fmt(c.inHome, homeCur)} ${homeCur}`}
      </p>
    </div>
  )
}

function RateRow({ c, base, homeIso, pinned, onTogglePin, onPick }) {
  const missing = c.value == null
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => !missing && onPick(c.iso)}
      onKeyDown={(e) => e.key === "Enter" && !missing && onPick(c.iso)}
      className={cn(
        "flex cursor-pointer items-center gap-3 border-b border-neutral-100 px-4 py-3 transition last:border-0 hover:bg-neutral-50",
        c.iso === homeIso && "bg-neutral-50",
        missing && "opacity-60"
      )}
    >
      <Flag iso={c.iso} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{c.name}</p>
        <p className="truncate text-xs text-neutral-500 sm:hidden">{c.cur}</p>
      </div>
      <p className="hidden w-48 truncate text-xs text-neutral-500 sm:block">{currencyName(c.cur)}</p>
      <p className="hidden w-40 text-right text-xs text-neutral-500 tabular-nums md:block">
        1 {base.cur} = {fmt(c.unit, c.cur)}
      </p>
      <p className="w-36 text-right text-sm font-semibold tabular-nums sm:w-44">
        {missing ? "N/A" : `${fmt(c.value, c.cur)} `}
        <span className="font-mono text-[11px] font-medium text-neutral-400">{c.cur}</span>
      </p>
      <PinButton iso={c.iso} pinned={pinned} onTogglePin={onTogglePin} />
    </div>
  )
}
