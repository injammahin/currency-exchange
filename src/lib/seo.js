// Shared SEO helpers — used by the app (live) AND scripts/prerender.mjs (build time).
// Keep this file free of "@/..." imports so Node can load it directly.
import { BY_ISO, COUNTRIES, CURRENCIES, currencyName } from "../data/countries.js"

export const SITE_NAME = "Mudra"

/** Currencies that get their own prerendered pair pages (every pair between them). */
export const SEO_CURRENCIES = [
  "USD", "EUR", "GBP", "JPY", "CNY", "INR", "BDT", "PKR", "LKR", "NPR",
  "AED", "SAR", "QAR", "KWD", "OMR", "BHD", "CAD", "AUD", "NZD", "SGD",
  "MYR", "THB", "IDR", "PHP", "VND", "KRW", "TRY", "RUB", "BRL", "MXN",
  "ZAR", "NGN", "EGP", "KES", "CHF", "SEK", "NOK", "DKK", "PLN", "JOD",
]

/** Representative country for each currency (used to pick the flag / converter country). */
const PREFERRED = { USD: "US", EUR: "DE", GBP: "GB", AUD: "AU", CHF: "CH", NZD: "NZ", XOF: "SN", XAF: "CM", XCD: "LC", INR: "IN" }
export const CUR_HOME = Object.fromEntries(
  CURRENCIES.map((cur) => [cur, PREFERRED[cur] ?? COUNTRIES.find((c) => c.cur === cur).iso])
)

export const slugFor = (from, to) => `${from.toLowerCase()}-to-${to.toLowerCase()}`
export const pathFor = (from, to) => `/${slugFor(from, to)}`

/** "/usd-to-inr" → { from: "USD", to: "INR" } or null. */
export function parsePairPath(pathname) {
  const m = /^\/([a-z]{3})-to-([a-z]{3})\/?$/i.exec(pathname || "")
  if (!m) return null
  const from = m[1].toUpperCase()
  const to = m[2].toUpperCase()
  if (from === to || !CUR_HOME[from] || !CUR_HOME[to]) return null
  return { from, to }
}

const num = (n) =>
  n == null || !Number.isFinite(n)
    ? null
    : new Intl.NumberFormat("en-US", n >= 1 ? { maximumFractionDigits: 2, minimumFractionDigits: 2 } : { maximumSignificantDigits: 4 }).format(n)

export const homeTitle = () => `${SITE_NAME} — Live Currency Converter for 193 Countries`
export const homeDescription = () =>
  "Free live currency converter. See every currency in the world in your own money — real mid-market exchange rates for all 193 countries, updated hourly."

export function pairTitle(from, to) {
  return `${from} to ${to} — Convert ${currencyName(from)} to ${currencyName(to)} | ${SITE_NAME}`
}

export function pairDescription(from, to, rate) {
  const r = num(rate)
  return r
    ? `Convert ${currencyName(from)} to ${currencyName(to)} at the live mid-market rate: 1 ${from} = ${r} ${to}. Free ${from}/${to} converter and conversion table, updated hourly.`
    : `Convert ${currencyName(from)} to ${currencyName(to)} at the live mid-market rate. Free ${from}/${to} converter with a conversion table, updated hourly.`
}

export function pairH1(from, to) {
  return `${currencyName(from)} to ${currencyName(to)}`
}

export const TABLE_AMOUNTS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 5000, 10000]

export function pairFaq(from, to, rate) {
  const fromName = currencyName(from)
  const toName = currencyName(to)
  const r = num(rate)
  const inv = num(rate ? 1 / rate : null)
  return [
    {
      q: `What is the ${from} to ${to} exchange rate today?`,
      a: r
        ? `Right now 1 ${fromName} (${from}) equals ${r} ${toName} (${to}), and 1 ${to} equals ${inv} ${from}. This is the mid-market rate, refreshed every hour.`
        : `Mudra shows the live mid-market ${from} to ${to} rate, refreshed every hour. Enter any amount in the converter to see the exact value.`,
    },
    {
      q: `How do I convert ${fromName} to ${toName}?`,
      a: `Type the amount in ${from} into the “You have” box and Mudra instantly shows the value in ${to}. You can also type in the ${to} box to convert the other way.`,
    },
    {
      q: `Is this the rate my bank will give me?`,
      a: `Mudra shows the mid-market rate — the midpoint between buy and sell prices. Banks, exchange houses and money transfer services usually add a margin, so the rate you are offered may be slightly lower.`,
    },
    {
      q: `Is Mudra free to use?`,
      a: `Yes. Mudra is completely free, needs no sign-up, and covers the currencies of all 193 countries.`,
    },
  ]
}

/** Related pairs for internal linking. */
export function relatedPairs(from, to, limit = 12) {
  const out = []
  const add = (a, b) => {
    if (a !== b && !out.some((p) => p.from === a && p.to === b)) out.push({ from: a, to: b })
  }
  add(to, from)
  for (const c of SEO_CURRENCIES) {
    if (out.length >= limit) break
    add(c, to)
  }
  for (const c of SEO_CURRENCIES) {
    if (out.length >= limit * 2) break
    add(from, c)
  }
  return out.slice(0, limit * 2)
}

export const countryOf = (cur) => BY_ISO[CUR_HOME[cur]]
