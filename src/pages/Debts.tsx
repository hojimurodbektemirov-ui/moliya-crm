import { useState } from 'react'
import { HandCoins, Pencil, Phone, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Debt } from '../types'
import { dateLabel, fmt, pct, today, uid } from '../utils'
import { Empty, Modal, MoneyInput, Progress, Tabs } from '../components/ui'

function DebtModal({ d: debt, onClose }: { d?: Debt; onClose: () => void }) {
  const { update, toast } = useStore()
  const [f, setF] = useState<Debt>(debt ?? { id: uid(), person: '', direction: 'lent', amount: 0, paid: 0, date: today() })
  const save = () => {
    if (!f.person.trim() || f.amount <= 0) return
    update((d) => void (d.debts = debt ? d.debts.map((x) => (x.id === debt.id ? f : x)) : [f, ...d.debts]))
    toast('Saqlandi'); onClose()
  }
  const remove = () => { update((d) => void (d.debts = d.debts.filter((x) => x.id !== debt!.id))); toast("O'chirildi"); onClose() }
  return (
    <Modal title={debt ? 'Qarzni tahrirlash' : 'Yangi qarz yozuvi'} onClose={onClose} footer={<>
      {debt && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="stack">
        <Tabs value={f.direction} onChange={(v) => setF({ ...f, direction: v })} options={[{ value: 'lent', label: 'Men qarz berdim' }, { value: 'borrowed', label: 'Men qarz oldim' }]} />
        <div className="form-grid">
          <label className="field"><span>Kim</span><input className="input" autoFocus placeholder="Ism" value={f.person} onChange={(e) => setF({ ...f, person: e.target.value })} /></label>
          <label className="field"><span>Telefon</span><input className="input" placeholder="+998 …" value={f.phone ?? ''} onChange={(e) => setF({ ...f, phone: e.target.value || undefined })} /></label>
          <label className="field"><span>Summa</span><MoneyInput value={f.amount} onChange={(n) => setF({ ...f, amount: n })} /></label>
          <label className="field"><span>Qaytarilgan</span><MoneyInput value={f.paid} onChange={(n) => setF({ ...f, paid: Math.min(n, f.amount || n) })} /></label>
          <label className="field"><span>Sana</span><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label className="field"><span>Qaytarish muddati</span><input type="date" className="input" value={f.dueDate ?? ''} onChange={(e) => setF({ ...f, dueDate: e.target.value || undefined })} /></label>
          <label className="field full"><span>Izoh</span><input className="input" value={f.note ?? ''} onChange={(e) => setF({ ...f, note: e.target.value || undefined })} /></label>
        </div>
      </div>
    </Modal>
  )
}

function PayModal({ d: debt, onClose }: { d: Debt; onClose: () => void }) {
  const { update, toast, data } = useStore()
  const left = debt.amount - debt.paid
  const [amt, setAmt] = useState(left)
  const apply = () => {
    update((d) => void (d.debts = d.debts.map((x) => (x.id === debt.id ? { ...x, paid: Math.min(x.amount, x.paid + amt) } : x))))
    toast(`${fmt(amt, data.settings.currency)} to'lov yozildi`); onClose()
  }
  return (
    <Modal title={`To'lov — ${debt.person}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={apply}>Yozib qo'yish</button></>}>
      <div className="stack">
        <div className="muted">Qolgan: <b>{fmt(left, data.settings.currency)}</b></div>
        <MoneyInput className="input amount-input" value={amt} onChange={setAmt} autoFocus />
        <div className="row"><button className="btn sm" onClick={() => setAmt(left)}>To'liq</button><button className="btn sm" onClick={() => setAmt(Math.round(left / 2))}>Yarmi</button></div>
      </div>
    </Modal>
  )
}

const initials = (n: string) => n.split(/\s+/).map((x) => x[0]).join('').slice(0, 2).toUpperCase()
const hue = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

export function Debts() {
  const { data } = useStore()
  const cur = data.settings.currency
  const [tab, setTab] = useState<'open' | 'lent' | 'borrowed' | 'closed'>('open')
  const [edit, setEdit] = useState<Debt | 'new' | null>(null)
  const [pay, setPay] = useState<Debt | null>(null)
  const open = data.debts.filter((d) => d.paid < d.amount)
  const lent = open.filter((d) => d.direction === 'lent').reduce((s, d) => s + d.amount - d.paid, 0)
  const borrowed = open.filter((d) => d.direction === 'borrowed').reduce((s, d) => s + d.amount - d.paid, 0)
  const list = data.debts.filter((d) =>
    tab === 'open' ? d.paid < d.amount : tab === 'closed' ? d.paid >= d.amount : d.direction === tab && d.paid < d.amount)

  return (
    <div className="stack page">
      <div className="grid cols-3 stagger">
        <div className="card glass kpi"><div className="kpi-top">Menga qaytarishlari kerak</div><div className="kpi-value pos">{fmt(lent, cur)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Men qaytarishim kerak</div><div className="kpi-value neg">{fmt(borrowed, cur)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Balans</div><div className={`kpi-value ${lent - borrowed >= 0 ? 'pos' : 'neg'}`}>{fmt(lent - borrowed, cur, { sign: true })}</div></div>
      </div>
      <div className="card glass">
        <div className="toolbar">
          <Tabs value={tab} onChange={setTab} options={[{ value: 'open', label: 'Ochiq' }, { value: 'lent', label: 'Berganlarim' }, { value: 'borrowed', label: 'Olganlarim' }, { value: 'closed', label: 'Yopilgan' }]} />
          <div className="grow" />
          <button className="btn primary" onClick={() => setEdit('new')}><Plus /> Qo'shish</button>
        </div>
        {list.length ? (
          <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
            {list.map((d) => {
              const p = pct(d.paid, d.amount)
              const overdue = d.dueDate && d.dueDate < today() && d.paid < d.amount
              const h = hue(d.person)
              return (
                <div key={d.id} className="card glass" style={{ boxShadow: 'none' }}>
                  <div className="row" style={{ marginBottom: 12 }}>
                    <span className="avatar" style={{ background: `linear-gradient(135deg, hsl(${h} 80% 60%), hsl(${(h + 50) % 360} 80% 50%))` }}>{initials(d.person)}</span>
                    <div className="grow">
                      <b>{d.person}</b>
                      <div className="small faint">{d.direction === 'lent' ? 'Siz berdingiz' : 'Siz oldingiz'} · {dateLabel(d.date)}</div>
                    </div>
                    {d.phone && <a className="icon-btn" href={`tel:${d.phone.replace(/\s/g, '')}`} aria-label="Qo'ng'iroq"><Phone /></a>}
                    <button className="icon-btn" onClick={() => setEdit(d)} aria-label="Tahrirlash"><Pencil /></button>
                  </div>
                  <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
                    <b className={`mono ${d.direction === 'lent' ? 'pos' : 'neg'}`} style={{ fontSize: 18 }}>{fmt(d.amount - d.paid, cur)}</b>
                    <span className="faint small">{fmt(d.paid, cur, { compact: true })} / {fmt(d.amount, cur, { compact: true })}</span>
                  </div>
                  <Progress value={p} color={d.direction === 'lent' ? 'var(--green)' : 'var(--red)'} />
                  <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
                    <span className="small">
                      {p >= 100 ? <span className="chip green">Yopildi ✓</span> : d.dueDate ? <span className={`chip ${overdue ? 'red' : 'amber'}`}>{overdue ? "Muddati o'tdi" : 'Muddat'}: {dateLabel(d.dueDate)}</span> : <span className="faint">Muddatsiz</span>}
                    </span>
                    {p < 100 && <button className="btn sm" onClick={() => setPay(d)}>To'lov</button>}
                  </div>
                  {d.note && <div className="small faint" style={{ marginTop: 8 }}>{d.note}</div>}
                </div>
              )
            })}
          </div>
        ) : <Empty icon={HandCoins} title="Yozuv yo'q" text="Kimga qarz berganingiz yoki kimdan olganingizni yozib boring — hech narsa unutilmaydi" />}
      </div>
      {edit && <DebtModal d={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {pay && <PayModal d={pay} onClose={() => setPay(null)} />}
    </div>
  )
}
