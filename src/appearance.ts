import type { GlassLook, Settings } from './types'

export const LOOKS: Record<GlassLook, { name: string; desc: string; preview: string }> = {
  aurora: { name: 'Aurora', desc: "Rangli nurlar ustida shisha", preview: 'linear-gradient(135deg,#5b4bff,#d946ef 55%,#0ea5e9)' },
  muzlik: { name: 'Muzlik', desc: "Qalin, sovuq muzdek xira shisha", preview: 'linear-gradient(135deg,#bae6fd,#e0e7ff 50%,#a5b4fc)' },
  billur: { name: 'Billur', desc: "Deyarli tiniq, yorqin fon ko'rinadi", preview: 'linear-gradient(135deg,#22d3ee,#a3e635 50%,#f472b6)' },
  sutli: { name: 'Sutli', desc: "Yumshoq, sut rangli mat panellar", preview: 'linear-gradient(135deg,#f5f5f4,#e7e5e4 50%,#d6d3d1)' },
}

export const PALETTES: { name: string; color: string }[] = [
  { name: 'Binafsha', color: '#7c6dff' },
  { name: 'Okean', color: '#0ea5e9' },
  { name: 'Zumrad', color: '#10b981' },
  { name: 'Shafaq', color: '#f97316' },
  { name: 'Atirgul', color: '#ec4899' },
]

const hexToRgb = (hex: string) => {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const mix = (hex: string, to: number, k: number) => {
  const [r, g, b] = hexToRgb(hex)
  const m = (c: number) => Math.round(c + (to - c) * k)
  return `rgb(${m(r)}, ${m(g)}, ${m(b)})`
}

/** Sozlamalarni CSS o'zgaruvchilari va data-* atributlari sifatida <html> ga qo'llaydi */
export function applyAppearance(s: Settings) {
  const el = document.documentElement
  el.dataset.theme = s.theme
  el.dataset.look = s.look
  el.dataset.density = s.density
  el.dataset.motion = s.motion ? 'on' : 'off'
  el.dataset.nav = s.navMode
  const [r, g, b] = hexToRgb(s.accent)
  el.style.setProperty('--accent', s.theme === 'dark' ? mix(s.accent, 255, 0.08) : mix(s.accent, 0, 0.08))
  el.style.setProperty('--accent-2', mix(s.accent, 255, 0.3))
  el.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`)
  el.style.setProperty('--accent-soft', `rgba(${r}, ${g}, ${b}, ${s.theme === 'dark' ? 0.18 : 0.11})`)
  el.style.setProperty('--blur', `${s.blur}px`)
  el.style.setProperty('--radius', `${s.radius}px`)
  el.style.setProperty('--radius-sm', `${Math.max(6, Math.round(s.radius * 0.6))}px`)
  el.style.setProperty('--fs', String(s.fontScale))
}

/** Tungi/kunduzgi rejimni bosilgan nuqtadan doira shaklida ochib almashtiradi */
export function themeWipe(e: { clientX: number; clientY: number } | null, apply: () => void, motion: boolean) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  if (!doc.startViewTransition || !motion || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()
  const x = e?.clientX ?? innerWidth / 2
  const y = e?.clientY ?? 0
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const t = doc.startViewTransition(() => {
    apply()
  })
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}
