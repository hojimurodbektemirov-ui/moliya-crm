import { useMemo, useState } from 'react'
import { Lightbulb, PiggyBank, Repeat, TrendingDown } from 'lucide-react'
import { useStore } from '../store'
import { fmt, lastMonths, monthKey, monthTotals, pct } from '../utils'
import { CatIcon, Toggle, useCountUp } from '../components/ui'

const NEEDS = ['c-food', 'c-home', 'c-phone', 'c-health', 'c-transport', 'c-edu']

export function Savings() {
  const { data, update, toast } = useStore()
  const cur = data.settings.currency
  const months = lastMonths(4).slice(0, 3) // oxirgi 3 ta to'liq oy
  const [cuts, setCuts] = useState<Record<string, number>>({})

  const avgBy = useMemo(() => {
    const m = new Map<string, number>()
    for (const t of data.transactions) {
      if (t.kind !== 'expense' || !months.includes(monthKey(t.date)) || !t.categoryId) continue
      m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount / months.length)
    }
    return m
  }, [data.transactions, months])

  const income = months.reduce((s, m) => s + monthTotals(data.transactions, m).income, 0) / months.length
  const expense = [...avgBy.values()].reduce((a, b) => a + b, 0)
  const needs = NEEDS.reduce((s, id) => s + (avgBy.get(id) ?? 0), 0)
  const wants = expense - needs
  const saved = Math.max(0, income - expense)
  const split = [
    { name: 'Zarur ehtiyojlar', v: needs, target: 50, color: '#0ea5e9' },
    { name: 'Xohishlar', v: wants, target: 30, color: '#f59e0b' },
    { name: 'Jamg\'arma', v: saved, target: 20, color: '#22c55e' },
  ]

  const subs = data.recurring
  const subsMonthly = subs.filter((r) => r.active).reduce((s, r) => s + r.amount, 0)

  const variable = data.categories
    .filter((c) => c.kind === 'expense' && (avgBy.get(c.id) ?? 0) > 0 && c.id !== 'c-home' && c.id !== 'c-subs')
    .map((c) => ({ c, avg: avgBy.get(c.id) ?? 0 }))
    .sort((a, b) => b.avg - a.avg)

  const monthlySave = variable.reduce((s, x) => s + x.avg * ((cuts[x.c.id] ?? 0) / 100), 0)
  const anim = useCountUp(monthlySave * 12, 500)
  const base = Math.max(0, income - expense)

  const tips = useMemo(() => {
    const out: { title: string; text: string; save: number }[] = []
    const cafe = avgBy.get('c-cafe') ?? 0
    if (cafe > income * 0.05) out.push({ title: 'Kafe xarajatlari yuqori', text: `Daromadingizning ${pct(cafe, income)}% kafe va restoranlarga ketmoqda. Haftasiga 1–2 marta uyda ovqatlansangiz, katta farq qiladi.`, save: cafe * 0.35 })
    const tr = avgBy.get('c-transport') ?? 0
    if (tr > 0) out.push({ title: 'Transport', text: 'Qisqa masofalarda taksi o\'rniga metro yoki avtobusdan foydalaning.', save: tr * 0.25 })
    const inactive = data.recurring.filter((r) => !r.active)
    if (inactive.length) out.push({ title: "O'chirilgan obunalar", text: `${inactive.map((r) => r.name).join(', ')} o'chirilgan. Bankdagi avtoto'lov ham bekor qilinganini tekshiring.`, save: 0 })
    const fun = avgBy.get('c-fun') ?? 0
    if (fun > 0 && !data.budgets.some((b) => b.categoryId === 'c-fun')) out.push({ title: "Ko'ngilocharga limit yo'q", text: 'Byudjet qo\'ysangiz, oy oxirida kutilmagan xarajatlar kamayadi.', save: fun * 0.2 })
    if (saved < income * 0.2) out.push({ title: 'Avval o\'zingizga to\'lang', text: 'Maosh kelgan kuni 10–20% ni avtomatik jamg\'armaga o\'tkazing.', save: income * 0.1 })
    return out
  }, [avgBy, income, saved, data.recurring, data.budgets])

  const goals = data.goals.filter((g) => g.saved < g.target)

  return (
    <div className="stack page">
      <div className="grid kpis stagger">
        <div className="card glass kpi hero"><div className="kpi-top">O'rtacha oylik xarajat<span className="kpi-icon" style={{ background: 'rgba(255,255,255,.18)', color: '#fff' }}><TrendingDown size={18} /></span></div><div className="kpi-value">{fmt(expense, cur)}</div><div className="kpi-foot">Oxirgi 3 oy bo'yicha</div></div>
        <div className="card glass kpi"><div className="kpi-top">Doimiy to'lovlar<span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)' }}><Repeat size={18} /></span></div><div className="kpi-value">{fmt(subsMonthly, cur)}</div><div className="kpi-foot">Yiliga {fmt(subsMonthly * 12, cur, { compact: true })}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Oyiga tejalayotgan<span className="kpi-icon" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}><PiggyBank size={18} /></span></div><div className="kpi-value pos">{fmt(base, cur)}</div><div className="kpi-foot">Daromadning {pct(base, income)}%</div></div>
        <div className="card glass kpi"><div className="kpi-top">Tavsiyalar bilan<span className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)' }}><Lightbulb size={18} /></span></div><div className="kpi-value">+{fmt(tips.reduce((s, t) => s + t.save, 0), cur, { compact: true })}</div><div className="kpi-foot">qo'shimcha tejash imkoni / oy</div></div>
      </div>

      <div className="card glass">
        <div className="card-head"><div><h3>50 / 30 / 20 qoidasi</h3><div className="sub">Daromadning 50% zarur ehtiyojlarga, 30% xohishlarga, 20% jamg'armaga</div></div></div>
        <div className="split-bar">{split.map((x) => <i key={x.name} style={{ flexGrow: Math.max(x.v, 1), background: x.color }} />)}</div>
        <div className="grid cols-3" style={{ marginTop: 16 }}>
          {split.map((x) => {
            const p = pct(x.v, income)
            const ok = x.name === "Jamg'arma" ? p >= x.target : p <= x.target
            return (
              <div key={x.name} className="row" style={{ alignItems: 'flex-start' }}>
                <i style={{ width: 12, height: 12, borderRadius: 4, background: x.color, marginTop: 4 }} />
                <div className="grow">
                  <b>{x.name}</b>
                  <div className="kpi-value" style={{ fontSize: 22 }}>{p}% <span className="faint small" style={{ fontWeight: 500 }}>/ {x.target}%</span></div>
                  <div className="small faint">{fmt(x.v, cur)} oyiga · <span className={ok ? 'pos' : 'neg'}>{ok ? 'me\'yorda' : x.name === "Jamg'arma" ? 'kam' : 'ko\'p'}</span></div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card glass">
          <div className="card-head"><div><h3>"Agar kamaytirsam" simulyatori</h3><div className="sub">Har bir kategoriyani qancha qisqartirishni tanlang</div></div></div>
          <div className="stack" style={{ gap: 14 }}>
            {variable.map(({ c, avg }) => {
              const v = cuts[c.id] ?? 0
              return (
                <div key={c.id} className="row" style={{ gap: 12 }}>
                  <CatIcon icon={c.icon} color={c.color} size={34} />
                  <div className="grow">
                    <div className="row" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <b className="ellipsis">{c.name}</b>
                      <span className="small faint mono">{fmt(avg, cur, { compact: true })}/oy {v > 0 && <span className="pos">−{v}%</span>}</span>
                    </div>
                    <input type="range" className="slider" min={0} max={60} step={5} value={v} aria-label={`${c.name} qisqartirish`}
                      style={{ ['--p' as string]: `${(v / 60) * 100}%` }} onChange={(e) => setCuts({ ...cuts, [c.id]: Number(e.target.value) })} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="stack">
          <div className="card glass sim-result">
            <div className="muted">Yiliga qo'shimcha tejaysiz</div>
            <div className="sim-big">{fmt(Math.round(anim), cur)}</div>
            <div className="muted">Oyiga <b className="pos">{fmt(monthlySave, cur)}</b> · tejash darajasi {pct(base, income)}% → <b>{pct(base + monthlySave, income)}%</b></div>
            {goals.length > 0 && (
              <div className="stack" style={{ gap: 10, marginTop: 16 }}>
                {goals.map((g) => {
                  const left = g.target - g.saved
                  const share = base / goals.length
                  const before = share > 0 ? Math.ceil(left / share) : null
                  const after = share + monthlySave / goals.length > 0 ? Math.ceil(left / (share + monthlySave / goals.length)) : null
                  return (
                    <div key={g.id} className="row">
                      <span>{g.emoji}</span><span className="grow ellipsis">{g.name}</span>
                      <span className="small faint">{before ?? '∞'} oy</span><span className="faint">→</span>
                      <b className={after !== null && before !== null && after < before ? 'pos' : ''}>{after ?? '∞'} oy</b>
                    </div>
                  )
                })}
              </div>
            )}
            {monthlySave === 0 && <div className="small faint" style={{ marginTop: 12 }}>Chapdagi slayderlarni suring — natija shu yerda darhol o'zgaradi.</div>}
          </div>
          <div className="card glass">
            <div className="card-head"><h3>Tavsiyalar</h3></div>
            <div className="stack" style={{ gap: 12 }}>
              {tips.map((t) => (
                <div key={t.title} className="row" style={{ alignItems: 'flex-start' }}>
                  <span className="kpi-icon" style={{ background: 'var(--amber-soft)', color: 'var(--amber)', flex: 'none', width: 32, height: 32 }}><Lightbulb size={16} /></span>
                  <div className="grow"><b>{t.title}</b><div className="small muted">{t.text}</div></div>
                  {t.save > 0 && <span className="chip green">+{fmt(t.save, cur, { compact: true })}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card glass">
        <div className="card-head"><div><h3>Obunalar auditi</h3><div className="sub">Har bir obuna yiliga qancha turadi. Keragi yo'qlarini o'chiring</div></div></div>
        <div className="list">
          {[...subs].sort((a, b) => b.amount - a.amount).map((r) => {
            const c = data.categories.find((x) => x.id === r.categoryId)
            return (
              <div key={r.id} className="list-item" style={{ opacity: r.active ? 1 : 0.55 }}>
                <CatIcon icon={c?.icon} color={c?.color} size={36} />
                <div className="grow"><b>{r.name}</b><div className="small faint">{fmt(r.amount, cur)} / oy</div></div>
                <div style={{ textAlign: 'right' }}><b className="mono">{fmt(r.amount * 12, cur)}</b><div className="small faint">yiliga</div></div>
                <Toggle on={r.active} label={`${r.name} faol`} onChange={(v) => { update((d) => void (d.recurring = d.recurring.map((x) => (x.id === r.id ? { ...x, active: v } : x)))); toast(v ? `${r.name} yoqildi` : `${r.name} o'chirildi — yiliga ${fmt(r.amount * 12, cur)} tejaysiz`) }} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
