// Shared SEO helpers — used by the app (live) AND scripts/prerender.mjs (build time).
// Keep this file free of "@/..." imports so Node can load it directly.
import { BY_ISO, COUNTRIES, CURRENCIES, currencyName } from "../data/countries.js"
import { getLang, langPrefix, splitLang, t } from "../i18n.js"

export const SITE_NAME = "Mudra"

/** Currencies that get their own prerendered pair pages (every pair between them, English). */
export const SEO_CURRENCIES = [
  "USD", "EUR", "GBP", "JPY", "CNY", "INR", "BDT", "PKR", "LKR", "NPR",
  "AED", "SAR", "QAR", "KWD", "OMR", "BHD", "CAD", "AUD", "NZD", "SGD",
  "MYR", "THB", "IDR", "PHP", "VND", "KRW", "TRY", "RUB", "BRL", "MXN",
  "ZAR", "NGN", "EGP", "KES", "CHF", "SEK", "NOK", "DKK", "PLN", "JOD",
]
/** Pairs between these are also prerendered in every language. */
export const I18N_CURRENCIES = SEO_CURRENCIES.slice(0, 20)
/** "100 USD to INR"-style pages: amounts × pairs between these currencies (English). */
export const AMOUNT_CURRENCIES = ["USD", "EUR", "GBP", "INR", "BDT", "PKR", "AED", "SAR", "CAD", "AUD", "MYR", "PHP", "NGN", "QAR", "KWD"]
export const AMOUNTS = [10, 50, 100, 500, 1000, 10000]

/** Representative country for each currency (used to pick the flag / converter country). */
const PREFERRED = { USD: "US", EUR: "DE", GBP: "GB", AUD: "AU", CHF: "CH", NZD: "NZ", XOF: "SN", XAF: "CM", XCD: "LC", INR: "IN" }
export const CUR_HOME = Object.fromEntries(
  CURRENCIES.map((cur) => [cur, PREFERRED[cur] ?? COUNTRIES.find((c) => c.cur === cur).iso])
)

const lc = (s) => s.toLowerCase()
export const pathFor = (from, to, lang = getLang()) => `${langPrefix(lang)}/${lc(from)}-to-${lc(to)}`
export const amountPath = (amount, from, to) => `/${amount}-${lc(from)}-to-${lc(to)}`
export const hubPath = (cur) => `/currency/${lc(cur)}`
export const homePath = (lang = getLang()) => langPrefix(lang) || "/"

/**
 * Parse any page URL.
 * "/" · "/bn" · "/usd-to-inr" · "/bn/usd-to-bdt" · "/100-usd-to-inr" · "/currency/inr"
 */
export function parseRoute(pathname = "/") {
  const { lang, rest } = splitLang(pathname)
  const ok = (c) => !!CUR_HOME[c]
  let m = /^\/([a-z]{3})-to-([a-z]{3})\/?$/i.exec(rest)
  if (m) {
    const from = m[1].toUpperCase()
    const to = m[2].toUpperCase()
    if (from !== to && ok(from) && ok(to)) return { lang, type: "pair", from, to }
  }
  m = /^\/(\d{1,9})-([a-z]{3})-to-([a-z]{3})\/?$/i.exec(rest)
  if (m) {
    const from = m[2].toUpperCase()
    const to = m[3].toUpperCase()
    if (from !== to && ok(from) && ok(to)) return { lang, type: "amount", amount: Number(m[1]), from, to }
  }
  m = /^\/currency\/([a-z]{3})\/?$/i.exec(rest)
  if (m && ok(m[1].toUpperCase())) return { lang, type: "hub", cur: m[1].toUpperCase() }
  return { lang, type: "home" }
}

export const num = (n) =>
  n == null || !Number.isFinite(n)
    ? null
    : new Intl.NumberFormat("en-US", n >= 1 ? { maximumFractionDigits: 2, minimumFractionDigits: 2 } : { maximumSignificantDigits: 4 }).format(n)

const withBrand = (s) => `${s} | ${SITE_NAME}`

export const homeTitle = () => t("title_home")
export const homeDescription = () => t("desc_home")

const names = (from, to) => ({ from, to, fromName: currencyName(from), toName: currencyName(to) })

export const pairTitle = (from, to) => withBrand(t("title_pair", names(from, to)))
export function pairDescription(from, to, rate) {
  const r = num(rate)
  return r ? t("desc_pair", { ...names(from, to), rate: r }) : t("desc_home")
}
export const pairH1 = (from, to) => t("h1_pair", { a: currencyName(from), b: currencyName(to) })

export function amountTitle(amount, from, to, rate) {
  const result = num(rate ? amount * rate : null)
  return withBrand(t("title_amount", { ...names(from, to), amount: amount.toLocaleString("en-US"), result }))
}
export function amountDescription(amount, from, to, rate) {
  const result = num(rate ? amount * rate : null)
  return t("desc_amount", { ...names(from, to), amount: amount.toLocaleString("en-US"), result })
}

export const hubTitle = (cur) => withBrand(t("title_hub", { name: currencyName(cur), code: cur }))
export const hubDescription = (cur) => t("desc_hub", { name: currencyName(cur), code: cur })

export const TABLE_AMOUNTS = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 5000, 10000]

export function pairFaq(from, to, rate) {
  const p = { ...names(from, to), rate: num(rate), inv: num(rate ? 1 / rate : null) }
  return [
    { q: t("faq_rate_q", p), a: p.rate ? t("faq_rate_a", p) : t("faq_rate_a0", p) },
    { q: t("faq_how_q", p), a: t("faq_how_a", p) },
    { q: t("faq_bank_q"), a: t("faq_bank_a") },
    { q: t("faq_free_q"), a: t("faq_free_a") },
  ]
}

/** Related pairs for internal linking. */
export function relatedPairs(from, to, limit = 12) {
  const pool = getLang() === "en" ? SEO_CURRENCIES : I18N_CURRENCIES
  const out = []
  const add = (a, b) => {
    if (a !== b && !out.some((p) => p.from === a && p.to === b)) out.push({ from: a, to: b })
  }
  add(to, from)
  for (const c of pool) {
    if (out.length >= limit) break
    add(c, to)
  }
  for (const c of pool) {
    if (out.length >= limit * 2) break
    add(from, c)
  }
  return out.slice(0, limit * 2)
}

/** Does a prerendered page exist for this pair in this language? (used for hreflang) */
export const hasPairPage = (from, to, lang) =>
  lang === "en"
    ? SEO_CURRENCIES.includes(from) && SEO_CURRENCIES.includes(to)
    : I18N_CURRENCIES.includes(from) && I18N_CURRENCIES.includes(to)

export const countryOf = (cur) => BY_ISO[CUR_HOME[cur]]
