import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Bell, CalendarClock, Flag, HandCoins, Target } from 'lucide-react'
import { useStore } from '../store'
import type { Page } from '../types'
import { currentMonth, dateLabel, fmt, monthKey, pct, today } from '../utils'

interface Note { id: string; tone: 'red' | 'amber' | 'accent' | 'green'; icon: typeof Bell; title: string; text: string; page: Page }

export function useNotifications(): Note[] {
  const { data } = useStore()
  return useMemo(() => {
    const cur = data.settings.currency
    const cm = currentMonth()
    const t = today()
    const d = new Date().getDate()
    const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10)
    const out: Note[] = []
    for (const r of data.recurring) {
      if (!r.active || r.lastPaid === cm) continue
      if (r.day < d) out.push({ id: `r${r.id}`, tone: 'red', icon: CalendarClock, title: `${r.name} to'lanmagan`, text: `${r.day}-sana o'tdi · ${fmt(r.amount, cur)}`, page: 'recurring' })
      else if (r.day - d <= 3) out.push({ id: `r${r.id}`, tone: 'amber', icon: CalendarClock, title: `${r.name} yaqinlashmoqda`, text: `${r.day === d ? 'Bugun' : `${r.day - d} kundan keyin`} · ${fmt(r.amount, cur)}`, page: 'recurring' })
    }
    for (const b of data.budgets) {
      const spent = data.transactions.filter((x) => x.kind === 'expense' && x.categoryId === b.categoryId && monthKey(x.date) === cm).reduce((s, x) => s + x.amount, 0)
      const p = pct(spent, b.limit)
      const name = data.categories.find((c) => c.id === b.categoryId)?.name
      if (p > 100) out.push({ id: `b${b.id}`, tone: 'red', icon: AlertTriangle, title: `"${name}" byudjeti oshdi`, text: `${fmt(spent - b.limit, cur)} ortiqcha sarflandi`, page: 'budgets' })
      else if (p >= 80) out.push({ id: `b${b.id}`, tone: 'amber', icon: Target, title: `"${name}" byudjetining ${p}%i ishlatildi`, text: `${fmt(b.limit - spent, cur)} qoldi`, page: 'budgets' })
    }
    for (const x of data.debts) {
      if (x.paid >= x.amount || !x.dueDate) continue
      if (x.dueDate < t) out.push({ id: `d${x.id}`, tone: 'red', icon: HandCoins, title: `${x.person}: muddat o'tdi`, text: `${x.direction === 'lent' ? 'Sizga qaytarishi kerak' : 'Siz qaytarishingiz kerak'}: ${fmt(x.amount - x.paid, cur)}`, page: 'debts' })
      else if (x.dueDate <= inDays(14)) out.push({ id: `d${x.id}`, tone: 'amber', icon: HandCoins, title: `${x.person}: muddat yaqin`, text: `${dateLabel(x.dueDate)} · ${fmt(x.amount - x.paid, cur)}`, page: 'debts' })
    }
    for (const g of data.goals) if (g.saved >= g.target) out.push({ id: `g${g.id}`, tone: 'green', icon: Flag, title: `${g.emoji} ${g.name} — maqsadga erishildi!`, text: 'Tabriklaymiz 🎉', page: 'goals' })
    const order = { red: 0, amber: 1, accent: 2, green: 3 }
    return out.sort((a, b) => order[a.tone] - order[b.tone])
  }, [data])
}

export function NotificationBell({ go }: { go: (p: Page) => void }) {
  const notes = useNotifications()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const urgent = notes.filter((n) => n.tone === 'red' || n.tone === 'amber').length
  return (
    <div className="popover-anchor" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen(!open)} aria-label="Bildirishnomalar" aria-expanded={open} style={{ width: 40, height: 40 }}>
        <Bell />
        {urgent > 0 && <span className="badge bell-badge">{urgent}</span>}
      </button>
      {open && (
        <div className="popover glass" role="dialog" aria-label="Bildirishnomalar">
          <h4>Bildirishnomalar <span className="chip accent">{notes.length}</span></h4>
          {notes.length === 0 && <div className="empty" style={{ padding: 20 }}><b>Hammasi joyida ✓</b><div className="small">Muddati o'tgan to'lov yoki oshgan byudjet yo'q</div></div>}
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            {notes.map((n) => (
              <button key={n.id} className="notif" onClick={() => { setOpen(false); go(n.page) }}>
                <span className="dot" style={{ background: `var(--${n.tone === 'accent' ? 'accent' : n.tone}-soft)`, color: `var(--${n.tone === 'accent' ? 'accent-2' : n.tone})` }}><n.icon /></span>
                <span className="grow"><b style={{ display: 'block' }}>{n.title}</b><span className="small faint">{n.text}</span></span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
