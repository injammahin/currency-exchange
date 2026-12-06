import { getLang } from "../i18n.js"

// 193 UN member states: ISO2 | name | currency | region
const RAW = {
  Asia: `AF|Afghanistan|AFN;AM|Armenia|AMD;AZ|Azerbaijan|AZN;BH|Bahrain|BHD;BD|Bangladesh|BDT;BT|Bhutan|BTN;BN|Brunei|BND;KH|Cambodia|KHR;CN|China|CNY;GE|Georgia|GEL;IN|India|INR;ID|Indonesia|IDR;IR|Iran|IRR;IQ|Iraq|IQD;IL|Israel|ILS;JP|Japan|JPY;JO|Jordan|JOD;KZ|Kazakhstan|KZT;KW|Kuwait|KWD;KG|Kyrgyzstan|KGS;LA|Laos|LAK;LB|Lebanon|LBP;MY|Malaysia|MYR;MV|Maldives|MVR;MN|Mongolia|MNT;MM|Myanmar|MMK;NP|Nepal|NPR;KP|North Korea|KPW;OM|Oman|OMR;PK|Pakistan|PKR;PH|Philippines|PHP;QA|Qatar|QAR;SA|Saudi Arabia|SAR;SG|Singapore|SGD;KR|South Korea|KRW;LK|Sri Lanka|LKR;SY|Syria|SYP;TJ|Tajikistan|TJS;TH|Thailand|THB;TL|Timor-Leste|USD;TR|Türkiye|TRY;TM|Turkmenistan|TMT;AE|United Arab Emirates|AED;UZ|Uzbekistan|UZS;VN|Vietnam|VND;YE|Yemen|YER`,
  Europe: `AL|Albania|ALL;AD|Andorra|EUR;AT|Austria|EUR;BY|Belarus|BYN;BE|Belgium|EUR;BA|Bosnia and Herzegovina|BAM;BG|Bulgaria|EUR;HR|Croatia|EUR;CY|Cyprus|EUR;CZ|Czechia|CZK;DK|Denmark|DKK;EE|Estonia|EUR;FI|Finland|EUR;FR|France|EUR;DE|Germany|EUR;GR|Greece|EUR;HU|Hungary|HUF;IS|Iceland|ISK;IE|Ireland|EUR;IT|Italy|EUR;LV|Latvia|EUR;LI|Liechtenstein|CHF;LT|Lithuania|EUR;LU|Luxembourg|EUR;MT|Malta|EUR;MD|Moldova|MDL;MC|Monaco|EUR;ME|Montenegro|EUR;NL|Netherlands|EUR;MK|North Macedonia|MKD;NO|Norway|NOK;PL|Poland|PLN;PT|Portugal|EUR;RO|Romania|RON;RU|Russia|RUB;SM|San Marino|EUR;RS|Serbia|RSD;SK|Slovakia|EUR;SI|Slovenia|EUR;ES|Spain|EUR;SE|Sweden|SEK;CH|Switzerland|CHF;UA|Ukraine|UAH;GB|United Kingdom|GBP`,
  Africa: `DZ|Algeria|DZD;AO|Angola|AOA;BJ|Benin|XOF;BW|Botswana|BWP;BF|Burkina Faso|XOF;BI|Burundi|BIF;CV|Cabo Verde|CVE;CM|Cameroon|XAF;CF|Central African Republic|XAF;TD|Chad|XAF;KM|Comoros|KMF;CG|Congo|XAF;CD|DR Congo|CDF;CI|Côte d'Ivoire|XOF;DJ|Djibouti|DJF;EG|Egypt|EGP;GQ|Equatorial Guinea|XAF;ER|Eritrea|ERN;SZ|Eswatini|SZL;ET|Ethiopia|ETB;GA|Gabon|XAF;GM|Gambia|GMD;GH|Ghana|GHS;GN|Guinea|GNF;GW|Guinea-Bissau|XOF;KE|Kenya|KES;LS|Lesotho|LSL;LR|Liberia|LRD;LY|Libya|LYD;MG|Madagascar|MGA;MW|Malawi|MWK;ML|Mali|XOF;MR|Mauritania|MRU;MU|Mauritius|MUR;MA|Morocco|MAD;MZ|Mozambique|MZN;NA|Namibia|NAD;NE|Niger|XOF;NG|Nigeria|NGN;RW|Rwanda|RWF;ST|São Tomé and Príncipe|STN;SN|Senegal|XOF;SC|Seychelles|SCR;SL|Sierra Leone|SLE;SO|Somalia|SOS;ZA|South Africa|ZAR;SS|South Sudan|SSP;SD|Sudan|SDG;TZ|Tanzania|TZS;TG|Togo|XOF;TN|Tunisia|TND;UG|Uganda|UGX;ZM|Zambia|ZMW;ZW|Zimbabwe|ZWG`,
  Americas: `AG|Antigua and Barbuda|XCD;AR|Argentina|ARS;BS|Bahamas|BSD;BB|Barbados|BBD;BZ|Belize|BZD;BO|Bolivia|BOB;BR|Brazil|BRL;CA|Canada|CAD;CL|Chile|CLP;CO|Colombia|COP;CR|Costa Rica|CRC;CU|Cuba|CUP;DM|Dominica|XCD;DO|Dominican Republic|DOP;EC|Ecuador|USD;SV|El Salvador|USD;GD|Grenada|XCD;GT|Guatemala|GTQ;GY|Guyana|GYD;HT|Haiti|HTG;HN|Honduras|HNL;JM|Jamaica|JMD;MX|Mexico|MXN;NI|Nicaragua|NIO;PA|Panama|PAB;PY|Paraguay|PYG;PE|Peru|PEN;KN|Saint Kitts and Nevis|XCD;LC|Saint Lucia|XCD;VC|Saint Vincent and the Grenadines|XCD;SR|Suriname|SRD;TT|Trinidad and Tobago|TTD;US|United States|USD;UY|Uruguay|UYU;VE|Venezuela|VES`,
  Oceania: `AU|Australia|AUD;FJ|Fiji|FJD;KI|Kiribati|AUD;MH|Marshall Islands|USD;FM|Micronesia|USD;NR|Nauru|AUD;NZ|New Zealand|NZD;PW|Palau|USD;PG|Papua New Guinea|PGK;WS|Samoa|WST;SB|Solomon Islands|SBD;TO|Tonga|TOP;TV|Tuvalu|AUD;VU|Vanuatu|VUV`,
}

