import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, CalendarClock, PiggyBank, Sparkles, TrendingUp, Wallet } from 'lucide-react'
import { useStore } from '../store'
import type { Page, Transaction } from '../types'
import { accountBalance, currentMonth, daysLeftInMonth, fmt, lastMonths, monthKey, monthLabel, monthTotals, netWorth, pct } from '../utils'
import { AreaChart, BarChart, Donut } from '../components/Charts'
import { TxRow } from '../components/TxList'
import { CatIcon, Progress, useCountUp } from '../components/ui'

export function Dashboard({ go, onEdit }: { go: (p: Page) => void; onEdit: (t: Transaction) => void }) {
  const { data } = useStore()
  const cur = data.settings.currency
  const cm = currentMonth()
  const months = lastMonths(6)
  const prevKey = months[months.length - 2]

  const now = monthTotals(data.transactions, cm)
  const prev = monthTotals(data.transactions, prevKey)
  const nw = netWorth(data)
  const nwAnim = useCountUp(nw)
  const savingsRate = now.income ? Math.round(((now.income - now.expense) / now.income) * 100) : 0

  const flow = months.map((m) => monthTotals(data.transactions, m))

  // Sof boylik tarixi: hozirgi qiymatdan orqaga qarab hisoblaymiz
  const nwHistory = useMemo(() => {
    const vals: number[] = []
    let v = nw
    for (let i = months.length - 1; i >= 0; i--) {
      vals.unshift(v)
      v -= flow[i].net
    }
    return vals
  }, [nw, flow, months.length])

  const byCat = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of data.transactions) if (t.kind === 'expense' && monthKey(t.date) === cm) m.set(t.categoryId!, (m.get(t.categoryId!) ?? 0) + t.amount)
    return [...m.entries()]
      .map(([id, value]) => { const c = data.categories.find((c) => c.id === id); return { name: c?.name ?? '—', color: c?.color ?? '#999', value, icon: c?.icon } })
      .sort((a, b) => b.value - a.value)
  }, [data.transactions, data.categories, cm])

  const spentByCat = (id: string) => data.transactions.filter((t) => t.kind === 'expense' && t.categoryId === id && monthKey(t.date) === cm).reduce((s, t) => s + t.amount, 0)

  const upcoming = data.recurring
    .filter((r) => r.active && r.lastPaid !== cm)
    .sort((a, b) => a.day - b.day)
    .slice(0, 4)

  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0)
  const expDelta = delta(now.expense, prev.expense)
  const incDelta = delta(now.income, prev.income)
  const dailyLeft = Math.max(0, (now.income - now.expense) / daysLeftInMonth())

  // Aqlli maslahat (insight)
  const top = byCat[0]
  const overBudget = data.budgets.map((b) => ({ b, spent: spentByCat(b.categoryId) })).filter((x) => x.spent > x.b.limit)
  const insight = overBudget.length
    ? `${overBudget.length} ta kategoriyada byudjet oshib ketdi. Eng kattasi: ${data.categories.find((c) => c.id === overBudget[0].b.categoryId)?.name}.`
    : top
      ? `Bu oy eng ko'p xarajat — "${top.name}" (${pct(top.value, now.expense)}%). Kuniga taxminan ${fmt(dailyLeft, cur, { compact: true })} sarflashingiz mumkin.`
      : 'Birinchi tranzaksiyangizni qo\'shing — tahlillar shu yerda paydo bo\'ladi.'

  return (
    <div className="stack page">
      <div className="grid kpis stagger">
        <div className="card glass kpi hero">
          <div className="kpi-top"><span>Sof boylik</span><span className="kpi-icon" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}><Wallet size={18} /></span></div>
          <div className="kpi-value">{fmt(Math.round(nwAnim), cur)}</div>
          <div className="kpi-foot">Hisoblar + qarzdorlik farqi</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>Bu oy daromad</span><span className="kpi-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><ArrowDownRight size={18} /></span></div>
          <div className="kpi-value">{fmt(now.income, cur)}</div>
          <div className="kpi-foot"><span className={`chip ${incDelta >= 0 ? 'green' : 'red'}`}>{incDelta >= 0 ? '+' : ''}{incDelta}%</span> o'tgan oyga nisbatan</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>Bu oy xarajat</span><span className="kpi-icon" style={{ background: 'var(--red-soft)', color: 'var(--red)' }}><ArrowUpRight size={18} /></span></div>
          <div className="kpi-value">{fmt(now.expense, cur)}</div>
          <div className="kpi-foot"><span className={`chip ${expDelta <= 0 ? 'green' : 'red'}`}>{expDelta >= 0 ? '+' : ''}{expDelta}%</span> o'tgan oyga nisbatan</div>
        </div>
        <div className="card glass kpi">
          <div className="kpi-top"><span>Tejash darajasi</span><span className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}><PiggyBank size={18} /></span></div>
          <div className="kpi-value">{savingsRate}%</div>
          <Progress value={savingsRate} color={savingsRate >= 20 ? 'var(--green)' : 'var(--amber)'} />
          <div className="kpi-foot">Tavsiya: kamida 20%</div>
        </div>
      </div>

      <div className="card glass row" style={{ gap: 14, padding: '14px 18px' }}>
        <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)', flex: 'none' }}><Sparkles size={18} /></span>
        <div className="grow"><b>Maslahat: </b><span className="muted">{insight}</span></div>
        <button className="btn sm" onClick={() => go('reports')}>Hisobotlar</button>
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          <div className="card-head">
            <div><h3>Pul oqimi</h3><div className="sub">Oxirgi 6 oy</div></div>
            <div className="legend"><span><i style={{ background: 'var(--green)' }} />Daromad</span><span><i style={{ background: 'var(--red)' }} />Xarajat</span></div>
          </div>
          <BarChart currency={cur} labels={months.map((m) => monthLabel(m, true))}
            series={[{ name: 'Daromad', color: 'var(--green)', values: flow.map((f) => f.income) }, { name: 'Xarajat', color: 'var(--red)', values: flow.map((f) => f.expense) }]} height={340} />
        </div>
        <div className="card glass">
          <div className="card-head"><div><h3>Xarajatlar tarkibi</h3><div className="sub">{monthLabel(cm)}</div></div></div>
          <Donut items={byCat} currency={cur} centerLabel="Bu oy" />
          <div className="list" style={{ marginTop: 12 }}>
            {byCat.slice(0, 4).map((c) => (
              <div key={c.name} className="row" style={{ padding: '6px 4px' }}>
                <i style={{ width: 10, height: 10, borderRadius: 3, background: c.color }} />
                <span className="grow ellipsis">{c.name}</span>
                <span className="faint small">{pct(c.value, now.expense)}%</span>
                <b className="mono">{fmt(c.value, cur, { compact: true })}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid cols-3">
        <div className="card glass">
          <div className="card-head"><div><h3>Sof boylik dinamikasi</h3><div className="sub">6 oy</div></div><TrendingUp size={18} className="faint" /></div>
          <AreaChart currency={cur} labels={months.map((m) => monthLabel(m, true))} values={nwHistory} height={180} />
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Byudjetlar</h3><button className="btn sm ghost" onClick={() => go('budgets')}>Barchasi</button></div>
          <div className="stack" style={{ gap: 14 }}>
            {data.budgets.slice(0, 4).map((b) => {
              const c = data.categories.find((c) => c.id === b.categoryId)
              const spent = spentByCat(b.categoryId)
              const p = pct(spent, b.limit)
              return (
                <div key={b.id}>
                  <div className="row" style={{ marginBottom: 6 }}>
                    <span className="grow ellipsis" style={{ fontWeight: 600 }}>{c?.name}</span>
                    <span className={`small ${p > 100 ? 'neg' : 'faint'}`}>{fmt(spent, cur, { compact: true })} / {fmt(b.limit, cur, { compact: true })}</span>
                  </div>
                  <Progress value={p} color={p > 100 ? 'var(--red)' : p > 80 ? 'var(--amber)' : c?.color ?? 'var(--accent)'} />
                </div>
              )
            })}
            {!data.budgets.length && <div className="faint">Hali byudjet yo'q</div>}
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Yaqin to'lovlar</h3><CalendarClock size={18} className="faint" /></div>
          <div className="list">
            {upcoming.map((r) => {
              const c = data.categories.find((c) => c.id === r.categoryId)
              const d = new Date().getDate()
              return (
                <div key={r.id} className="list-item" style={{ padding: '8px 4px' }}>
                  <CatIcon icon={c?.icon} color={c?.color} size={34} />
                  <div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{r.name}</div><div className="faint small">{r.day < d ? 'Muddati o\'tgan' : r.day === d ? 'Bugun' : `${r.day}-sana`}</div></div>
                  <b className="mono">{fmt(r.amount, cur, { compact: true })}</b>
                </div>
              )
            })}
            {!upcoming.length && <div className="faint">Bu oy barcha to'lovlar qilingan ✓</div>}
          </div>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          <div className="card-head"><h3>So'nggi tranzaksiyalar</h3><button className="btn sm ghost" onClick={() => go('transactions')}>Barchasi</button></div>
          <div className="list">{data.transactions.slice(0, 6).map((t) => <TxRow key={t.id} t={t} onEdit={onEdit} />)}</div>
        </div>
        <div className="stack">
          <div className="card glass">
            <div className="card-head"><h3>Hisoblar</h3><button className="btn sm ghost" onClick={() => go('accounts')}>Boshqarish</button></div>
            <div className="list">
              {data.accounts.filter((a) => !a.archived).map((a) => (
                <div key={a.id} className="row" style={{ padding: '8px 4px' }}>
                  <i style={{ width: 10, height: 30, borderRadius: 4, background: a.color }} />
                  <span className="grow">{a.name}</span>
                  <b className="mono">{fmt(accountBalance(a, data.transactions), cur)}</b>
                </div>
              ))}
            </div>
          </div>
          <div className="card glass">
            <div className="card-head"><h3>Maqsadlar</h3><button className="btn sm ghost" onClick={() => go('goals')}>Barchasi</button></div>
            <div className="stack" style={{ gap: 12 }}>
              {data.goals.slice(0, 3).map((g) => (
                <div key={g.id}>
                  <div className="row" style={{ marginBottom: 6 }}><span>{g.emoji}</span><span className="grow ellipsis" style={{ fontWeight: 600 }}>{g.name}</span><span className="faint small">{pct(g.saved, g.target)}%</span></div>
                  <Progress value={pct(g.saved, g.target)} color={g.color} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
