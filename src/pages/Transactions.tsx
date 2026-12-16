import { useMemo, useState } from 'react'
import { Download, Plus, Receipt, Search } from 'lucide-react'
import { useStore } from '../store'
import type { Transaction } from '../types'
import { download, fmt, monthKey, monthLabel } from '../utils'
import { TxGrouped } from '../components/TxList'
import { Empty, Tabs } from '../components/ui'

type Filter = 'all' | 'expense' | 'income' | 'transfer'

export function Transactions({ onEdit, onAdd }: { onEdit: (t: Transaction) => void; onAdd: () => void }) {
  const { data, toast } = useStore()
  const cur = data.settings.currency
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<Filter>('all')
  const [acc, setAcc] = useState('')
  const [cat, setCat] = useState('')
  const [month, setMonth] = useState('')
  const [limit, setLimit] = useState(60)

  const months = useMemo(() => [...new Set(data.transactions.map((t) => monthKey(t.date)))].sort().reverse(), [data.transactions])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return data.transactions.filter((t) => {
      if (kind !== 'all' && t.kind !== kind) return false
      if (acc && t.accountId !== acc && t.toAccountId !== acc) return false
      if (cat && t.categoryId !== cat) return false
      if (month && monthKey(t.date) !== month) return false
      if (s) {
        const c = data.categories.find((c) => c.id === t.categoryId)?.name ?? ''
        if (!`${t.note ?? ''} ${c} ${t.amount}`.toLowerCase().includes(s)) return false
      }
      return true
    })
  }, [data.transactions, data.categories, q, kind, acc, cat, month])

  const inc = list.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0)
  const exp = list.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)

  const exportCsv = () => {
    const rows = [['Sana', 'Turi', 'Summa', 'Kategoriya', 'Hisob', 'Qaysi hisobga', 'Izoh']]
    const kindName = { income: 'Daromad', expense: 'Xarajat', transfer: "O'tkazma" }
    for (const t of list)
      rows.push([t.date, kindName[t.kind], String(t.amount), data.categories.find((c) => c.id === t.categoryId)?.name ?? '',
        data.accounts.find((a) => a.id === t.accountId)?.name ?? '', data.accounts.find((a) => a.id === t.toAccountId)?.name ?? '', t.note ?? ''])
    download(`tranzaksiyalar-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv')
    toast('CSV yuklab olindi')
  }

  return (
    <div className="stack page">
      <div className="grid kpis stagger">
        <div className="card glass kpi"><div className="kpi-top">Topildi</div><div className="kpi-value">{list.length}</div><div className="kpi-foot">tranzaksiya</div></div>
        <div className="card glass kpi"><div className="kpi-top">Daromad</div><div className="kpi-value pos">{fmt(inc, cur)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Xarajat</div><div className="kpi-value neg">{fmt(exp, cur)}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Farq</div><div className={`kpi-value ${inc - exp >= 0 ? 'pos' : 'neg'}`}>{fmt(inc - exp, cur, { sign: true })}</div></div>
      </div>
      <div className="card glass">
        <div className="toolbar">
          <div className="search"><Search /><input className="input" placeholder="Izoh, kategoriya yoki summa bo'yicha qidirish…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Tabs value={kind} onChange={setKind} options={[{ value: 'all', label: 'Barchasi' }, { value: 'expense', label: 'Xarajat' }, { value: 'income', label: 'Daromad' }, { value: 'transfer', label: "O'tkazma" }]} />
        </div>
        <div className="toolbar">
          <select className="select input" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Oy">
            <option value="">Barcha oylar</option>
            {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
          <select className="select input" value={acc} onChange={(e) => setAcc(e.target.value)} aria-label="Hisob">
            <option value="">Barcha hisoblar</option>
            {data.accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <select className="select input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Kategoriya">
            <option value="">Barcha kategoriyalar</option>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="grow" />
          <button className="btn" onClick={exportCsv}><Download /> CSV</button>
          <button className="btn primary" onClick={onAdd}><Plus /> Qo'shish</button>
        </div>
        {list.length ? (
          <>
            <TxGrouped txs={list.slice(0, limit)} onEdit={onEdit} />
            {list.length > limit && <div style={{ textAlign: 'center', marginTop: 12 }}><button className="btn" onClick={() => setLimit(limit + 100)}>Yana ko'rsatish ({list.length - limit})</button></div>}
          </>
        ) : (
          <Empty icon={Receipt} title="Tranzaksiya topilmadi" text="Filtrlarni o'zgartiring yoki yangi tranzaksiya qo'shing" action={<button className="btn primary" onClick={onAdd}><Plus /> Qo'shish</button>} />
        )}
      </div>
    </div>
  )
}
