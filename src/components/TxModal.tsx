import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Transaction, TxKind } from '../types'
import { today, uid } from '../utils'
import { CatIcon, Modal, MoneyInput, Tabs } from './ui'

export function TxModal({ tx, defaultKind = 'expense', onClose }: { tx?: Transaction; defaultKind?: TxKind; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const accounts = data.accounts.filter((a) => !a.archived)
  const [kind, setKind] = useState<TxKind>(tx?.kind ?? defaultKind)
  const [amount, setAmount] = useState(tx?.amount ?? 0)
  const [accountId, setAccountId] = useState(tx?.accountId ?? accounts[0]?.id ?? '')
  const [toAccountId, setTo] = useState(tx?.toAccountId ?? accounts[1]?.id ?? '')
  const [categoryId, setCat] = useState(tx?.categoryId ?? '')
  const [date, setDate] = useState(tx?.date ?? today())
  const [note, setNote] = useState(tx?.note ?? '')
  const [err, setErr] = useState('')

  const cats = data.categories.filter((c) => c.kind === (kind === 'income' ? 'income' : 'expense'))

  const save = () => {
    if (!amount || amount <= 0) return setErr('Summani kiriting')
    if (!accountId) return setErr('Hisobni tanlang')
    if (kind !== 'transfer' && !categoryId) return setErr('Kategoriyani tanlang')
    if (kind === 'transfer' && (!toAccountId || toAccountId === accountId)) return setErr("Boshqa hisobni tanlang")
    const next: Transaction = {
      id: tx?.id ?? uid(), kind, amount, accountId, date, note: note.trim() || undefined,
      categoryId: kind === 'transfer' ? undefined : categoryId,
      toAccountId: kind === 'transfer' ? toAccountId : undefined,
      createdAt: tx?.createdAt ?? Date.now(),
    }
    update((d) => {
      d.transactions = tx ? d.transactions.map((t) => (t.id === tx.id ? next : t)) : [next, ...d.transactions]
      d.transactions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
    })
    toast(tx ? 'Tranzaksiya yangilandi' : 'Tranzaksiya qo\'shildi')
    onClose()
  }

  const remove = () => {
    update((d) => void (d.transactions = d.transactions.filter((t) => t.id !== tx!.id)))
    toast("Tranzaksiya o'chirildi")
    onClose()
  }

  return (
    <Modal title={tx ? 'Tranzaksiyani tahrirlash' : 'Yangi tranzaksiya'} onClose={onClose}
      footer={<>
        {tx && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 /> O'chirish</button>}
        <button className="btn" onClick={onClose}>Bekor qilish</button>
        <button className="btn primary" onClick={save}>{tx ? 'Saqlash' : "Qo'shish"}</button>
      </>}>
      <div className="stack">
        <Tabs value={kind} onChange={(k) => { setKind(k); setCat('') }} options={[
          { value: 'expense', label: 'Xarajat' }, { value: 'income', label: 'Daromad' }, { value: 'transfer', label: "O'tkazma" },
        ]} />
        <label className="field">
          <span>Summa</span>
          <MoneyInput className={`input amount-input ${kind === 'income' ? 'pos' : kind === 'expense' ? 'neg' : ''}`} value={amount} onChange={setAmount} autoFocus />
        </label>
        {kind !== 'transfer' && (
          <div className="field">
            <span>Kategoriya</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 8 }}>
              {cats.map((c) => (
                <button key={c.id} type="button" onClick={() => setCat(c.id)} className="glass"
                  style={{ borderRadius: 14, padding: '10px 6px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600,
                    boxShadow: categoryId === c.id ? `0 0 0 2px ${c.color}, 0 6px 20px ${c.color}44` : 'none', transition: 'box-shadow .25s, transform .25s', transform: categoryId === c.id ? 'translateY(-2px)' : 'none' }}>
                  <CatIcon icon={c.icon} color={c.color} size={34} />
                  <span className="ellipsis" style={{ maxWidth: '100%' }}>{c.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="form-grid">
          <label className="field">
            <span>{kind === 'transfer' ? 'Qaysi hisobdan' : 'Hisob'}</span>
            <select className="select input" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          {kind === 'transfer' ? (
            <label className="field">
              <span>Qaysi hisobga</span>
              <select className="select input" value={toAccountId} onChange={(e) => setTo(e.target.value)}>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </label>
          ) : (
            <label className="field">
              <span>Sana</span>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          )}
          {kind === 'transfer' && (
            <label className="field">
              <span>Sana</span>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
          )}
          <label className={`field ${kind === 'transfer' ? '' : 'full'}`}>
            <span>Izoh</span>
            <input className="input" placeholder="Masalan: Korzinka" value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
          </label>
        </div>
        {err && <div className="chip red" style={{ alignSelf: 'flex-start' }}>{err}</div>}
      </div>
    </Modal>
  )
}
