import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { LANGS, setLang, splitLang } from "./i18n.js"
import "./index.css"
import App from "./App.jsx"

// Language comes from the URL ("/bn/…" → Bengali) so every language has its own indexable pages.
const lang = setLang(splitLang(window.location.pathname).lang)
document.documentElement.lang = lang
document.documentElement.dir = LANGS[lang].dir

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
)
