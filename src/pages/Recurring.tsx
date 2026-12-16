import { useState } from 'react'
import { Check, Pencil, Plus, Repeat } from 'lucide-react'
import { useStore } from '../store'
import type { Recurring as R } from '../types'
import { currentMonth, fmt, toISO, uid } from '../utils'
import { CatIcon, Empty, Modal, MoneyInput, Toggle } from '../components/ui'

function RecModal({ r, onClose }: { r?: R; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const cats = data.categories.filter((c) => c.kind === 'expense')
  const [f, setF] = useState<R>(r ?? { id: uid(), name: '', amount: 0, categoryId: 'c-subs', accountId: data.accounts[0]?.id ?? '', day: 1, active: true })
  const save = () => {
    if (!f.name.trim() || f.amount <= 0) return
    update((d) => void (d.recurring = r ? d.recurring.map((x) => (x.id === r.id ? f : x)) : [...d.recurring, f]))
    toast('Saqlandi'); onClose()
  }
  const remove = () => { update((d) => void (d.recurring = d.recurring.filter((x) => x.id !== r!.id))); toast("O'chirildi"); onClose() }
  return (
    <Modal title={r ? "To'lovni tahrirlash" : "Doimiy to'lov qo'shish"} onClose={onClose} footer={<>
      {r && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="form-grid">
        <label className="field full"><span>Nomi</span><input className="input" autoFocus placeholder="Masalan: Netflix, ijara, kredit" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="field"><span>Summa</span><MoneyInput value={f.amount} onChange={(n) => setF({ ...f, amount: n })} /></label>
        <label className="field"><span>Har oyning qaysi kuni</span><input type="number" min={1} max={31} className="input" value={f.day} onChange={(e) => setF({ ...f, day: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })} /></label>
        <label className="field"><span>Kategoriya</span><select className="select input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="field"><span>Hisob</span><select className="select input" value={f.accountId} onChange={(e) => setF({ ...f, accountId: e.target.value })}>{data.accounts.filter((a) => !a.archived).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
      </div>
    </Modal>
  )
}

export function Recurring() {
  const { data, update, toast } = useStore()
  const cur = data.settings.currency
  const cm = currentMonth()
  const [edit, setEdit] = useState<R | 'new' | null>(null)
  const active = data.recurring.filter((r) => r.active)
  const monthly = active.reduce((s, r) => s + r.amount, 0)
  const paid = active.filter((r) => r.lastPaid === cm).reduce((s, r) => s + r.amount, 0)
  const now = new Date()
  const firstDow = (new Date(now.getFullYear(), now.getMonth(), 1).getDay() + 6) % 7
  const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

  const markPaid = (r: R) => {
    const date = toISO(new Date(now.getFullYear(), now.getMonth(), Math.min(r.day, dim)))
    update((d) => {
      d.recurring = d.recurring.map((x) => (x.id === r.id ? { ...x, lastPaid: cm } : x))
      d.transactions = [{ id: uid(), kind: 'expense', amount: r.amount, categoryId: r.categoryId, accountId: r.accountId, date: date > toISO(now) ? toISO(now) : date, note: r.name, createdAt: Date.now() }, ...d.transactions]
      d.transactions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    })
    toast(`"${r.name}" to'landi — xarajat yozildi`)
  }

  return (
    <div className="stack page">
      <div className="grid cols-3 stagger">
        <div className="card glass kpi hero"><div className="kpi-top">Oylik majburiy to'lovlar</div><div className="kpi-value">{fmt(monthly, cur)}</div><div className="kpi-foot">Yiliga {fmt(monthly * 12, cur, { compact: true })}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Bu oy to'landi</div><div className="kpi-value pos">{fmt(paid, cur)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Hali to'lanadi</div><div className="kpi-value">{fmt(monthly - paid, cur)}</div></div>
      </div>
      <div className="grid cols-2">
        <div className="card glass">
          <div className="card-head"><div><h3>Obunalar va doimiy to'lovlar</h3><div className="sub">"To'landi" bosilsa, xarajat avtomatik yoziladi</div></div><button className="btn primary" onClick={() => setEdit('new')}><Plus /> Qo'shish</button></div>
          {data.recurring.length ? (
            <div className="list">
              {[...data.recurring].sort((a, b) => a.day - b.day).map((r) => {
                const c = data.categories.find((c) => c.id === r.categoryId)
                const isPaid = r.lastPaid === cm
                return (
                  <div key={r.id} className="list-item" style={{ opacity: r.active ? 1 : 0.5 }}>
                    <CatIcon icon={c?.icon} color={c?.color} />
                    <div className="grow"><div style={{ fontWeight: 600 }} className="ellipsis">{r.name}</div><div className="small faint">Har oy {r.day}-sana · {data.accounts.find((a) => a.id === r.accountId)?.name}</div></div>
                    <b className="mono">{fmt(r.amount, cur)}</b>
                    {r.active && (isPaid ? <span className="chip green"><Check size={12} /> To'landi</span> : <button className="btn sm" onClick={() => markPaid(r)}>To'landi</button>)}
                    <Toggle on={r.active} label="Faol" onChange={(v) => update((d) => void (d.recurring = d.recurring.map((x) => (x.id === r.id ? { ...x, active: v } : x))))} />
                    <button className="icon-btn" onClick={() => setEdit(r)} aria-label="Tahrirlash"><Pencil /></button>
                  </div>
                )
              })}
            </div>
          ) : <Empty icon={Repeat} title="Doimiy to'lov yo'q" text="Ijara, internet, obunalar — barchasini bir joyda kuzating" />}
        </div>
        <div className="card glass">
          <div className="card-head"><h3>To'lovlar kalendari</h3></div>
          <div className="calendar-days" style={{ marginBottom: 6 }}>
            {['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'].map((d) => <div key={d} className="faint small" style={{ textAlign: 'center' }}>{d}</div>)}
          </div>
          <div className="calendar-days">
            {Array.from({ length: firstDow }, (_, i) => <div key={`b${i}`} className="cal-day blank" />)}
            {Array.from({ length: dim }, (_, i) => {
              const day = i + 1
              const items = active.filter((r) => Math.min(r.day, dim) === day)
              return (
                <div key={day} className={`cal-day ${day === now.getDate() ? 'today' : ''}`} title={items.map((r) => `${r.name}: ${fmt(r.amount, cur)}`).join('\n')}>
                  <span style={{ fontWeight: 600 }}>{day}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {items.map((r) => <i key={r.id} className="cal-dot" style={{ background: r.lastPaid === cm ? 'var(--green)' : data.categories.find((c) => c.id === r.categoryId)?.color }} />)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {edit && <RecModal r={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