export const REGIONS = Object.keys(RAW)

export const COUNTRIES = REGIONS.flatMap((region) =>
  RAW[region].split(";").map((row) => {
    const [iso, name, cur] = row.split("|")
    return { iso, name, cur, region }
  })
).sort((a, b) => a.name.localeCompare(b.name))

export const CURRENCIES = [...new Set(COUNTRIES.map((c) => c.cur))]

export const BY_ISO = Object.fromEntries(COUNTRIES.map((c) => [c.iso, c]))

export const POPULAR = ["US", "DE", "GB", "AE", "SA", "IN", "BD", "CN", "JP", "CA", "AU", "SG"]

/** Major currencies shown in "Today in …" — home currency is filtered out at runtime. */
export const MAJORS = ["US", "DE", "GB", "AE", "SA", "JP", "CN", "IN", "CA", "AU", "CH", "SG"]

/** Plural display name in the current language, e.g. INR → "Indian rupees" (en), "roupies indiennes" (fr). */
const pluralCache = {}
export function currencyPlural(code, lang = getLang()) {
  if (code === "BDT" && lang === "en") return "Taka"
  const key = lang + code
  if (!(key in pluralCache)) {
    try {
      const part = new Intl.NumberFormat(lang, { style: "currency", currency: code, currencyDisplay: "name" })
        .formatToParts(2)
        .find((p) => p.type === "currency")?.value
      pluralCache[key] = part ? (lang === "en" ? part.replace(/^\w/, (ch) => ch.toUpperCase()) : part) : code
    } catch {
      pluralCache[key] = code
    }
  }
  return pluralCache[key]
}

export const CORRIDORS = ["AE", "SA", "US", "GB", "MY", "QA", "KW", "OM", "SG", "IT", "CA", "AU"]

export const TICKER = ["US", "DE", "GB", "AE", "SA", "QA", "KW", "OM", "MY", "SG", "IN", "JP", "CN", "CA", "AU", "CH"]

export const flagUrl = (iso, w = 80) => `https://flagcdn.com/w${w}/${iso.toLowerCase()}.png`

const fmtCache = {}
const displayNames = (lang, type) => (fmtCache[lang + type] ??= new Intl.DisplayNames([lang, "en"], { type }))

/** Currency name in the current language, e.g. INR → "Indian Rupee" / "भारतीय रुपया". */
const nameCache = {}
export function currencyName(code, lang = getLang()) {
  const key = lang + code
  if (!(key in nameCache)) {
    try {
      nameCache[key] = displayNames(lang, "currency").of(code)
    } catch {
      nameCache[key] = code
    }
  }
  return nameCache[key]
}

/** Country name in the current language (falls back to the English name). */
const countryCache = {}
export function countryName(iso, lang = getLang()) {
  if (lang === "en") return BY_ISO[iso]?.name ?? iso
  const key = lang + iso
  if (!(key in countryCache)) {
    try {
      countryCache[key] = displayNames(lang, "region").of(iso) || BY_ISO[iso]?.name
    } catch {
      countryCache[key] = BY_ISO[iso]?.name ?? iso
    }
  }
  return countryCache[key]
}

const symCache = {}
export function currencySymbol(code) {
  if (!(code in symCache)) {
    try {
      const parts = new Intl.NumberFormat("en", {
        style: "currency",
        currency: code,
        currencyDisplay: "narrowSymbol",
      }).formatToParts(0)
      symCache[code] = parts.find((p) => p.type === "currency")?.value ?? code
    } catch {
      symCache[code] = code
    }
    if (code === "BDT") symCache[code] = "৳"
  }
  return symCache[code]
}
