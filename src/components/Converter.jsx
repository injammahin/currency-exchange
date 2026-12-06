import { useState } from "react"
import { motion } from "motion/react"
import { ArrowDownUp, Check, Copy, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { CountryPicker } from "@/components/CountryPicker"
import { BY_ISO, countryName, currencyName, currencySymbol } from "@/data/countries"
import { t } from "@/i18n"
import { convert, fmt, timeAgo } from "@/lib/rates"
import { cn } from "@/lib/utils"

function sanitize(v) {
  let s = v.replace(/,/g, "").replace(/[^\d.]/g, "")
  const i = s.indexOf(".")
  if (i !== -1) s = s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, "")
  return s.slice(0, 15)
}

function Field({ label, iso, onIso, value, onValue, rates, active }) {
  const c = BY_ISO[iso]
  return (
    <div
      className={cn(
        "rounded-2xl border bg-white px-4 pt-3 pb-4 transition-[border-color,box-shadow]",
        active ? "border-neutral-950 shadow-[0_0_0_3px_rgba(10,10,10,0.06)]" : "border-neutral-200 hover:border-neutral-300"
      )}
    >
      <p className="text-sm text-neutral-500">{label}</p>
      <div className="mt-1 flex items-center gap-3">
        <label className="flex min-w-0 flex-1 items-baseline gap-1.5">
          <span className="text-xl text-neutral-400">{currencySymbol(c.cur)}</span>
          <input
            inputMode="decimal"
            value={value}
            onChange={(e) => onValue(sanitize(e.target.value))}
            placeholder="0"
            aria-label={`${label} ${c.cur}`}
            className="w-full min-w-0 bg-transparent text-3xl font-semibold tracking-tight text-neutral-950 tabular-nums outline-none placeholder:text-neutral-300"
          />
        </label>
        <CountryPicker value={iso} onChange={onIso} title={t("pick_title", { label })} rates={rates} />
      </div>
      <p className="mt-1.5 truncate text-sm text-neutral-500">
        {currencyName(c.cur)} · {countryName(c.iso)}
      </p>
    </div>
  )
}

/** The tool: two fields, swap, rate summary, actions. */
export function ConverterCard({
  fromIso,
  toIso,
  setFromIso,
  setToIso,
  fromValue,
  toValue,
  fromNum,
  toNum,
  onFromValue,
  onToValue,
  onQuick,
  side,
  onSwap,
  rates,
  time,
  loading,
  onRefresh,
}) {
  const from = BY_ISO[fromIso]
  const to = BY_ISO[toIso]
  const unit = convert(1, from.cur, to.cur, rates)
  const inverse = convert(1, to.cur, from.cur, rates)
  const [copied, setCopied] = useState(false)

  const copy = () => {
    const text = `${fmt(fromNum, from.cur)} ${from.cur} = ${fmt(toNum, to.cur)} ${to.cur}`
    navigator.clipboard?.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
    toast.success(t("copied_toast"), { description: text })
  }

  return (
    <div className="rounded-3xl border border-neutral-200 bg-neutral-50/80 p-2 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_32px_64px_-32px_rgba(0,0,0,0.18)]">
      <div className="flex items-center justify-between px-3 pt-2 pb-3">
        <p className="text-sm font-medium text-neutral-950">{t("converter")}</p>
        <p className="flex items-center gap-1.5 text-sm text-neutral-500">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          {t("updated", { ago: timeAgo(time) || "—" })}
        </p>
      </div>

      <div className="relative space-y-2">
        <Field label={t("you_have")} iso={fromIso} onIso={setFromIso} value={fromValue} onValue={onFromValue} rates={rates} active={side === "from"} />
        <motion.button
          type="button"
          onClick={onSwap}
          whileTap={{ rotate: 180, scale: 0.92 }}
          aria-label={t("swap")}
          className="absolute top-1/2 left-1/2 z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-neutral-50 bg-neutral-950 text-white transition-colors hover:bg-neutral-800"
        >
          <ArrowDownUp className="size-4" />
        </motion.button>
        <Field label={t("you_get")} iso={toIso} onIso={setToIso} value={toValue} onValue={onToValue} rates={rates} active={side === "to"} />
      </div>

      <div className="flex flex-wrap gap-1.5 px-2 pt-3">
        {[100, 500, 1000, 5000, 10000].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onQuick(n)}
            className="h-8 rounded-full border border-neutral-200 bg-white px-3 text-sm text-neutral-700 tabular-nums transition hover:border-neutral-400 hover:text-neutral-950"
          >
            {n.toLocaleString("en-US")}
          </button>
        ))}
      </div>

      <dl className="mx-2 mt-3 divide-y divide-neutral-200 border-t border-neutral-200 text-sm tabular-nums">
        <div className="flex justify-between py-2.5">
          <dt className="text-neutral-500">{t("rate")}</dt>
          <dd className="font-medium text-neutral-950">
            1 {from.cur} = {fmt(unit, to.cur)} {to.cur}
          </dd>
        </div>
        <div className="flex justify-between py-2.5">
          <dt className="text-neutral-500">{t("inverse")}</dt>
          <dd className="text-neutral-950">
            1 {to.cur} = {fmt(inverse, from.cur)} {from.cur}
          </dd>
        </div>
      </dl>

      <div className="flex gap-2 p-2 pt-1">
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-950 text-sm font-medium text-white transition hover:bg-neutral-800"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? t("copied") : t("copy")}
        </button>
        <button
          type="button"
          onClick={onRefresh}
          aria-label={t("refresh")}
          className="grid size-11 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-700 transition hover:border-neutral-400"
        >
          <RefreshCw className={cn("size-4", loading && "animate-spin")} />
        </button>
      </div>
    </div>
  )
}
