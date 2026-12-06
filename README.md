# React Starter

Vite + React 19 with everything pre-wired.

## What's included

| Category | Packages |
|---|---|
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), `tw-animate-css` |
| UI | shadcn/ui (new-york, neutral) — Button, Card, Badge, Input, Dialog, Sonner toast |
| Icons | Font Awesome (solid, regular, brands) + `lucide-react` |
| Animation | `motion` (Framer Motion), `gsap` + `@gsap/react`, `aos`, `lenis` (smooth scroll), `react-intersection-observer` |

## Getting started

```bash
npm install
npm run dev
```

## Add more shadcn components

```bash
npx shadcn@latest add accordion tabs dropdown-menu
```

Components land in `src/components/ui`. Import with the `@/` alias:

```jsx
import { Button } from "@/components/ui/button"
```

## Quick snippets

```jsx
// Font Awesome
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome"
import { faHouse } from "@fortawesome/free-solid-svg-icons"
<FontAwesomeIcon icon={faHouse} />

// Motion
import { motion } from "motion/react"
<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />

// AOS (already initialised in main.jsx)
<div data-aos="fade-up">...</div>
```
