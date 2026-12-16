import { useState } from 'react'
import { Archive, Banknote, CreditCard, Landmark, LineChart, Pencil, PiggyBank, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Account, AccountType } from '../types'
import { accountBalance, fmt, uid } from '../utils'
import { ColorPicker, Modal, MoneyInput } from '../components/ui'
import { Sparkline } from '../components/Charts'

export const ACC_TYPES: Record<AccountType, { label: string; icon: typeof Banknote }> = {
  naqd: { label: 'Naqd pul', icon: Banknote },
  karta: { label: 'Bank kartasi', icon: CreditCard },
  bank: { label: 'Bank hisobi', icon: Landmark },
  jamgarma: { label: "Jamg'arma", icon: PiggyBank },
  investitsiya: { label: 'Investitsiya', icon: LineChart },
}

function AccountModal({ acc, onClose }: { acc?: Account; onClose: () => void }) {
  const { update, toast, data } = useStore()
  const [f, setF] = useState<Account>(acc ?? { id: uid(), name: '', type: 'karta', initialBalance: 0, color: '#7c6dff' })
  const hasTx = acc && data.transactions.some((t) => t.accountId === acc.id || t.toAccountId === acc.id)
  const save = () => {
    if (!f.name.trim()) return
    update((d) => void (d.accounts = acc ? d.accounts.map((a) => (a.id === acc.id ? f : a)) : [...d.accounts, f]))
    toast(acc ? 'Hisob yangilandi' : "Hisob qo'shildi")
    onClose()
  }
  const remove = () => {
    update((d) => {
      if (hasTx) d.accounts = d.accounts.map((a) => (a.id === acc!.id ? { ...a, archived: !a.archived } : a))
      else d.accounts = d.accounts.filter((a) => a.id !== acc!.id)
    })
    toast(hasTx ? (acc!.archived ? 'Hisob tiklandi' : 'Hisob arxivlandi') : "Hisob o'chirildi")
    onClose()
  }
  return (
    <Modal title={acc ? 'Hisobni tahrirlash' : 'Yangi hisob'} onClose={onClose} footer={<>
      {acc && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}><Archive /> {hasTx ? (acc.archived ? 'Tiklash' : 'Arxivlash') : "O'chirish"}</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button>
      <button className="btn primary" onClick={save}>Saqlash</button>
    </>}>
      <div className="form-grid">
        <label className="field full"><span>Nomi</span><input className="input" autoFocus placeholder="Masalan: Kapitalbank Visa" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="field"><span>Turi</span>
          <select className="select input" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as AccountType })}>
            {Object.entries(ACC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="field"><span>Boshlang'ich qoldiq</span><MoneyInput value={f.initialBalance} onChange={(n) => setF({ ...f, initialBalance: n })} /></label>
        <div className="field full"><span>Rang</span><ColorPicker value={f.color} onChange={(c) => setF({ ...f, color: c })} /></div>
      </div>
    </Modal>
  )
}

export function Accounts() {
  const { data } = useStore()
  const cur = data.settings.currency
  const [edit, setEdit] = useState<Account | 'new' | null>(null)
  const active = data.accounts.filter((a) => !a.archived)
  const archived = data.accounts.filter((a) => a.archived)
  const total = active.reduce((s, a) => s + accountBalance(a, data.transactions), 0)

  const history = (a: Account) => {
    // oxirgi 30 kunlik balans izi
    const pts: number[] = []
    let b = accountBalance(a, data.transactions)
    const byDay = new Map<string, number>()
    for (const t of data.transactions) {
      const delta = (t.kind === 'income' && t.accountId === a.id ? t.amount : 0) - (t.kind === 'expense' && t.accountId === a.id ? t.amount : 0)
        + (t.kind === 'transfer' ? (t.toAccountId === a.id ? t.amount : 0) - (t.accountId === a.id ? t.amount : 0) : 0)
      if (delta) byDay.set(t.date, (byDay.get(t.date) ?? 0) + delta)
    }
    for (let i = 0; i < 30; i++) {
      const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10)
      pts.unshift(b)
      b -= byDay.get(d) ?? 0
    }
    return pts
  }

  return (
    <div className="stack page">
      <div className="card glass row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div><div className="muted">Barcha hisoblardagi mablag'</div><div className="kpi-value" style={{ fontSize: 30 }}>{fmt(total, cur)}</div></div>
        <button className="btn primary" onClick={() => setEdit('new')}><Plus /> Hisob qo'shish</button>
      </div>
      <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
        {active.map((a) => {
          const T = ACC_TYPES[a.type]
          const bal = accountBalance(a, data.transactions)
          const count = data.transactions.filter((t) => t.accountId === a.id || t.toAccountId === a.id).length
          return (
            <div key={a.id} className="acc-card" style={{ background: `linear-gradient(135deg, ${a.color}, ${a.color}99 60%, #0b0d17cc)` }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <div className="row"><T.icon size={20} /><b>{a.name}</b></div>
                <button className="icon-btn" style={{ color: '#fff' }} onClick={() => setEdit(a)} aria-label="Tahrirlash"><Pencil /></button>
              </div>
              <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <div style={{ opacity: 0.8, fontSize: 12 }}>{T.label} · {count} ta amal</div>
                  <div className="bal">{fmt(bal, cur)}</div>
                </div>
                <Sparkline values={history(a)} color="rgba(255,255,255,.9)" width={90} />
              </div>
            </div>
          )
        })}
      </div>
      {archived.length > 0 && (
        <div className="card glass">
          <div className="card-head"><h3>Arxivlangan hisoblar</h3></div>
          {archived.map((a) => (
            <div key={a.id} className="list-item" onClick={() => setEdit(a)} style={{ cursor: 'pointer' }}>
              <i style={{ width: 10, height: 30, borderRadius: 4, background: a.color }} />
              <span className="grow">{a.name}</span>
              <span className="faint">{fmt(accountBalance(a, data.transactions), cur)}</span>
            </div>
          ))}
        </div>
      )}
      {edit && <AccountModal acc={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
