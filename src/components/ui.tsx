import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import {
  BookOpen, Briefcase, Car, Coffee, Gamepad2, Gift, Heart, Home, Laptop, MoreHorizontal, Plus,
  Repeat, Shirt, ShoppingCart, Store, Wifi, X, Plane, Baby, PawPrint, Dumbbell, Fuel, Utensils, Smartphone,
  type LucideIcon,
} from 'lucide-react'

export const ICONS: Record<string, LucideIcon> = {
  briefcase: Briefcase, laptop: Laptop, store: Store, gift: Gift, plus: Plus, 'shopping-cart': ShoppingCart,
  coffee: Coffee, car: Car, home: Home, wifi: Wifi, heart: Heart, book: BookOpen, shirt: Shirt,
  gamepad: Gamepad2, repeat: Repeat, more: MoreHorizontal, plane: Plane, baby: Baby, pet: PawPrint,
  gym: Dumbbell, fuel: Fuel, food: Utensils, phone: Smartphone,
}

export function CatIcon({ icon, color, size = 40 }: { icon?: string; color?: string; size?: number }) {
  const I = ICONS[icon ?? 'more'] ?? MoreHorizontal
  const c = color ?? '#94a3b8'
  return (
    <span className="cat-icon" style={{ width: size, height: size, background: `${c}22`, color: c, boxShadow: `inset 0 0 0 1px ${c}33` }}>
      <I />
    </span>
  )
}

/**
 * Suyuq shisha indikator: harakat yo'nalishidagi qirra tezroq, orqadagi qirra sekinroq siljiydi —
 * shu sababli pill harakat paytida cho'ziladi va keyin "yig'iladi".
 */
export function useLiquidPill(container: RefObject<HTMLElement | null>, activeKey: string, axis: 'y' | 'x' = 'y') {
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 })
  const prev = useRef<{ a: number; b: number } | null>(null)

  const timer = useRef<number | undefined>(undefined)

  const measure = (animate: boolean) => {
    const root = container.current
    const el = root?.querySelector<HTMLElement>(`[data-key="${CSS.escape(activeKey)}"]`)
    if (!root || !el) return setStyle({ opacity: 0 })
    const a = axis === 'y' ? el.offsetTop : el.offsetLeft
    const size = axis === 'y' ? el.offsetHeight : el.offsetWidth
    const b = a + size
    const p = prev.current
    prev.current = { a, b }
    const [S, L] = axis === 'y' ? ['top', 'height'] : ['left', 'width']
    window.clearTimeout(timer.current)
    if (!animate || !p || (p.a === a && p.b === b)) {
      setStyle({ [S]: a, [L]: size, transition: 'none', opacity: 1 })
      return
    }
    const fast = '0.22s cubic-bezier(0.3,0.9,0.4,1)'
    const slow = '0.5s cubic-bezier(0.22,1,0.36,1)'
    if (a > p.a) {
      // 1) oldingi (pastki/o'ng) qirra tez yetib boradi — pill cho'ziladi
      setStyle({ [S]: p.a, [L]: b - p.a, transition: `${L} ${fast}`, opacity: 1 })
      // 2) orqadagi qirra yetib oladi — pill yig'iladi
      timer.current = window.setTimeout(() => setStyle({ [S]: a, [L]: size, transition: `${S} ${slow}, ${L} ${slow}`, opacity: 1 }), 150)
    } else {
      setStyle({ [S]: a, [L]: p.b - a, transition: `${S} ${fast}, ${L} ${fast}`, opacity: 1 })
      timer.current = window.setTimeout(() => setStyle({ [S]: a, [L]: size, transition: `${L} ${slow}`, opacity: 1 }), 150)
    }
  }

  useLayoutEffect(() => {
    measure(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey])

  useEffect(() => {
    const ro = new ResizeObserver(() => measure(false))
    if (container.current) ro.observe(container.current)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey])

  return style
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useLiquidPill(ref, value, 'x')
  return (
    <div className="tabs" ref={ref} role="tablist">
      <div className="liquid-pill" style={pill} />
      {options.map((o) => (
        <button key={o.value} data-key={o.value} role="tab" aria-selected={value === o.value} className={`tab ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? 'on' : ''}`} onClick={() => onChange(!on)}>
      <i />
    </button>
  )
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal glass" role="dialog" aria-modal="true" aria-label={title}>
        <h2>
          {title}
          <button className="icon-btn" onClick={onClose} aria-label="Yopish"><X /></button>
        </h2>
        {children}
        {footer && <div className="modal-actions">{footer}</div>}
      </div>
    </div>
  )
}

export function Progress({ value, color }: { value: number; color: string }) {
  const [w, setW] = useState(0)
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(Math.min(100, Math.max(0, value))))
    return () => cancelAnimationFrame(id)
  }, [value])
  return (
    <div className="progress">
      <i style={{ width: `${w}%`, background: color, color }} />
    </div>
  )
}

export function Empty({ icon: I, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <I />
      <b>{title}</b>
      {text && <div className="small">{text}</div>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  )
}

/** Raqamni "sanab" chiqaruvchi animatsiya */
export function useCountUp(target: number, ms = 900) {
  const [v, setV] = useState(target)
  const from = useRef(target)
  useEffect(() => {
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms)
      const e = 1 - Math.pow(1 - k, 3)
      setV(a + (target - a) * e)
      if (k < 1) raf = requestAnimationFrame(tick)
      else from.current = target
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return v
}

export const COLORS = ['#7c6dff', '#22c55e', '#0ea5e9', '#f59e0b', '#ef4444', '#ec4899', '#14b8a6', '#8b5cf6', '#f97316', '#64748b']
export const EMOJIS = ['🎯', '🛡️', '💻', '✈️', '🏠', '🚗', '💍', '🎓', '📱', '🏖️', '💰', '🎁']

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  return (
    <div className="row" style={{ flexWrap: 'wrap' }}>
      {COLORS.map((c) => (
        <button key={c} type="button" aria-label={c} onClick={() => onChange(c)}
          style={{ width: 28, height: 28, borderRadius: 9, border: value === c ? '2px solid var(--text)' : '2px solid transparent', background: c, boxShadow: value === c ? `0 0 0 3px ${c}55` : 'none', transition: 'all .2s' }} />
      ))}
    </div>
  )
}

/** So'mda yozilgan raqamni chiroyli kiritish: "1 250 000" */
export function MoneyInput({ value, onChange, className = 'input', autoFocus }: { value: number; onChange: (n: number) => void; className?: string; autoFocus?: boolean }) {
  const display = value ? String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ''
  return (
    <input className={className} inputMode="decimal" placeholder="0" autoFocus={autoFocus} value={display}
      onChange={(e) => {
        const n = Number(e.target.value.replace(/[^\d.]/g, ''))
        onChange(Number.isFinite(n) ? n : 0)
      }} />
  )
}
