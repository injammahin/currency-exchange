import { useCallback, useEffect, useState } from "react"
import { motion } from "motion/react"
import { AlertCircle, ArrowRight, Globe, RefreshCw, X } from "lucide-react"
import { Toaster } from "@/components/ui/sonner"
import { ConverterCard } from "@/components/Converter"
import { WorldRates } from "@/components/WorldRates"
import { Flag } from "@/components/Flag"
import { ChangeBadge } from "@/components/Charts"
import { CountryPicker } from "@/components/CountryPicker"
import { PairDetails, PopularLinks } from "@/components/PairDetails"
import {
  BY_ISO,
  COUNTRIES,
  CURRENCIES,
  MAJORS,
  countryName,
  currencyName,
  currencyPlural,
  currencySymbol,
} from "@/data/countries"
import { LANGS, LANG_CODES, getLang, t } from "@/i18n"
import { useHomeCountry } from "@/lib/geo"
import { changePct, convert, fmt, pairSeries, timeAgo, toInputString, useHistory, useRates } from "@/lib/rates"
import {
  CUR_HOME,
  amountDescription,
  amountTitle,
  hasPairPage,
  homeDescription,
  homePath,
  homeTitle,
  hubDescription,
  hubTitle,
  pairDescription,
  pairH1,
  pairTitle,
  parseRoute,
  pathFor,
} from "@/lib/seo"
import { cn } from "@/lib/utils"

/** Update title, description, canonical and social tags in <head>. */
function setHead({ title, description, url, dropAlternates }) {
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
  // hreflang links describe the prerendered URL only; drop them once the user navigates to another pair
  if (dropAlternates) document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove())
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

