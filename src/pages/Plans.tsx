import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Plan, PlanStage } from '../types'
import { accountBalance, fmt, today, uid } from '../utils'
import { Modal, MoneyInput, Tabs } from '../components/ui'

export const STAGES: { key: PlanStage; label: string; color: string; hint: string }[] = [
  { key: 'idea', label: "G'oya", color: '#94a3b8', hint: 'Xohlayman, lekin hali o\'ylab ko\'raman' },
  { key: 'saving', label: "Pul yig'ilmoqda", color: '#f59e0b', hint: 'Byudjetga kiritildi' },
  { key: 'ready', label: 'Olishga tayyor', color: '#0ea5e9', hint: 'Pul bor, faqat vaqtini kutyapman' },
  { key: 'bought', label: 'Sotib olindi', color: '#22c55e', hint: 'Bajarildi' },
]
const PRIO: Record<Plan['priority'], { label: string; cls: string }> = {
  past: { label: 'Past', cls: 'accent' }, orta: { label: "O'rta", cls: 'amber' }, yuqori: { label: 'Muhim', cls: 'red' },
}

function PlanModal({ plan, onClose }: { plan?: Plan; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const [f, setF] = useState<Plan>(plan ?? { id: uid(), title: '', price: 0, stage: 'idea', priority: 'orta', categoryId: 'c-other', createdAt: Date.now() })
  const save = () => {
    if (!f.title.trim() || f.price <= 0) return
    update((d) => void (d.plans = plan ? d.plans.map((p) => (p.id === plan.id ? f : p)) : [f, ...d.plans]))
    toast('Reja saqlandi'); onClose()
  }
  const remove = () => { update((d) => void (d.plans = d.plans.filter((p) => p.id !== plan!.id))); toast("Reja o'chirildi"); onClose() }
  return (
    <Modal title={plan ? 'Rejani tahrirlash' : 'Yangi xarid rejasi'} onClose={onClose} footer={<>
      {plan && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="form-grid">
        <label className="field full"><span>Nima sotib olmoqchisiz?</span><input className="input" autoFocus placeholder="Masalan: Yangi telefon" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label className="field"><span>Taxminiy narx</span><MoneyInput value={f.price} onChange={(n) => setF({ ...f, price: n })} /></label>
        <label className="field"><span>Bosqich</span>
          <select className="select input" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value as PlanStage })}>{STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
        </label>
        <div className="field full"><span>Muhimlik</span>
          <Tabs value={f.priority} onChange={(v) => setF({ ...f, priority: v })} options={[{ value: 'past', label: 'Past' }, { value: 'orta', label: "O'rta" }, { value: 'yuqori', label: 'Muhim' }]} />
        </div>
        <label className="field"><span>Kategoriya</span>
          <select className="select input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>{data.categories.filter((c) => c.kind === 'expense').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        </label>
        <label className="field"><span>Izoh</span><input className="input" value={f.note ?? ''} onChange={(e) => setF({ ...f, note: e.target.value || undefined })} /></label>
      </div>
    </Modal>
  )
}

function BoughtModal({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const accs = data.accounts.filter((a) => !a.archived)
  const [price, setPrice] = useState(plan.price)
  const [acc, setAcc] = useState(accs[0]?.id ?? '')
  const record = () => {
    update((d) => {
      d.transactions = [{ id: uid(), kind: 'expense', amount: price, accountId: acc, categoryId: plan.categoryId ?? 'c-other', date: today(), note: plan.title, createdAt: Date.now() }, ...d.transactions]
      d.plans = d.plans.map((p) => (p.id === plan.id ? { ...p, price } : p))
    })
    toast(`"${plan.title}" xarajat sifatida yozildi`); onClose()
  }
  return (
    <Modal title={`🎉 ${plan.title} sotib olindi`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Yozmaslik</button><button className="btn primary" onClick={record}>Xarajatga yozish</button></>}>
      <div className="stack">
        <p className="muted" style={{ margin: 0 }}>Xaridni tranzaksiyalarga ham yozib qo'yaymi? Hisob balansi avtomatik kamayadi.</p>
        <div className="form-grid">
          <label className="field"><span>Haqiqiy narx</span><MoneyInput value={price} onChange={setPrice} /></label>
          <label className="field"><span>Qaysi hisobdan</span>
            <select className="select input" value={acc} onChange={(e) => setAcc(e.target.value)}>
              {accs.map((a) => <option key={a.id} value={a.id}>{a.name} · {fmt(accountBalance(a, data.transactions), data.settings.currency, { compact: true })}</option>)}
            </select>
          </label>
        </div>
      </div>
    </Modal>
  )
}

export function Plans() {
  const { data, update } = useStore()
  const cur = data.settings.currency
  const plans = data.plans ?? []
  const [edit, setEdit] = useState<Plan | 'new' | null>(null)
  const [bought, setBought] = useState<Plan | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<PlanStage | null>(null)

  const move = (id: string, stage: PlanStage) => {
    const p = plans.find((x) => x.id === id)
    if (!p || p.stage === stage) return
    update((d) => void (d.plans = d.plans.map((x) => (x.id === id ? { ...x, stage } : x))))
    if (stage === 'bought') setBought({ ...p, stage })
  }

  const sum = (st: PlanStage) => plans.filter((p) => p.stage === st).reduce((s, p) => s + p.price, 0)
  const open = plans.filter((p) => p.stage !== 'bought')
  const openTotal = open.reduce((s, p) => s + p.price, 0)
  const liquid = data.accounts.filter((a) => !a.archived && a.type !== 'jamgarma' && a.type !== 'investitsiya').reduce((s, a) => s + accountBalance(a, data.transactions), 0)

  return (
    <div className="stack page">
      <div className="grid kpis stagger">
        <div className="card glass kpi hero"><div className="kpi-top">Rejadagi xaridlar</div><div className="kpi-value">{fmt(openTotal, cur)}</div><div className="kpi-foot">{open.length} ta reja</div></div>
        <div className="card glass kpi"><div className="kpi-top">Olishga tayyor</div><div className="kpi-value">{fmt(sum('ready'), cur)}</div><div className="kpi-foot">{plans.filter((p) => p.stage === 'ready').length} ta</div></div>
        <div className="card glass kpi"><div className="kpi-top">Bo'sh mablag'</div><div className={`kpi-value ${liquid >= sum('ready') ? 'pos' : 'neg'}`}>{fmt(liquid, cur)}</div><div className="kpi-foot">{liquid >= sum('ready') ? 'Tayyorlarini olishga yetadi' : 'Tayyorlariga hali yetmaydi'}</div></div>
        <div className="card glass kpi"><div className="kpi-top">Bajarildi</div><div className="kpi-value pos">{fmt(sum('bought'), cur)}</div><div className="kpi-foot">{plans.filter((p) => p.stage === 'bought').length} ta xarid</div></div>
      </div>

      <div className="card glass">
        <div className="card-head">
          <div><h3>Xaridlar rejasi</h3><div className="sub">Kartochkani sudrab keyingi bosqichga o'tkazing. Shoshilmasdan, o'ylab xarid qiling</div></div>
          <button className="btn primary" onClick={() => setEdit('new')}><Plus /> Reja</button>
        </div>
        <div className="stage-bar" style={{ marginBottom: 16 }}>
          {STAGES.map((s) => <i key={s.key} style={{ flexGrow: Math.max(sum(s.key), 1), background: s.color }} title={`${s.label}: ${fmt(sum(s.key), cur)}`} />)}
        </div>
        <div className="board">
          {STAGES.map((st, si) => {
            const items = plans.filter((p) => p.stage === st.key)
            return (
              <div key={st.key} className={`col glass ${over === st.key ? 'over' : ''}`} style={{ boxShadow: over === st.key ? undefined : 'none' }}
                onDragOver={(e) => { e.preventDefault(); setOver(st.key) }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(null)}
                onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); setOver(null); setDrag(null); move(id, st.key) }}>
                <div className="col-head">
                  <span className="pip" style={{ background: st.color, color: st.color }} />
                  <b>{st.label}</b>
                  <span className="chip accent">{items.length}</span>
                </div>
                <div className="faint small" style={{ padding: '0 6px 10px', marginTop: -6 }}>{fmt(sum(st.key), cur)} · {st.hint}</div>
                <div className="col-cards">
                  {items.map((p) => {
                    const c = data.categories.find((x) => x.id === p.categoryId)
                    return (
                      <div key={p.id} className={`deal ${drag === p.id ? 'dragging' : ''}`} draggable
                        onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; setDrag(p.id) }}
                        onDragEnd={() => { setDrag(null); setOver(null) }}
                        style={{ borderLeft: `3px solid ${st.color}` }}>
                        <div className="row" style={{ alignItems: 'flex-start' }}>
                          <div className="grow"><div className="deal-title">{p.title}</div><b className="mono" style={{ fontSize: 16 }}>{fmt(p.price, cur)}</b></div>
                          <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setEdit(p)} aria-label="Tahrirlash"><Pencil size={14} /></button>
                        </div>
                        {p.note && <div className="small faint" style={{ marginTop: 4 }}>{p.note}</div>}
                        <div className="deal-foot">
                          <span className={`chip ${PRIO[p.priority].cls}`}>{PRIO[p.priority].label}</span>
                          {c && <span className="small faint ellipsis">{c.name}</span>}
                          <div className="deal-move">
                            {si > 0 && <button className="icon-btn" onClick={() => move(p.id, STAGES[si - 1].key)} aria-label="Oldingi bosqich"><ChevronLeft /></button>}
                            {si < STAGES.length - 1 && <button className="icon-btn" onClick={() => move(p.id, STAGES[si + 1].key)} aria-label="Keyingi bosqich"><ChevronRight /></button>}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  {!items.length && <div className="faint small" style={{ textAlign: 'center', padding: '24px 8px', border: '1px dashed var(--border-strong)', borderRadius: 'var(--radius-sm)' }}>Bu yerga sudrab tashlang</div>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {edit && <PlanModal plan={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {bought && <BoughtModal plan={bought} onClose={() => setBought(null)} />}
    </div>
  )
}
