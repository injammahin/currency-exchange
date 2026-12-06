// Build-time SEO: static HTML for every indexable URL + hreflang + sitemaps + robots.txt.
// Run after `vite build`.  Set SITE_URL to your real domain:  SITE_URL=https://mudra.app npm run build
import fs from "node:fs"
import path from "node:path"
import { LANGS, LANG_CODES, setLang, t } from "../src/i18n.js"
import { CURRENCIES, countryName, currencyName } from "../src/data/countries.js"
import {
  AMOUNTS,
  AMOUNT_CURRENCIES,
  I18N_CURRENCIES,
  SEO_CURRENCIES,
  SITE_NAME,
  TABLE_AMOUNTS,
  amountDescription,
  amountPath,
  amountTitle,
  hasPairPage,
  homeDescription,
  homePath,
  homeTitle,
  hubDescription,
  hubPath,
  hubTitle,
  num,
  pairDescription,
  pairFaq,
  pairH1,
  pairTitle,
  pathFor,
  relatedPairs,
  CUR_HOME,
} from "../src/lib/seo.js"

const SITE_URL = (process.env.SITE_URL || "https://mudra.example.com").replace(/\/$/, "")
if (!process.env.SITE_URL) console.warn("⚠  SITE_URL not set — using placeholder", SITE_URL)

const DIST = path.resolve("dist")
const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8")
const today = new Date().toISOString().slice(0, 10)
const abs = (p) => SITE_URL + (p === "/" ? "/" : p)

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const fmt = (n) => num(n) ?? "—"

// Build-time rates (shown as "on <date>"; the app swaps in live rates on load).
let rates = null
try {
  const json = await (await fetch("https://open.er-api.com/v6/latest/USD")).json()
  if (json.result === "success") rates = json.rates
} catch {
  console.warn("⚠  Could not fetch build-time rates; pages will omit numbers")
}
const conv = (n, a, b) => (rates?.[a] && rates?.[b] ? (n * rates[b]) / rates[a] : null)

/* ---------------------------------------------------------------- helpers */

const sitemap = [] // { loc, alternates?: [{lang, href}] }
let count = 0

function head({ title, description, url, jsonld, alternates }) {
  const alt = (alternates ?? [])
    .map((a) => `<link rel="alternate" hreflang="${a.lang}" href="${a.href}" />`)
    .join("\n    ")
  return `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${url}" />
    ${alt}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>
  `
}

// Static content shown until the app boots (and read by crawlers that don't run JS).
const wrap = (inner) =>
  `<div style="max-width:72rem;margin:0 auto;padding:5rem 1.25rem;font-family:Geist,system-ui,sans-serif;color:#0a0a0a;line-height:1.6">${inner}</div>`

const linkList = (items) => `<ul>${items.map((i) => `<li><a href="${i.href}">${esc(i.text)}</a></li>`).join("")}</ul>`

const langNav = (alternates) =>
  alternates?.length > 1
    ? `<nav><h2>${esc(t("language"))}</h2>${linkList(
        alternates.filter((a) => a.lang !== "x-default").map((a) => ({ href: a.href.replace(SITE_URL, "") || "/", text: LANGS[a.lang].label }))
      )}</nav>`
    : ""

function write(urlPath, { lang, title, description, jsonld, body, alternates }) {
  const url = abs(urlPath)
  const html = template
    .replace('<html lang="en">', `<html lang="${lang}" dir="${LANGS[lang].dir}">`)
    .replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, head({ title, description, url, jsonld, alternates }))
    .replace("<!--app-->", wrap(body + langNav(alternates)))
    .replaceAll("%SITE_URL%", SITE_URL)
  const file = urlPath === "/" ? path.join(DIST, "index.html") : path.join(DIST, urlPath, "index.html")
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
  sitemap.push({ loc: url, alternates })
  count++
}

const crumbs = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
})
const webPage = (title, urlPath, description, lang) => ({
  "@type": "WebPage",
  name: title,
  url: abs(urlPath),
  description,
  inLanguage: lang,
  dateModified: today,
  isPartOf: { "@type": "WebSite", name: SITE_NAME, url: abs("/") },
})
const faqLd = (faq) => ({
  "@type": "FAQPage",
  mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
})
const rateLd = (from, to, rate) =>
  rate
    ? [
        {
          "@type": "ExchangeRateSpecification",
          currency: from,
          currentExchangeRate: { "@type": "UnitPriceSpecification", price: Number(rate.toPrecision(6)), priceCurrency: to },
        },
      ]
    : []

const table = (x, y) =>
  `<table><caption>${esc(t("pair_link", { a: x, b: y }))}</caption><tbody>${TABLE_AMOUNTS.map(
    (n) => `<tr><td>${n.toLocaleString("en-US")} ${x}</td><td>${fmt(conv(n, x, y))} ${y}</td></tr>`
  ).join("")}</tbody></table>`

