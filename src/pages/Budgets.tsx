import { useState } from 'react'
import { Pencil, Plus, Target } from 'lucide-react'
import { useStore } from '../store'
import type { Budget } from '../types'
import { currentMonth, daysLeftInMonth, fmt, monthKey, monthLabel, pct, uid } from '../utils'
import { CatIcon, Empty, Modal, MoneyInput, Progress } from '../components/ui'

function BudgetModal({ b, onClose }: { b?: Budget; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const used = new Set(data.budgets.map((x) => x.categoryId))
  const options = data.categories.filter((c) => c.kind === 'expense' && (!used.has(c.id) || c.id === b?.categoryId))
  const [categoryId, setCat] = useState(b?.categoryId ?? options[0]?.id ?? '')
  const [limit, setLimit] = useState(b?.limit ?? 1_000_000)
  // o'rtacha 3 oylik xarajat — tavsiya uchun
  const avg = (() => {
    const cm = currentMonth()
    const sum = data.transactions.filter((t) => t.kind === 'expense' && t.categoryId === categoryId && monthKey(t.date) < cm && monthKey(t.date) >= monthKey(new Date(Date.now() - 95 * 864e5).toISOString())).reduce((s, t) => s + t.amount, 0)
    return Math.round(sum / 3 / 1000) * 1000
  })()
  const save = () => {
    if (!categoryId || limit <= 0) return
    update((d) => void (d.budgets = b ? d.budgets.map((x) => (x.id === b.id ? { ...x, categoryId, limit } : x)) : [...d.budgets, { id: uid(), categoryId, limit }]))
    toast('Byudjet saqlandi')
    onClose()
  }
  const remove = () => { update((d) => void (d.budgets = d.budgets.filter((x) => x.id !== b!.id))); toast("Byudjet o'chirildi"); onClose() }
  const max = Math.max(limit * 2, avg * 2, 2_000_000)
  return (
    <Modal title={b ? 'Byudjetni tahrirlash' : 'Yangi byudjet'} onClose={onClose} footer={<>
      {b && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="stack">
        <label className="field"><span>Kategoriya</span>
          <select className="select input" value={categoryId} onChange={(e) => setCat(e.target.value)}>
            {options.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Oylik limit</span><MoneyInput className="input amount-input" value={limit} onChange={setLimit} /></label>
        <input type="range" className="slider" min={0} max={max} step={50_000} value={limit} style={{ ['--p' as string]: `${(limit / max) * 100}%` }} onChange={(e) => setLimit(Number(e.target.value))} aria-label="Limit" />
        {avg > 0 && <div className="row small muted">Oxirgi 3 oyda o'rtacha: <b>{fmt(avg, data.settings.currency)}</b> <button className="btn sm" onClick={() => setLimit(avg)}>Shuni qo'yish</button></div>}
      </div>
    </Modal>
  )
}

export function Budgets() {
  const { data } = useStore()
  const cur = data.settings.currency
  const cm = currentMonth()
  const [edit, setEdit] = useState<Budget | 'new' | null>(null)
  const spent = (id: string) => data.transactions.filter((t) => t.kind === 'expense' && t.categoryId === id && monthKey(t.date) === cm).reduce((s, t) => s + t.amount, 0)
  const totalLimit = data.budgets.reduce((s, b) => s + b.limit, 0)
  const totalSpent = data.budgets.reduce((s, b) => s + spent(b.categoryId), 0)
  const left = totalLimit - totalSpent
  const days = daysLeftInMonth()

  return (
    <div className="stack page">
      <div className="grid kpis stagger">
        <div className="card glass kpi hero"><div className="kpi-top">Umumiy limit</div><div className="kpi-value">{fmt(totalLimit, cur)}</div><div className="kpi-foot">{monthLabel(cm)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Sarflandi</div><div className="kpi-value">{fmt(totalSpent, cur)}</div><Progress value={pct(totalSpent, totalLimit)} color={totalSpent > totalLimit ? 'var(--red)' : 'var(--accent)'} /></div>
        <div className="card glass kpi"><div className="kpi-top">Qoldi</div><div className={`kpi-value ${left < 0 ? 'neg' : 'pos'}`}>{fmt(left, cur)}</div><div className="kpi-foot">{days} kun qoldi</div></div>
        <div className="card glass kpi"><div className="kpi-top">Kunlik limit</div><div className="kpi-value">{fmt(Math.max(0, left / days), cur)}</div><div className="kpi-foot">oy oxirigacha</div></div>
      </div>
      <div className="card glass">
        <div className="card-head"><div><h3>Kategoriya byudjetlari</h3><div className="sub">YNAB uslubi: har bir so'mga vazifa bering</div></div><button className="btn primary" onClick={() => setEdit('new')}><Plus /> Byudjet</button></div>
        {data.budgets.length ? (
          <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
            {data.budgets.map((b) => {
              const c = data.categories.find((c) => c.id === b.categoryId)
              const s = spent(b.categoryId)
              const p = pct(s, b.limit)
              const status = p > 100 ? { t: 'Oshib ketdi', c: 'red' } : p > 80 ? { t: 'Ehtiyot bo\'ling', c: 'amber' } : { t: 'Yaxshi', c: 'green' }
              return (
                <div key={b.id} className="card glass" style={{ boxShadow: 'none' }}>
                  <div className="row" style={{ marginBottom: 14 }}>
                    <CatIcon icon={c?.icon} color={c?.color} />
                    <div className="grow"><b>{c?.name}</b><div><span className={`chip ${status.c}`}>{status.t}</span></div></div>
                    <button className="icon-btn" onClick={() => setEdit(b)} aria-label="Tahrirlash"><Pencil /></button>
                  </div>
                  <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                    <b className="mono" style={{ fontSize: 18 }}>{fmt(s, cur)}</b>
                    <span className="faint">/ {fmt(b.limit, cur)}</span>
                  </div>
                  <Progress value={p} color={p > 100 ? 'var(--red)' : p > 80 ? 'var(--amber)' : c?.color ?? 'var(--accent)'} />
                  <div className="small faint" style={{ marginTop: 8 }}>{p}% ishlatildi · {b.limit - s >= 0 ? `${fmt(b.limit - s, cur)} qoldi` : `${fmt(s - b.limit, cur)} ortiqcha`}</div>
                </div>
              )
            })}
          </div>
        ) : <Empty icon={Target} title="Byudjet yo'q" text="Xarajatlaringizni nazorat qilish uchun kategoriyalarga limit qo'ying" action={<button className="btn primary" onClick={() => setEdit('new')}><Plus /> Byudjet yaratish</button>} />}
      </div>
      {edit && <BudgetModal b={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
