import { useCallback, useEffect, useState } from "react"
import { motion } from "motion/react"
import { AlertCircle, ArrowRight, RefreshCw } from "lucide-react"
import { Toaster } from "@/components/ui/sonner"
import { ConverterCard } from "@/components/Converter"
import { WorldRates } from "@/components/WorldRates"
import { Flag } from "@/components/Flag"
import { ChangeBadge } from "@/components/Charts"
import { CountryPicker } from "@/components/CountryPicker"
import { BY_ISO, COUNTRIES, CURRENCIES, MAJORS, currencyName, currencyPlural, currencySymbol } from "@/data/countries"
import { useHomeCountry } from "@/lib/geo"
import { changePct, convert, fmt, pairSeries, timeAgo, toInputString, useHistory, useRates } from "@/lib/rates"
import { cn } from "@/lib/utils"
import { PairDetails, PopularLinks } from "@/components/PairDetails"
import {
  CUR_HOME,
  homeDescription,
  homeTitle,
  pairDescription,
  pairH1,
  pairTitle,
  parsePairPath,
  pathFor,
} from "@/lib/seo"

/** Update title, description, canonical and social tags in <head>. */
function setHead({ title, description, url }) {
  document.title = title
  const set = (selector, attr, value, create) => {
    let el = document.head.querySelector(selector)
    if (!el) {
      el = document.createElement(create.tag)
      Object.entries(create.attrs).forEach(([k, v]) => el.setAttribute(k, v))
      document.head.appendChild(el)
    }
    el.setAttribute(attr, value)
  }
  set('meta[name="description"]', "content", description, { tag: "meta", attrs: { name: "description" } })
  set('link[rel="canonical"]', "href", url, { tag: "link", attrs: { rel: "canonical" } })
  set('meta[property="og:title"]', "content", title, { tag: "meta", attrs: { property: "og:title" } })
  set('meta[property="og:description"]', "content", description, { tag: "meta", attrs: { property: "og:description" } })
  set('meta[property="og:url"]', "content", url, { tag: "meta", attrs: { property: "og:url" } })
  set('meta[name="twitter:title"]', "content", title, { tag: "meta", attrs: { name: "twitter:title" } })
  set('meta[name="twitter:description"]', "content", description, { tag: "meta", attrs: { name: "twitter:description" } })
}

function usePinned() {
  const [pinned, setPinned] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mudra:pinned")) ?? ["AE", "SA", "US", "GB", "MY"]
    } catch {
      return ["AE", "SA", "US", "GB", "MY"]
    }
  })
  useEffect(() => localStorage.setItem("mudra:pinned", JSON.stringify(pinned)), [pinned])
  const toggle = useCallback(
    (iso) => setPinned((p) => (p.includes(iso) ? p.filter((x) => x !== iso) : [...p, iso])),
    []
  )
  return [pinned, toggle]
}

const scrollToConverter = () =>
  document.getElementById("convert")?.scrollIntoView({ behavior: "smooth", block: "center" })

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] },
})

