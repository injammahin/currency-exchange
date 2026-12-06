import { useCallback, useEffect, useState } from "react"
import { BY_ISO } from "@/data/countries"

const MANUAL_KEY = "mudra:home" // user's explicit choice (localStorage)
const DETECTED_KEY = "mudra:home-detected" // IP result for this session

/** Best instant guess from the browser language, e.g. "en-IN" → IN. */
function localeGuess() {
  for (const lang of navigator.languages ?? [navigator.language]) {
    const region = lang?.split("-")[1]?.toUpperCase()
    if (region && BY_ISO[region]) return region
  }
  return null
}

async function ipCountry() {
  const sources = [
    ["https://api.country.is/", (j) => j.country],
    ["https://get.geojs.io/v1/ip/country.json", (j) => j.country],
  ]
  for (const [url, pick] of sources) {
    try {
      const res = await fetch(url, { cache: "no-store" })
      if (!res.ok) continue
      const iso = pick(await res.json())?.toUpperCase()
      if (iso) return iso
    } catch {
      /* try next */
    }
  }
  return null
}

/**
 * The visitor's home country.
 * Order: manual choice → this session's IP result → browser locale → US.
 * Returns { home, setHome, source } where source is "manual" | "ip" | "locale" | "default".
 */
export function useHomeCountry() {
  const [state, setState] = useState(() => {
    const manual = localStorage.getItem(MANUAL_KEY)
    if (manual && BY_ISO[manual]) return { home: manual, source: "manual" }
    const detected = sessionStorage.getItem(DETECTED_KEY)
    if (detected && BY_ISO[detected]) return { home: detected, source: "ip" }
    const loc = localeGuess()
    return loc ? { home: loc, source: "locale" } : { home: "US", source: "default" }
  })

  // Always re-check the IP on load (VPN / travel can change it); cached value is only the first paint.
  const isManual = state.source === "manual"
  useEffect(() => {
    if (isManual) return
    let alive = true
    ipCountry().then((iso) => {
      if (!alive || !iso || !BY_ISO[iso]) return
      sessionStorage.setItem(DETECTED_KEY, iso)
      setState((s) => (s.source === "manual" ? s : { home: iso, source: "ip" }))
    })
    return () => {
      alive = false
    }
  }, [isManual])

  const setHome = useCallback((iso) => {
    localStorage.setItem(MANUAL_KEY, iso)
    setState({ home: iso, source: "manual" })
  }, [])

  const resetToAuto = useCallback(() => {
    localStorage.removeItem(MANUAL_KEY)
    sessionStorage.removeItem(DETECTED_KEY)
    setState({ home: localeGuess() ?? "US", source: "locale" })
  }, [])

  return { ...state, setHome, resetToAuto }
}
