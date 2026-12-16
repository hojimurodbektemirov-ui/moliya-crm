import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, CornerDownLeft, Flag, HandCoins, Moon, Palette, Search, ShoppingBag, type LucideIcon } from 'lucide-react'
import { useStore } from '../store'
import type { Page, Transaction, TxKind } from '../types'
import { dateLabel, fmt } from '../utils'
import { CatIcon } from './ui'

interface Item {
  id: string
  group: string
  label: string
  hint?: string
  icon: ReactNode
  run: () => void
}

const Ico = ({ I }: { I: LucideIcon }) => <span className="pi-icon"><I /></span>

export function CommandPalette({ onClose, nav, go, addTx, editTx, toggleTheme }: {
  onClose: () => void
  nav: { key: Page; label: string; icon: LucideIcon }[]
  go: (p: Page) => void
  addTx: (k: TxKind) => void
  editTx: (t: Transaction) => void
  toggleTheme: () => void
}) {
  const { data } = useStore()
  const cur = data.settings.currency
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase()
    const has = (...t: (string | undefined)[]) => !s || t.some((x) => x?.toLowerCase().includes(s))
    const out: Item[] = []
    const actions: Item[] = [
      { id: 'a-exp', group: 'Amallar', label: "Xarajat qo'shish", hint: 'N', icon: <Ico I={ArrowUpRight} />, run: () => addTx('expense') },
      { id: 'a-inc', group: 'Amallar', label: "Daromad qo'shish", hint: 'D', icon: <Ico I={ArrowDownRight} />, run: () => addTx('income') },
      { id: 'a-plan', group: 'Amallar', label: 'Xaridlar rejasini ochish', icon: <Ico I={ShoppingBag} />, run: () => go('plans') },
      { id: 'a-goal', group: 'Amallar', label: "Maqsadga pul qo'shish", icon: <Ico I={Flag} />, run: () => go('goals') },
      { id: 'a-debt', group: 'Amallar', label: 'Qarz yozib qo\'yish', icon: <Ico I={HandCoins} />, run: () => go('debts') },
      { id: 'a-theme', group: 'Amallar', label: data.settings.theme === 'dark' ? 'Kunduzgi rejimga o\'tish' : 'Tungi rejimga o\'tish', icon: <Ico I={Moon} />, run: toggleTheme },
      { id: 'a-look', group: 'Amallar', label: "Ko'rinishni sozlash (shisha, ranglar)", icon: <Ico I={Palette} />, run: () => go('settings') },
    ]
    out.push(...actions.filter((a) => has(a.label)))
    out.push(...nav.filter((n) => has(n.label)).map((n) => ({ id: `p-${n.key}`, group: "Bo'limlar", label: n.label, icon: <Ico I={n.icon} />, run: () => go(n.key) })))
    if (s) {
      const txs = data.transactions.filter((t) => {
        const c = data.categories.find((c) => c.id === t.categoryId)?.name
        return has(t.note, c, String(t.amount))
      }).slice(0, 8)
      out.push(...txs.map((t) => {
        const c = data.categories.find((c) => c.id === t.categoryId)
        return { id: `t-${t.id}`, group: 'Tranzaksiyalar', label: t.note || c?.name || "O'tkazma", hint: `${dateLabel(t.date)} · ${fmt(t.kind === 'expense' ? -t.amount : t.amount, cur)}`, icon: <CatIcon icon={c?.icon ?? 'repeat'} color={c?.color ?? '#7c6dff'} size={32} />, run: () => editTx(t) }
      }))
      out.push(...data.goals.filter((g) => has(g.name)).map((g) => ({ id: `g-${g.id}`, group: 'Maqsadlar', label: `${g.emoji} ${g.name}`, hint: fmt(g.saved, cur, { compact: true }), icon: <Ico I={Flag} />, run: () => go('goals') })))
      out.push(...data.debts.filter((d) => has(d.person, d.note)).map((d) => ({ id: `d-${d.id}`, group: 'Qarzlar', label: d.person, hint: fmt(d.amount - d.paid, cur, { compact: true }), icon: <Ico I={HandCoins} />, run: () => go('debts') })))
      out.push(...(data.plans ?? []).filter((p) => has(p.title, p.note)).map((p) => ({ id: `pl-${p.id}`, group: 'Xaridlar rejasi', label: p.title, hint: fmt(p.price, cur, { compact: true }), icon: <Ico I={ShoppingBag} />, run: () => go('plans') })))
    }
    return out
  }, [q, data, nav, cur, go, addTx, editTx, toggleTheme])

  useEffect(() => setSel(0), [q])
  useEffect(() => {
    listRef.current?.querySelector('.sel')?.scrollIntoView({ block: 'nearest' })
  }, [sel])

  const run = (it?: Item) => {
    if (!it) return
    onClose()
    it.run()
  }

  let lastGroup = ''
  return (
    <div className="overlay palette-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette glass" role="dialog" aria-modal="true" aria-label="Buyruqlar paneli">
        <div className="palette-input">
          <Search size={20} />
          <input autoFocus placeholder="Qidiring yoki buyruq yozing…" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(items.length - 1, s + 1)) }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)) }
              else if (e.key === 'Enter') run(items[sel])
              else if (e.key === 'Escape') onClose()
            }} />
          <kbd>Esc</kbd>
        </div>
        <div className="palette-list" ref={listRef}>
          {items.length === 0 && <div className="empty" style={{ padding: 24 }}>Hech narsa topilmadi</div>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? <div className="palette-group">{it.group}</div> : null
            lastGroup = it.group
            return (
              <div key={it.id}>
                {head}
                <button className={`palette-item ${i === sel ? 'sel' : ''}`} onMouseMove={() => setSel(i)} onClick={() => run(it)}>
                  {it.icon}
                  <span className="grow ellipsis" style={{ fontWeight: 600 }}>{it.label}</span>
                  {it.hint && <span className="faint small">{it.hint}</span>}
                  {i === sel && <CornerDownLeft size={14} className="faint" />}
                </button>
              </div>
            )
          })}
        </div>
        <div className="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> tanlash</span><span><kbd>Enter</kbd> ochish</span><span><kbd>Esc</kbd> yopish</span></div>
      </div>
    </div>
  )
}
