import { useMemo, useState } from 'react'
import { useStore } from '../store'
import { fmt, lastMonths, monthKey, monthLabel, monthTotals, pct } from '../utils'
import { AreaChart, BarChart, Donut } from '../components/Charts'
import { CatIcon, Progress, Tabs } from '../components/ui'

const WEEK = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya']

export function Reports() {
  const { data } = useStore()
  const cur = data.settings.currency
  const [range, setRange] = useState<'3' | '6' | '12'>('6')
  const [view, setView] = useState<'expense' | 'income'>('expense')
  const months = lastMonths(Number(range))
  const keys = new Set(months)
  const txs = useMemo(() => data.transactions.filter((t) => keys.has(monthKey(t.date))), [data.transactions, range]) // eslint-disable-line react-hooks/exhaustive-deps

  const flow = months.map((m) => monthTotals(data.transactions, m))
  const inc = flow.reduce((s, f) => s + f.income, 0)
  const exp = flow.reduce((s, f) => s + f.expense, 0)

  const cats = useMemo(() => {
    const m = new Map<string, number[]>()
    for (const t of txs) {
      if (t.kind !== view || !t.categoryId) continue
      const arr = m.get(t.categoryId) ?? months.map(() => 0)
      arr[months.indexOf(monthKey(t.date))] += t.amount
      m.set(t.categoryId, arr)
    }
    return [...m.entries()].map(([id, vals]) => {
      const c = data.categories.find((c) => c.id === id)
      const total = vals.reduce((a, b) => a + b, 0)
      const last = vals[vals.length - 1]
      const prev = vals[vals.length - 2] ?? 0
      return { id, name: c?.name ?? '—', color: c?.color ?? '#999', icon: c?.icon, value: total, avg: total / months.length, last, change: prev ? Math.round(((last - prev) / prev) * 100) : 0 }
    }).sort((a, b) => b.value - a.value)
  }, [txs, view, data.categories, months])

  const total = cats.reduce((s, c) => s + c.value, 0)

  const merchants = useMemo(() => {
    const m = new Map<string, { n: number; sum: number }>()
    for (const t of txs) if (t.kind === 'expense' && t.note) {
      const x = m.get(t.note) ?? { n: 0, sum: 0 }
      m.set(t.note, { n: x.n + 1, sum: x.sum + t.amount })
    }
    return [...m.entries()].sort((a, b) => b[1].sum - a[1].sum).slice(0, 8)
  }, [txs])

  const weekday = useMemo(() => {
    const v = [0, 0, 0, 0, 0, 0, 0]
    for (const t of txs) if (t.kind === 'expense') v[(new Date(t.date).getDay() + 6) % 7] += t.amount
    return v
  }, [txs])

  const savings = flow.map((f) => (f.income ? Math.round((f.net / f.income) * 100) : 0))

  return (
    <div className="stack page">
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <Tabs value={range} onChange={setRange} options={[{ value: '3', label: '3 oy' }, { value: '6', label: '6 oy' }, { value: '12', label: '12 oy' }]} />
      </div>
      <div className="grid kpis stagger">
        <div className="card glass kpi"><div className="kpi-top">Jami daromad</div><div className="kpi-value pos">{fmt(inc, cur, { compact: true })}</div><div className="kpi-foot">Oyiga o'rtacha {fmt(inc / months.length, cur, { compact: true })}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Jami xarajat</div><div className="kpi-value neg">{fmt(exp, cur, { compact: true })}</div><div className="kpi-foot">Oyiga o'rtacha {fmt(exp / months.length, cur, { compact: true })}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Tejaldi</div><div className="kpi-value">{fmt(inc - exp, cur, { compact: true })}</div><div className="kpi-foot">{pct(inc - exp, inc)}% daromaddan</div></div>
        <div className="card glass kpi"><div className="kpi-top">Kunlik o'rtacha xarajat</div><div className="kpi-value">{fmt(exp / (months.length * 30), cur, { compact: true })}</div></div>
      </div>
      <div className="grid cols-2-eq">
        <div className="card glass">
          <div className="card-head"><h3>Daromad va xarajat</h3></div>
          <BarChart currency={cur} labels={months.map((m) => monthLabel(m, true))} series={[{ name: 'Daromad', color: 'var(--green)', values: flow.map((f) => f.income) }, { name: 'Xarajat', color: 'var(--red)', values: flow.map((f) => f.expense) }]} />
        </div>
        <div className="card glass">
          <div className="card-head"><div><h3>Oylik sof natija</h3><div className="sub">Daromad − xarajat</div></div></div>
          <AreaChart currency={cur} labels={months.map((m) => monthLabel(m, true))} values={flow.map((f) => f.net)} color="#22d3ee" height={260} />
        </div>
      </div>
      <div className="card glass">
        <div className="card-head">
          <h3>Kategoriyalar bo'yicha</h3>
          <Tabs value={view} onChange={setView} options={[{ value: 'expense', label: 'Xarajat' }, { value: 'income', label: 'Daromad' }]} />
        </div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', alignItems: 'start' }}>
          <div style={{ position: 'sticky', top: 20 }}><Donut items={cats} currency={cur} size={230} /></div>
          <div className="list" style={{ gridColumn: 'span 2' }}>
            {cats.map((c) => (
              <div key={c.id} className="list-item">
                <CatIcon icon={c.icon} color={c.color} size={36} />
                <div className="grow">
                  <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                    <b className="ellipsis">{c.name}</b>
                    <span className="mono"><b>{fmt(c.value, cur)}</b> <span className="faint small">{pct(c.value, total)}%</span></span>
                  </div>
                  <Progress value={pct(c.value, cats[0]?.value ?? 1)} color={c.color} />
                  <div className="small faint" style={{ marginTop: 4 }}>
                    Oyiga o'rtacha {fmt(c.avg, cur, { compact: true })}
                    {c.change !== 0 && <> · bu oy <span className={(c.change > 0) === (view === 'expense') ? 'neg' : 'pos'}>{c.change > 0 ? '+' : ''}{c.change}%</span></>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="grid cols-3">
        <div className="card glass">
          <div className="card-head"><h3>Eng ko'p pul ketgan joylar</h3></div>
          <div className="list">
            {merchants.map(([name, v], i) => (
              <div key={name} className="row" style={{ padding: '7px 4px' }}>
                <span className="faint mono" style={{ width: 18 }}>{i + 1}</span>
                <span className="grow ellipsis">{name}</span>
                <span className="faint small">{v.n}×</span>
                <b className="mono">{fmt(v.sum, cur, { compact: true })}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Hafta kunlari bo'yicha xarajat</h3></div>
          <BarChart currency={cur} labels={WEEK} series={[{ name: 'Xarajat', color: 'var(--accent)', values: weekday }]} height={220} />
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Tejash darajasi</h3><span className="chip accent">maqsad 20%+</span></div>
          <div className="stack" style={{ gap: 10 }}>
            {months.map((m, i) => (
              <div key={m} className="row">
                <span style={{ width: 34 }} className="faint small">{monthLabel(m, true)}</span>
                <div className="grow"><Progress value={Math.max(0, savings[i])} color={savings[i] >= 20 ? 'var(--green)' : savings[i] >= 0 ? 'var(--amber)' : 'var(--red)'} /></div>
                <b className="mono small" style={{ width: 40, textAlign: 'right' }}>{savings[i]}%</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