/* ---------------------------------------------------------------- home pages (all languages) */

const homeAlternates = [
  ...LANG_CODES.map((l) => ({ lang: l, href: abs(homePath(l)) })),
  { lang: "x-default", href: abs("/") },
]
for (const lang of LANG_CODES) {
  setLang(lang)
  const pool = lang === "en" ? ["USD", "EUR", "GBP", "INR", "AED", "SAR", "CAD", "AUD", "JPY", "CNY", "BDT", "PKR"] : I18N_CURRENCIES.slice(0, 10)
  const links = []
  for (const a of pool) for (const b of pool) if (a !== b && links.length < 48) links.push({ href: pathFor(a, b, lang), text: t("pair_link", { a, b }) })
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE_NAME, url: abs(homePath(lang)), description: homeDescription(), inLanguage: lang },
      {
        "@type": "WebApplication",
        name: `${SITE_NAME} Currency Converter`,
        url: abs(homePath(lang)),
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        inLanguage: lang,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      { "@type": "Organization", name: SITE_NAME, url: abs("/"), logo: abs("/favicon.svg") },
    ],
  }
  const currencyLinks =
    lang === "en" ? `<h2>${esc(t("currencies_label"))}</h2>${linkList(SEO_CURRENCIES.map((c) => ({ href: hubPath(c), text: `${currencyName(c)} (${c})` })))}` : ""
  write(homePath(lang), {
    lang,
    title: homeTitle(),
    description: homeDescription(),
    jsonld,
    alternates: homeAlternates,
    body: `<h1>${esc(t("home_static_h1"))}</h1><p>${esc(homeDescription())}</p><h2>${esc(t("popular_conv"))}</h2>${linkList(links)}${currencyLinks}`,
  })
}

/* ---------------------------------------------------------------- pair pages */

function pairAlternates(from, to) {
  const langs = LANG_CODES.filter((l) => hasPairPage(from, to, l))
  if (langs.length < 2) return [{ lang: "en", href: abs(pathFor(from, to, "en")) }, { lang: "x-default", href: abs(pathFor(from, to, "en")) }]
  return [...langs.map((l) => ({ lang: l, href: abs(pathFor(from, to, l)) })), { lang: "x-default", href: abs(pathFor(from, to, "en")) }]
}

for (const lang of LANG_CODES) {
  setLang(lang)
  const pool = lang === "en" ? SEO_CURRENCIES : I18N_CURRENCIES
  for (const from of pool)
    for (const to of pool) {
      if (from === to) continue
      const p = pathFor(from, to, lang)
      const rate = conv(1, from, to)
      const faq = pairFaq(from, to, rate)
      const title = pairTitle(from, to)
      const description = pairDescription(from, to, rate)
      const amountLinks =
        lang === "en" && AMOUNT_CURRENCIES.includes(from) && AMOUNT_CURRENCIES.includes(to)
          ? linkList(AMOUNTS.map((a) => ({ href: amountPath(a, from, to), text: `${a.toLocaleString("en-US")} ${from} to ${to}` })))
          : ""
      write(p, {
        lang,
        title,
        description,
        alternates: pairAlternates(from, to),
        jsonld: {
          "@context": "https://schema.org",
          "@graph": [
            webPage(title, p, description, lang),
            crumbs([
              { name: SITE_NAME, path: homePath(lang) },
              { name: t("pair_link", { a: from, b: to }), path: p },
            ]),
            faqLd(faq),
            ...rateLd(from, to, rate),
          ],
        },
        body: `
          <h1>${esc(pairH1(from, to))}</h1>
          <p>${esc(t("intro_pair", { from, to, rate: num(rate) }))} (${today})</p>
          <h2>${esc(t("table_label"))}</h2>
          ${table(from, to)}
          ${table(to, from)}
          ${amountLinks}
          <h2>${esc(t("faq_title"))}</h2>
          ${faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
          <h2>${esc(t("popular_conv"))}</h2>
          ${linkList(relatedPairs(from, to, 12).map((r) => ({ href: pathFor(r.from, r.to, lang), text: t("pair_link", { a: r.from, b: r.to }) })))}
          ${lang === "en" ? linkList([{ href: hubPath(from), text: `${currencyName(from)} (${from})` }, { href: hubPath(to), text: `${currencyName(to)} (${to})` }]) : ""}
        `,
      })
    }
}

/* ---------------------------------------------------------------- amount pages ("100 USD to INR", English) */

