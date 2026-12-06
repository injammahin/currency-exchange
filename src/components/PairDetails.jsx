import { ChevronDown } from "lucide-react"
import { Flag } from "@/components/Flag"
import { currencyName } from "@/data/countries"
import { t } from "@/i18n"
import { convert, fmt } from "@/lib/rates"
import { CUR_HOME, TABLE_AMOUNTS, pairFaq, pathFor, relatedPairs } from "@/lib/seo"

function Table({ a, b, rates }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200">
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3 text-sm font-medium">
        <Flag iso={CUR_HOME[a]} className="h-4 w-6 rounded-sm" />
        {t("pair_link", { a, b })}
      </div>
      <table className="w-full text-sm tabular-nums">
        <thead className="sr-only">
          <tr>
            <th>{currencyName(a)}</th>
            <th>{currencyName(b)}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {TABLE_AMOUNTS.map((n) => (
            <tr key={n}>
              <td className="px-4 py-2.5 text-neutral-500">
                {n.toLocaleString("en-US")} {a}
              </td>
              <td className="px-4 py-2.5 text-end font-medium text-neutral-950">
                {fmt(convert(n, a, b, rates), b)} {b}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Conversion tables + FAQ for the current pair. Mirrors the prerendered HTML for SEO. */
export function PairDetails({ from, to, rates }) {
  const faq = pairFaq(from, to, convert(1, from, to, rates))
  return (
    <section id="details" className="mx-auto max-w-6xl border-t border-neutral-200 px-5 py-20">
      <p className="text-sm font-medium text-neutral-500">{t("table_label")}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
        {t("h1_pair", { a: currencyName(from), b: currencyName(to) })}
      </h2>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Table a={from} b={to} rates={rates} />
        <Table a={to} b={from} rates={rates} />
      </div>

      <h2 className="mt-16 text-2xl font-semibold tracking-tight">{t("faq_title")}</h2>
      <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
        {faq.map((f) => (
          <details key={f.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium">
              {f.q}
              <ChevronDown className="size-4 shrink-0 text-neutral-400 transition-transform group-open:rotate-180" />
            </summary>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-600">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/** Crawlable internal links to related pair pages. */
export function PopularLinks({ from, to }) {
  const pairs = relatedPairs(from, to, 12)
  return (
    <section className="mx-auto max-w-6xl border-t border-neutral-200 px-5 py-16">
      <h2 className="text-base font-semibold">{t("popular_conv")}</h2>
      <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-3 lg:grid-cols-4">
        {pairs.map((p) => (
          <li key={p.from + p.to}>
            <a
              href={pathFor(p.from, p.to)}
              className="text-neutral-600 underline-offset-4 transition-colors hover:text-neutral-950 hover:underline"
            >
              {t("pair_link", { a: p.from, b: p.to })}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
