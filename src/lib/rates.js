import { useCallback, useEffect, useState } from "react"
import { getLang, t } from "@/i18n"

const CACHE_KEY = "mudra:rates:v1"
const TTL = 60 * 60 * 1000 // 1 hour

async function fetchOpenER() {
  const res = await fetch("https://open.er-api.com/v6/latest/USD")
  const json = await res.json()
  if (json.result !== "success") throw new Error("open.er-api failed")
  return { rates: json.rates, time: json.time_last_update_unix * 1000 }
}

async function fetchFawaz() {
  const urls = [
    "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
    "https://latest.currency-api.pages.dev/v1/currencies/usd.json",
  ]
  for (const url of urls) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const json = await res.json()
      const rates = {}
      for (const [k, v] of Object.entries(json.usd)) rates[k.toUpperCase()] = v
      return { rates, time: new Date(json.date).getTime() }
    } catch {
      /* try next mirror */
    }
  }
  throw new Error("currency-api failed")
}

/** Fetch both sources in parallel; primary wins, secondary fills gaps. All rates are per 1 USD. */
async function loadRates() {
  const [primary, secondary] = await Promise.allSettled([fetchOpenER(), fetchFawaz()])
  const a = primary.status === "fulfilled" ? primary.value : null
  const b = secondary.status === "fulfilled" ? secondary.value : null
  if (!a && !b) throw new Error("Could not reach exchange-rate servers")
  return {
    rates: { ...(b?.rates ?? {}), ...(a?.rates ?? {}), USD: 1 },
    time: a?.time ?? b?.time ?? Date.now(),
    fetchedAt: Date.now(),
  }
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY))
  } catch {
    return null
  }
}

export function useRates() {
  const [data, setData] = useState(readCache)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refresh = useCallback(async (force = false) => {
    const cached = readCache()
    if (!force && cached && Date.now() - cached.fetchedAt < TTL) {
      setData(cached)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const fresh = await loadRates()
      localStorage.setItem(CACHE_KEY, JSON.stringify(fresh))
      setData(fresh)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { rates: data?.rates ?? null, time: data?.time ?? null, loading, error, refresh }
}

/* ---------- 30-day history (one snapshot set covers every currency) ---------- */
const HIST_KEY = "mudra:history:v3"
const HIST_TTL = 6 * 60 * 60 * 1000

async function fetchDay(date, keep) {
  const urls = [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${date}/v1/currencies/usd.min.json`,
    `https://${date}.currency-api.pages.dev/v1/currencies/usd.min.json`,
  ]
  for (const url of urls) {
    try {
      const res = await fetch(url)
      if (!res.ok) continue
      const { usd } = await res.json()
      const rates = {}
      for (const c of keep) {
        const v = usd[c.toLowerCase()]
        if (v) rates[c] = v
      }
      rates.USD = 1
      return { date, rates }
    } catch {
      /* next mirror */
    }
  }
  return null
}

/** Returns [{ date, rates }] oldest → newest, ~16 points across the last 30 days. */
export function useHistory(currencies) {
  const [history, setHistory] = useState(() => {
    try {
      const c = JSON.parse(localStorage.getItem(HIST_KEY))
      return c && Date.now() - c.fetchedAt < HIST_TTL ? c.points : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (history) return
    let alive = true
    const dates = Array.from({ length: 31 }, (_, i) =>
      new Date(Date.now() - (31 - i) * 86400000).toISOString().slice(0, 10)
    )
    // small concurrency pool so we don't fire 90 requests at once
    const results = new Array(dates.length)
    let next = 0
    const worker = async () => {
      while (next < dates.length) {
        const i = next++
        results[i] = await fetchDay(dates[i], currencies)
      }
    }
    Promise.all(Array.from({ length: 10 }, worker)).then(() => {
      const res = results
      const points = res.filter(Boolean)
      if (!alive || points.length < 2) return
      try {
        localStorage.setItem(HIST_KEY, JSON.stringify({ fetchedAt: Date.now(), points }))
      } catch {
        /* quota */
      }
      setHistory(points)
    })
    return () => {
      alive = false
    }
  }, [history, currencies])

  return history
}

/** Daily series of { date, value } for 1 `from` in `to` over the last `days`, live rate appended. */
export function pairSeries(history, from, to, liveRates, days = 30) {
  if (!history) return null
  const s = history
    .slice(-days)
    .map((p) => ({ date: p.date, value: convert(1, from, to, p.rates) }))
    .filter((p) => p.value != null)
  const live = convert(1, from, to, liveRates)
  if (live != null) s.push({ date: "Now", value: live })
  return s.length >= 2 ? s : null
}

export function changePct(series) {
  if (!series || series.length < 2) return null
  const a = series[0].value
  const b = series[series.length - 1].value
  return a ? ((b - a) / a) * 100 : null
}

export function convert(amount, fromCur, toCur, rates) {
  if (!rates || !rates[fromCur] || !rates[toCur] || !Number.isFinite(amount)) return null
  return (amount * rates[toCur]) / rates[fromCur]
}

/** Pretty number; BDT/INR use lakh grouping. */
export function fmt(n, cur) {
  if (n == null || !Number.isFinite(n)) return "—"
  const locale = cur === "BDT" || cur === "INR" ? "en-IN" : "en-US"
  const abs = Math.abs(n)
  const opts =
    abs === 0
      ? { maximumFractionDigits: 0 }
      : abs >= 1
        ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
        : { maximumSignificantDigits: 4 }
  return new Intl.NumberFormat(locale, opts).format(n)
}

/** Plain editable string (no grouping) for the "other" input. */
export function toInputString(n) {
  if (n == null || !Number.isFinite(n)) return ""
  if (Math.abs(n) >= 1) return String(Math.round(n * 100) / 100)
  return String(Number(n.toPrecision(4)))
}

export function timeAgo(ts) {
  if (!ts) return ""
  const s = Math.round((Date.now() - ts) / 1000)
  if (s < 60) return t("just_now")
  const m = Math.round(s / 60)
  if (m < 60) return t("min_ago", { n: m })
  const h = Math.round(m / 60)
  if (h < 24) return t("hr_ago", { n: h })
  return new Date(ts).toLocaleDateString(getLang(), { day: "numeric", month: "short" })
}