setLang("en")
for (const from of AMOUNT_CURRENCIES)
  for (const to of AMOUNT_CURRENCIES) {
    if (from === to) continue
    const rate = conv(1, from, to)
    for (const amount of AMOUNTS) {
      const p = amountPath(amount, from, to)
      const title = amountTitle(amount, from, to, rate)
      const description = amountDescription(amount, from, to, rate)
      const result = fmt(rate ? amount * rate : null)
      const faq = [
        {
          q: `How much is ${amount.toLocaleString("en-US")} ${from} in ${to}?`,
          a: rate
            ? `${amount.toLocaleString("en-US")} ${currencyName(from)} is ${result} ${currencyName(to)} at the mid-market rate on ${today} (1 ${from} = ${fmt(rate)} ${to}).`
            : `Use the converter to see the live value of ${amount} ${from} in ${to}.`,
        },
        ...pairFaq(from, to, rate).slice(1),
      ]
      write(p, {
        lang: "en",
        title,
        description,
        alternates: [{ lang: "en", href: abs(p) }, { lang: "x-default", href: abs(p) }],
        jsonld: {
          "@context": "https://schema.org",
          "@graph": [
            webPage(title, p, description, "en"),
            crumbs([
              { name: SITE_NAME, path: "/" },
              { name: `${from} to ${to}`, path: pathFor(from, to, "en") },
              { name: `${amount.toLocaleString("en-US")} ${from} to ${to}`, path: p },
            ]),
            faqLd(faq),
            ...rateLd(from, to, rate),
          ],
        },
        body: `
          <h1>${amount.toLocaleString("en-US")} ${from} to ${to}</h1>
          <p>${esc(t("intro_amount", { amount: amount.toLocaleString("en-US"), fromName: currencyName(from), toName: currencyName(to), result }))}</p>
          ${table(from, to)}
          <h2>${esc(t("faq_title"))}</h2>
          ${faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
          <h2>More amounts</h2>
          ${linkList(AMOUNTS.filter((a) => a !== amount).map((a) => ({ href: amountPath(a, from, to), text: `${a.toLocaleString("en-US")} ${from} to ${to}` })))}
          ${linkList([{ href: pathFor(from, to, "en"), text: `${from} to ${to} converter` }, { href: amountPath(amount, to, from), text: `${amount.toLocaleString("en-US")} ${to} to ${from}` }])}
        `,
      })
    }
  }

/* ---------------------------------------------------------------- currency hub pages (English, every currency) */

for (const cur of CURRENCIES) {
  const p = hubPath(cur)
  const title = hubTitle(cur)
  const description = hubDescription(cur)
  const rows = CURRENCIES.filter((c) => c !== cur)
    .map((c) => {
      const v = conv(1, cur, c)
      const href = hasPairPage(cur, c, "en") ? pathFor(cur, c, "en") : null
      const label = `${currencyName(c)} (${c})`
      return `<tr><td>${href ? `<a href="${href}">${esc(label)}</a>` : esc(label)}</td><td>${fmt(v)} ${c}</td></tr>`
    })
    .join("")
  write(p, {
    lang: "en",
    title,
    description,
    alternates: [{ lang: "en", href: abs(p) }, { lang: "x-default", href: abs(p) }],
    jsonld: {
      "@context": "https://schema.org",
      "@graph": [
        webPage(title, p, description, "en"),
        crumbs([
          { name: SITE_NAME, path: "/" },
          { name: `${currencyName(cur)} (${cur})`, path: p },
        ]),
      ],
    },
    body: `
      <h1>${esc(t("h1_hub", { name: currencyName(cur), code: cur }))}</h1>
      <p>${esc(description)} Official currency of ${esc(countryName(CUR_HOME[cur]))}.</p>
      <table><caption>1 ${cur} in other currencies (${today})</caption><tbody>${rows}</tbody></table>
    `,
  })
}

/* ---------------------------------------------------------------- sitemaps + robots */

const urlXml = (e) =>
  `  <url><loc>${e.loc}</loc><lastmod>${today}</lastmod>${(e.alternates ?? [])
    .map((a) => `<xhtml:link rel="alternate" hreflang="${a.lang}" href="${a.href}"/>`)
    .join("")}</url>`
const CHUNK = 5000
const files = []
for (let i = 0; i < sitemap.length; i += CHUNK) {
  const name = `sitemap-${files.length + 1}.xml`
  fs.writeFileSync(
    path.join(DIST, name),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${sitemap
      .slice(i, i + CHUNK)
      .map(urlXml)
      .join("\n")}\n</urlset>\n`
  )
  files.push(name)
}
fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${files
    .map((f) => `  <sitemap><loc>${SITE_URL}/${f}</loc><lastmod>${today}</lastmod></sitemap>`)
    .join("\n")}\n</sitemapindex>\n`
)
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)

console.log(`✓ prerendered ${count} pages in ${LANG_CODES.length} languages · ${files.length} sitemap file(s) · robots.txt`)