export default function App() {
  const { rates, time, loading, error, refresh } = useRates()
  const history = useHistory(CURRENCIES)
  const [pinned, togglePin] = usePinned()

  // Home country comes from the visitor's IP (or their manual choice)
  const { home, setHome, resetToAuto, source } = useHomeCountry()
  const homeC = BY_ISO[home]
  const defaultFrom = homeC.cur === "USD" ? "DE" : "US"

  // A pair page like /usd-to-inr wins over geo; otherwise 1 USD → home currency
  const [routePair] = useState(() => parsePairPath(window.location.pathname))
  const [fromIso, setFromIso] = useState(routePair ? CUR_HOME[routePair.from] : defaultFrom)
  const [toIso, setToIso] = useState(routePair ? CUR_HOME[routePair.to] : home)
  const [input, setInput] = useState("1")
  const [side, setSide] = useState("from") // which field the user typed in

  // When the home country changes (IP detected / user switched), re-focus the converter on it
  const [pairHome, setPairHome] = useState(home)
  if (pairHome !== home) {
    setPairHome(home)
    if (!routePair) {
      setFromIso(defaultFrom)
      setToIso(home)
      setSide("from")
      setInput("1")
    }
  }

  const today = MAJORS.filter((iso) => BY_ISO[iso].cur !== homeC.cur).slice(0, 6)
  const homeSym = currencySymbol(homeC.cur)

  const from = BY_ISO[fromIso]
  const to = BY_ISO[toIso]
  const typed = parseFloat(input)
  const typedNum = Number.isFinite(typed) ? typed : 0

  const fromAmount = side === "from" ? typedNum : convert(typedNum, to.cur, from.cur, rates)
  const toAmount = side === "to" ? typedNum : convert(typedNum, from.cur, to.cur, rates)
  const fromValue = side === "from" ? input : toInputString(fromAmount)
  const toValue = side === "to" ? input : toInputString(toAmount)

  const baseIso = side === "from" ? fromIso : toIso
  const baseAmount = side === "from" ? fromAmount : toAmount

  // Keep URL + <head> in sync with the pair (shareable, indexable). The plain home page stays "/".
  const isDefaultHome = !routePair && fromIso === defaultFrom && toIso === home
  const pairUrl = isDefaultHome ? "/" : pathFor(from.cur, to.cur)
  const unitRate = convert(1, from.cur, to.cur, rates)
  useEffect(() => {
    if (from.cur === to.cur) return
    if (window.location.pathname !== pairUrl) window.history.replaceState(null, "", pairUrl)
    const title = isDefaultHome ? homeTitle() : pairTitle(from.cur, to.cur)
    const desc = isDefaultHome ? homeDescription() : pairDescription(from.cur, to.cur, unitRate)
    setHead({ title, description: desc, url: window.location.origin + pairUrl })
  }, [pairUrl, isDefaultHome, from.cur, to.cur, unitRate])

  const loadPair = (iso) => {
    setFromIso(iso)
    setToIso(home)
    setSide("from")
    scrollToConverter()
  }

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <Toaster position="top-center" />

      {/* ───────── Header ───────── */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a href="#" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-neutral-950 text-base font-semibold text-white">
              M
            </span>
            <span className="text-base font-semibold tracking-tight">Mudra</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-neutral-500 md:flex">
            <a href="#convert" className="transition-colors hover:text-neutral-950">
              Converter
            </a>
            <a href="#world" className="transition-colors hover:text-neutral-950">
              All countries
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refresh(true)}
              aria-label="Refresh rates"
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm text-neutral-500 transition-colors hover:text-neutral-950 sm:inline-flex"
            >
              <span className={cn("size-1.5 rounded-full", error ? "bg-red-500" : "bg-emerald-500")} />
              {loading ? "Updating…" : error ? "Offline" : timeAgo(time) || "Live"}
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            </button>
            {source === "manual" && (
              <button
                onClick={resetToAuto}
                title="Detect my country automatically"
                className="h-10 rounded-full px-3 text-sm text-neutral-500 transition-colors hover:text-neutral-950"
              >
                Auto
              </button>
            )}
            <CountryPicker value={home} onChange={setHome} title="Your country" rates={rates} />
          </div>
        </div>
      </header>

      {/* ───────── Hero ───────── */}
      <section className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-neutral-50 to-white" />

        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-20 lg:grid-cols-[1fr_440px] lg:gap-x-20 lg:pt-20">
          {/* Headline */}
          <motion.div {...fade()} className="lg:col-start-1 lg:row-start-1">
            <p className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1 pr-3 pl-1.5 text-sm text-neutral-600">
              <Flag iso={home} className="h-4 w-6 rounded-full" />
              Live exchange rates for {homeC.name}
            </p>
            <h1 className="mt-6 max-w-xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl">
              {isDefaultHome ? `Every currency in the world, in ${currencyPlural(homeC.cur)}.` : pairH1(from.cur, to.cur)}
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-neutral-500">
              {isDefaultHome
                ? `Convert between ${homeC.name} and ${COUNTRIES.length} countries at the real mid-market rate. Free, instant, no sign-up.`
                : `Convert ${from.cur} to ${to.cur} at the live mid-market rate${
                    unitRate ? ` — 1 ${from.cur} = ${fmt(unitRate, to.cur)} ${to.cur}` : ""
                  }. Free, instant, no sign-up.`}
            </p>
          </motion.div>

          {/* Converter */}
          <motion.div
            {...fade(0.1)}
            id="convert"
            className="scroll-mt-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"
          >
            {error && !rates && (
              <div className="mb-3 flex items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="size-4 shrink-0" />
                <span className="flex-1">Couldn’t load live rates.</span>
                <button onClick={() => refresh(true)} className="font-medium underline underline-offset-4">
                  Retry
                </button>
              </div>
            )}
            <ConverterCard
              fromIso={fromIso}
              toIso={toIso}
              setFromIso={setFromIso}
              setToIso={setToIso}
              fromValue={fromValue}
              toValue={toValue}
              fromNum={fromAmount}
              toNum={toAmount}
              onFromValue={(v) => {
                setSide("from")
                setInput(v)
              }}
              onToValue={(v) => {
                setSide("to")
                setInput(v)
              }}
              onQuick={(n) => {
                setSide("from")
                setInput(String(n))
              }}
              side={side}
              onSwap={() => {
                setFromIso(toIso)
                setToIso(fromIso)
              }}
              rates={rates}
              time={time}
              loading={loading}
              onRefresh={() => refresh(true)}
            />
          </motion.div>

          {/* Today in home currency */}
          <motion.div {...fade(0.2)} className="lg:col-start-1 lg:row-start-2">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold">Today in {currencyPlural(homeC.cur)}</h2>
              <p className="text-sm text-neutral-500">Value of 1 unit · 30-day change</p>
            </div>
            <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
              {today.map((iso) => {
                const c = BY_ISO[iso]
                const v = convert(1, c.cur, homeC.cur, rates)
                const active = fromIso === iso && toIso === home
                return (
                  <li key={iso}>
                    <button
                      onClick={() => loadPair(iso)}
                      className={cn(
                        "group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-xl px-3 py-3.5 text-left transition-colors",
                        active ? "text-neutral-950" : "hover:bg-neutral-50"
                      )}
                    >
                      <Flag iso={iso} className="h-6 w-8 rounded" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{currencyName(c.cur)}</span>
                        <span className="block text-sm text-neutral-500">{c.cur}</span>
                      </span>
                      <ChangeBadge pct={changePct(pairSeries(history, c.cur, homeC.cur, rates))} />
                      <span className="w-28 text-right text-base font-semibold tabular-nums">
                        {homeSym}{v ? fmt(v, homeC.cur) : "—"}
                      </span>
                      <ArrowRight
                        className={cn(
                          "size-4 transition",
                          active ? "text-neutral-950" : "text-neutral-300 group-hover:translate-x-0.5 group-hover:text-neutral-950"
                        )}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>

            <dl className="mt-8 grid grid-cols-3 gap-6">
              {[
                [String(COUNTRIES.length), "Countries"],
                [String(CURRENCIES.length), "Currencies"],
                ["Hourly", "Rate updates"],
              ].map(([v, k]) => (
                <div key={k}>
                  <dd className="text-2xl font-semibold tracking-tight">{v}</dd>
                  <dt className="mt-0.5 text-sm text-neutral-500">{k}</dt>
                </div>
              ))}
            </dl>
          </motion.div>
        </div>
      </section>

      {/* ───────── All countries ───────── */}
      <WorldRates
        baseIso={baseIso}
        baseAmount={baseAmount}
        rates={rates}
        history={history}
        home={home}
        pinned={pinned}
        onTogglePin={togglePin}
        onPick={(iso) => {
          // keep the amount being viewed; convert it into the picked country
          if (side === "to") {
            setFromIso(toIso)
            setSide("from")
          }
          setToIso(iso)
          scrollToConverter()
        }}
      />

      {/* ───────── Pair details (SEO content) ───────── */}
      {from.cur !== to.cur && (
        <>
          <PairDetails from={from.cur} to={to.cur} rates={rates} />
          <PopularLinks from={from.cur} to={to.cur} />
        </>
      )}

      {/* ───────── Footer ───────── */}
      <footer className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-neutral-950 font-semibold text-white">M</span>
              <span className="font-semibold">Mudra</span>
            </div>
            <p className="mt-3 text-sm text-neutral-500">The simplest way to see what money is worth, wherever you are.</p>
          </div>
          <p className="max-w-md text-sm text-neutral-500 md:text-right">
            Mid-market reference rates; your bank or exchange house may differ.
            <br />
            Last updated{" "}
            {time ? new Date(time).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—"}.
          </p>
        </div>
      </footer>
    </div>
  )
}
