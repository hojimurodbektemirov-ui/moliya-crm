import { useRef, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Page } from '../types'

/** Ekran pastidagi suzuvchi shisha dock: sichqoncha yaqinlashganda ikonkalar kattalashadi */
export function Dock({ items, page, go, badges, extra }: {
  items: { key: Page; label: string; icon: LucideIcon }[]
  page: Page
  go: (p: Page) => void
  badges: Partial<Record<Page, number>>
  extra?: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [mx, setMx] = useState<number | null>(null)
  const scale = (el: HTMLElement | null) => {
    if (mx === null || !el) return 1
    const r = el.getBoundingClientRect()
    const d = Math.abs(mx - (r.left + r.width / 2))
    return 1 + Math.max(0, 1 - d / 140) * 0.55
  }
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  return (
    <nav className="dock glass" ref={ref} onMouseMove={(e) => setMx(e.clientX)} onMouseLeave={() => setMx(null)} aria-label="Asosiy menyu">
      {items.map((n) => {
        const s = scale(refs.current[n.key])
        return (
          <button key={n.key} ref={(el) => { refs.current[n.key] = el }} className={`dock-item ${page === n.key ? 'active' : ''}`}
            onClick={() => go(n.key)} aria-label={n.label} aria-current={page === n.key ? 'page' : undefined}
            style={{ ['--s' as string]: s }}>
            <n.icon />
            <span className="dock-tip">{n.label}</span>
            {!!badges[n.key] && <span className="badge dock-badge">{badges[n.key]}</span>}
          </button>
        )
      })}
      {extra && <><span className="dock-sep" />{extra}</>}
    </nav>
  )
}
