// Build-time SEO: writes one static HTML page per currency pair + sitemap.xml + robots.txt.
// Run after `vite build`.  Set SITE_URL to your real domain, e.g.  SITE_URL=https://mudra.app npm run build
import fs from "node:fs"
import path from "node:path"
import {
  SEO_CURRENCIES,
  SITE_NAME,
  TABLE_AMOUNTS,
  homeDescription,
  homeTitle,
  pairDescription,
  pairFaq,
  pairH1,
  pairTitle,
  pathFor,
  relatedPairs,
} from "../src/lib/seo.js"
import { currencyName } from "../src/data/countries.js"

const SITE_URL = (process.env.SITE_URL || "https://mudra.example.com").replace(/\/$/, "")
if (!process.env.SITE_URL) console.warn("⚠  SITE_URL not set — using placeholder", SITE_URL)

const DIST = path.resolve("dist")
const template = fs.readFileSync(path.join(DIST, "index.html"), "utf8")
const today = new Date().toISOString().slice(0, 10)

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const fmt = (n) =>
  n == null || !Number.isFinite(n)
    ? "—"
    : new Intl.NumberFormat("en-US", n >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 }).format(n)

// Build-time rates (pages show them as "rate on <date>"; the app replaces them with live rates).
let rates = null
try {
  const res = await fetch("https://open.er-api.com/v6/latest/USD")
  const json = await res.json()
  if (json.result === "success") rates = json.rates
} catch {
  console.warn("⚠  Could not fetch build-time rates; pages will omit numbers")
}
const conv = (n, a, b) => (rates?.[a] && rates?.[b] ? (n * rates[b]) / rates[a] : null)

function head({ title, description, url, jsonld }) {
  return `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${SITE_NAME}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:card" content="summary" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <script type="application/ld+json">${JSON.stringify(jsonld)}</script>
  `
}

function page({ headHtml, bodyHtml }) {
  return template
    .replace(/<!--seo:start-->[\s\S]*<!--seo:end-->/, headHtml)
    .replace("<!--app-->", bodyHtml)
    .replaceAll("%SITE_URL%", SITE_URL)
}

const linkList = (pairs) =>
  `<ul>${pairs.map((p) => `<li><a href="${pathFor(p.from, p.to)}">${p.from} to ${p.to}</a></li>`).join("")}</ul>`

// Static content shown until the app boots (and read by crawlers that don't run JS).
const wrap = (inner) => `<main style="max-width:72rem;margin:0 auto;padding:5rem 1.25rem;font-family:Geist,system-ui,sans-serif;color:#0a0a0a">${inner}</main>`

/* ---------- pair pages ---------- */
const pairs = []
for (const a of SEO_CURRENCIES) for (const b of SEO_CURRENCIES) if (a !== b) pairs.push([a, b])

for (const [from, to] of pairs) {
  const url = `${SITE_URL}${pathFor(from, to)}`
  const rate = conv(1, from, to)
  const faq = pairFaq(from, to, rate)
  const title = pairTitle(from, to)
  const description = pairDescription(from, to, rate)

  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name: title,
        url,
        description,
        dateModified: today,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: `${from} to ${to}`, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      ...(rate
        ? [
            {
              "@type": "ExchangeRateSpecification",
              currency: from,
              currentExchangeRate: { "@type": "UnitPriceSpecification", price: Number(rate.toPrecision(6)), priceCurrency: to },
            },
          ]
        : []),
    ],
  }

  const table = (x, y) =>
    `<table><caption>${x} to ${y}</caption><tbody>${TABLE_AMOUNTS.map(
      (n) => `<tr><td>${n.toLocaleString("en-US")} ${x}</td><td>${fmt(conv(n, x, y))} ${y}</td></tr>`
    ).join("")}</tbody></table>`

  const body = wrap(`
    <h1>${esc(pairH1(from, to))}</h1>
    <p>Convert ${esc(currencyName(from))} (${from}) to ${esc(currencyName(to))} (${to}) at the live mid-market rate.${
      rate ? ` On ${today}, 1 ${from} = ${fmt(rate)} ${to}.` : ""
    }</p>
    <h2>${esc(currencyName(from))} to ${esc(currencyName(to))} conversion table</h2>
    ${table(from, to)}
    ${table(to, from)}
    <h2>Frequently asked questions</h2>
    ${faq.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
    <h2>Popular conversions</h2>
    ${linkList(relatedPairs(from, to, 12))}
  `)

  const dir = path.join(DIST, `${from.toLowerCase()}-to-${to.toLowerCase()}`)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, "index.html"), page({ headHtml: head({ title, description, url, jsonld }), bodyHtml: body }))
}

/* ---------- home page ---------- */
{
  const majors = ["USD", "EUR", "GBP", "INR", "AED", "SAR", "CAD", "AUD", "JPY", "CNY", "BDT", "PKR"]
  const homeLinks = []
  for (const a of majors) for (const b of majors) if (a !== b && homeLinks.length < 48) homeLinks.push({ from: a, to: b })
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE_NAME, url: `${SITE_URL}/`, description: homeDescription() },
      {
        "@type": "WebApplication",
        name: `${SITE_NAME} Currency Converter`,
        url: `${SITE_URL}/`,
        applicationCategory: "FinanceApplication",
        operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
  }
  const body = wrap(`
    <h1>Every currency in the world, in your own money</h1>
    <p>${esc(homeDescription())}</p>
    <h2>Popular conversions</h2>
    ${linkList(homeLinks)}
  `)
  fs.writeFileSync(
    path.join(DIST, "index.html"),
    page({ headHtml: head({ title: homeTitle(), description: homeDescription(), url: `${SITE_URL}/`, jsonld }), bodyHtml: body })
  )
}

/* ---------- sitemap + robots ---------- */
const urls = [`${SITE_URL}/`, ...pairs.map(([a, b]) => `${SITE_URL}${pathFor(a, b)}`)]
fs.writeFileSync(
  path.join(DIST, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u, i) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${i === 0 ? "1.0" : "0.8"}</priority></url>`)
    .join("\n")}\n</urlset>\n`
)
fs.writeFileSync(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)

console.log(`✓ prerendered ${pairs.length} pair pages + home, sitemap.xml (${urls.length} URLs), robots.txt`)