/** On English pages, offer the visitor's browser language (never auto-redirect — that hurts SEO). */
function useLangSuggestion() {
  const [lang] = useState(() => {
    if (getLang() !== "en" || localStorage.getItem("mudra:lang-dismissed")) return null
    for (const l of navigator.languages ?? [navigator.language]) {
      const code = l?.slice(0, 2).toLowerCase()
      if (code === "en") return null
      if (LANGS[code]) return code
    }
    return null
  })
  const [open, setOpen] = useState(!!lang)
  const dismiss = () => {
    localStorage.setItem("mudra:lang-dismissed", "1")
    setOpen(false)
  }
  return { lang: open ? lang : null, dismiss }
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
  const suggestion = useLangSuggestion()
  const lang = getLang()

  // Home country comes from the visitor's IP (or their manual choice)
  const { home, setHome, resetToAuto, source } = useHomeCountry()
  const homeC = BY_ISO[home]
  const defaultFrom = homeC.cur === "USD" ? "DE" : "US"

  // The URL decides the starting state: /usd-to-inr, /100-usd-to-inr, /currency/inr — otherwise 1 USD → home
  const [route] = useState(() => parseRoute(window.location.pathname))
  const hubTo = (h) => (BY_ISO[h].cur === route.cur ? (route.cur === "USD" ? "DE" : "US") : h)
  const [fromIso, setFromIso] = useState(() =>
    route.type === "pair" || route.type === "amount"
      ? CUR_HOME[route.from]
      : route.type === "hub"
        ? CUR_HOME[route.cur]
        : defaultFrom
  )
  const [toIso, setToIso] = useState(() =>
    route.type === "pair" || route.type === "amount" ? CUR_HOME[route.to] : route.type === "hub" ? hubTo(home) : home
  )
  const [input, setInput] = useState(route.type === "amount" ? String(route.amount) : "1")
  const [side, setSide] = useState("from") // which field the user typed in

  // When the home country changes (IP detected / user switched), re-focus the converter on it
  const [pairHome, setPairHome] = useState(home)
  if (pairHome !== home) {
    setPairHome(home)
    if (route.type === "home") {
      setFromIso(defaultFrom)
      setToIso(home)
      setSide("from")
      setInput("1")
    } else if (route.type === "hub" && BY_ISO[fromIso].cur === route.cur) {
      setToIso(hubTo(home))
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
  const unitRate = convert(1, from.cur, to.cur, rates)

  // Is the visitor still looking at the page the URL describes?
  const view = (() => {
    if (route.type === "hub" && from.cur === route.cur) return "hub"
    if (route.type === "amount" && from.cur === route.from && to.cur === route.to && side === "from" && typedNum === route.amount)
      return "amount"
    if (route.type === "home" && fromIso === defaultFrom && toIso === home) return "home"
    return "pair"
  })()
  const onRoutePage =
    route.type === "pair" ? view === "pair" && from.cur === route.from && to.cur === route.to : view === route.type

  // Keep URL + <head> in sync (shareable, indexable). Route pages keep their own URL until the user changes the pair.
  const url = onRoutePage ? window.location.pathname : view === "home" ? homePath() : pathFor(from.cur, to.cur)
  useEffect(() => {
    if (from.cur === to.cur) return
    if (window.location.pathname !== url) window.history.replaceState(null, "", url)
    const head =
      view === "home"
        ? { title: homeTitle(), description: homeDescription() }
        : view === "hub"
          ? { title: hubTitle(route.cur), description: hubDescription(route.cur) }
          : view === "amount"
            ? { title: amountTitle(route.amount, from.cur, to.cur, unitRate), description: amountDescription(route.amount, from.cur, to.cur, unitRate) }
            : { title: pairTitle(from.cur, to.cur), description: pairDescription(from.cur, to.cur, unitRate) }
    setHead({ ...head, url: window.location.origin + url, dropAlternates: !onRoutePage })
  }, [url, view, onRoutePage, from.cur, to.cur, unitRate, route])

  // Headline + intro for the current view
  const h1 =
    view === "home"
      ? t("h1_home", { plural: currencyPlural(homeC.cur), name: currencyName(homeC.cur) })
      : view === "hub"
        ? t("h1_hub", { name: currencyName(route.cur), code: route.cur })
        : view === "amount"
          ? t("h1_amount", { amount: route.amount.toLocaleString("en-US"), from: from.cur, to: to.cur })
          : pairH1(from.cur, to.cur)
  const intro =
    view === "home"
      ? t("intro_home", { country: countryName(home), n: COUNTRIES.length })
      : view === "hub"
        ? t("intro_hub", { name: currencyName(route.cur), code: route.cur })
        : view === "amount"
          ? t("intro_amount", {
              amount: route.amount.toLocaleString("en-US"),
              fromName: currencyName(from.cur),
              toName: currencyName(to.cur),
              result: fmt(toAmount, to.cur),
            })
          : t("intro_pair", { from: from.cur, to: to.cur, rate: unitRate ? fmt(unitRate, to.cur) : null })

  const loadPair = (iso) => {
    setFromIso(iso)
    setToIso(home)
    setSide("from")
    scrollToConverter()
  }

  // Same page in another language (falls back to that language's home page)
  const langHref = (l) => (view !== "home" && hasPairPage(from.cur, to.cur, l) ? pathFor(from.cur, to.cur, l) : homePath(l))

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <Toaster position="top-center" />

      {/* ───────── Language suggestion ───────── */}
      {suggestion.lang && (
        <div lang={suggestion.lang} dir={LANGS[suggestion.lang].dir} className="bg-neutral-950 text-white">
          <div className="mx-auto flex h-11 max-w-6xl items-center justify-center gap-3 px-5 text-sm">
            <Globe className="size-4 text-neutral-400" />
            <span>{t("lang_suggest", { label: LANGS[suggestion.lang].label }, suggestion.lang)}</span>
            <a
              href={langHref(suggestion.lang)}
              className="rounded-full bg-white px-3 py-1 text-xs font-medium text-neutral-950 hover:bg-neutral-200"
            >
              {LANGS[suggestion.lang].label}
            </a>
            <button onClick={suggestion.dismiss} aria-label={t("dismiss")} className="text-neutral-400 hover:text-white">
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* ───────── Header ───────── */}
      <header className="sticky top-0 z-40 border-b border-neutral-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a href={homePath()} className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-neutral-950 text-base font-semibold text-white">
              M
            </span>
            <span className="text-base font-semibold tracking-tight">Mudra</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-neutral-500 md:flex">
            <a href="#convert" className="transition-colors hover:text-neutral-950">
              {t("nav_converter")}
            </a>
            <a href="#world" className="transition-colors hover:text-neutral-950">
              {t("nav_all")}
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refresh(true)}
              aria-label={t("refresh")}
              className="hidden h-10 items-center gap-2 rounded-full px-3 text-sm text-neutral-500 transition-colors hover:text-neutral-950 sm:inline-flex"
            >
              <span className={cn("size-1.5 rounded-full", error ? "bg-red-500" : "bg-emerald-500")} />
              {loading ? t("updating") : error ? t("offline") : timeAgo(time) || t("live")}
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
            </button>
            {source === "manual" && (
              <button
                onClick={resetToAuto}
                title={t("auto_title")}
                className="h-10 rounded-full px-3 text-sm text-neutral-500 transition-colors hover:text-neutral-950"
              >
                {t("auto")}
              </button>
            )}
            <CountryPicker value={home} onChange={setHome} title={t("your_country")} rates={rates} />
          </div>
        </div>
      </header>

      {/* ───────── Hero ───────── */}
      <main>
        <section className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-neutral-50 to-white" />

          <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-20 lg:grid-cols-[1fr_440px] lg:gap-x-20 lg:pt-20">
            {/* Headline */}
            <motion.div {...fade()} className="lg:col-start-1 lg:row-start-1">
              <p className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1 ps-1.5 pe-3 text-sm text-neutral-600">
                <Flag iso={home} className="h-4 w-6 rounded-full" />
                {t("live_for", { country: countryName(home) })}
              </p>
              <h1 className="mt-6 max-w-xl text-4xl leading-[1.15] font-semibold tracking-tight text-balance sm:text-5xl">
                {h1}
              </h1>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-neutral-500">{intro}</p>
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
                  <span className="flex-1">{t("rates_error")}</span>
                  <button onClick={() => refresh(true)} className="font-medium underline underline-offset-4">
                    {t("retry")}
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
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="text-base font-semibold">
                  {t("today_in", { plural: currencyPlural(homeC.cur), name: currencyName(homeC.cur) })}
                </h2>
                <p className="text-sm text-neutral-500">{t("today_sub")}</p>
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
                          "group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-4 rounded-xl px-3 py-3.5 text-start transition-colors",
                          active ? "text-neutral-950" : "hover:bg-neutral-50"
                        )}
                      >
                        <Flag iso={iso} className="h-6 w-8 rounded" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium">{currencyName(c.cur)}</span>
                          <span className="block text-sm text-neutral-500">{c.cur}</span>
                        </span>
                        <ChangeBadge pct={changePct(pairSeries(history, c.cur, homeC.cur, rates))} />
                        <span className="w-28 text-end text-base font-semibold tabular-nums">
                          {homeSym}
                          {v ? fmt(v, homeC.cur) : "—"}
                        </span>
                        <ArrowRight
                          className={cn(
                            "size-4 transition rtl:rotate-180",
                            active ? "text-neutral-950" : "text-neutral-300 group-hover:text-neutral-950"
                          )}
                        />
                      </button>
                    </li>
                  )
                })}
              </ul>

              <dl className="mt-8 grid grid-cols-3 gap-6">
                {[
                  [String(COUNTRIES.length), t("stat_countries")],
                  [String(CURRENCIES.length), t("stat_currencies")],
                  [t("stat_hourly"), t("stat_updates")],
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
      </main>

      {/* ───────── Footer ───────── */}
      <footer className="border-t border-neutral-200">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1fr_auto]">
          <div className="max-w-sm">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-neutral-950 font-semibold text-white">M</span>
              <span className="font-semibold">Mudra</span>
            </div>
            <p className="mt-3 text-sm text-neutral-500">{t("footer_tag")}</p>
            <p className="mt-4 text-sm text-neutral-500">
              {t("footer_note")}
              <br />
              {t("last_updated")}{" "}
              {time ? new Date(time).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" }) : "—"}.
            </p>
          </div>
          <nav aria-label={t("language")}>
            <p className="text-sm font-semibold">{t("language")}</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
              {LANG_CODES.map((l) => (
                <li key={l}>
                  <a
                    href={langHref(l)}
                    hrefLang={l}
                    lang={l}
                    className={cn(
                      "transition-colors hover:text-neutral-950",
                      l === lang ? "font-medium text-neutral-950" : "text-neutral-500"
                    )}
                  >
                    {LANGS[l].label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  )
}
