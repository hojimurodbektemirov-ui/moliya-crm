import { useState } from 'react'
import { Flag, Minus, Pencil, Plus } from 'lucide-react'
import { useStore } from '../store'
import type { Goal } from '../types'
import { fmt, pct, today, uid } from '../utils'
import { ColorPicker, EMOJIS, Empty, Modal, MoneyInput } from '../components/ui'

function Ring({ value, color, size = 120 }: { value: number; color: string; size?: number }) {
  const r = 50
  const C = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--input)" strokeWidth="10" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
        strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, value / 100))}
        style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(.22,1,.36,1)', filter: `drop-shadow(0 0 6px ${color})`, animation: 'fadeIn .6s' }} />
    </svg>
  )
}

function GoalModal({ g, onClose }: { g?: Goal; onClose: () => void }) {
  const { update, toast } = useStore()
  const [f, setF] = useState<Goal>(g ?? { id: uid(), name: '', target: 10_000_000, saved: 0, color: '#7c6dff', emoji: '🎯' })
  const save = () => {
    if (!f.name.trim() || f.target <= 0) return
    update((d) => void (d.goals = g ? d.goals.map((x) => (x.id === g.id ? f : x)) : [...d.goals, f]))
    toast('Maqsad saqlandi'); onClose()
  }
  const remove = () => { update((d) => void (d.goals = d.goals.filter((x) => x.id !== g!.id))); toast("Maqsad o'chirildi"); onClose() }
  return (
    <Modal title={g ? 'Maqsadni tahrirlash' : 'Yangi maqsad'} onClose={onClose} footer={<>
      {g && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="form-grid">
        <label className="field full"><span>Nomi</span><input className="input" autoFocus placeholder="Masalan: Yangi telefon" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="field"><span>Maqsad summasi</span><MoneyInput value={f.target} onChange={(n) => setF({ ...f, target: n })} /></label>
        <label className="field"><span>Hozir yig'ilgan</span><MoneyInput value={f.saved} onChange={(n) => setF({ ...f, saved: n })} /></label>
        <label className="field full"><span>Muddat (ixtiyoriy)</span><input type="date" className="input" value={f.deadline ?? ''} onChange={(e) => setF({ ...f, deadline: e.target.value || undefined })} /></label>
        <div className="field full"><span>Belgi</span>
          <div className="row" style={{ flexWrap: 'wrap' }}>{EMOJIS.map((e) => (
            <button key={e} type="button" onClick={() => setF({ ...f, emoji: e })} className="icon-btn" style={{ fontSize: 20, background: f.emoji === e ? 'var(--accent-soft)' : undefined, borderColor: f.emoji === e ? 'var(--accent)' : undefined }}>{e}</button>
          ))}</div>
        </div>
        <div className="field full"><span>Rang</span><ColorPicker value={f.color} onChange={(c) => setF({ ...f, color: c })} /></div>
      </div>
    </Modal>
  )
}

function Contribute({ g, onClose }: { g: Goal; onClose: () => void }) {
  const { update, toast, data } = useStore()
  const [amt, setAmt] = useState(500_000)
  const [mode, setMode] = useState<1 | -1>(1)
  const apply = () => {
    update((d) => void (d.goals = d.goals.map((x) => (x.id === g.id ? { ...x, saved: Math.max(0, x.saved + mode * amt) } : x))))
    toast(mode > 0 ? `${g.emoji} ${fmt(amt, data.settings.currency)} qo'shildi` : 'Summa olindi')
    onClose()
  }
  return (
    <Modal title={`${g.emoji} ${g.name}`} onClose={onClose} footer={<><button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={apply}>{mode > 0 ? "Qo'shish" : 'Olish'}</button></>}>
      <div className="stack">
        <div className="row">
          <button className={`btn ${mode > 0 ? 'primary' : ''}`} onClick={() => setMode(1)}><Plus /> Qo'shish</button>
          <button className={`btn ${mode < 0 ? 'primary' : ''}`} onClick={() => setMode(-1)}><Minus /> Olish</button>
        </div>
        <MoneyInput className="input amount-input" value={amt} onChange={setAmt} autoFocus />
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {[100_000, 500_000, 1_000_000, 5_000_000].map((v) => <button key={v} className="btn sm" onClick={() => setAmt(v)}>{fmt(v, data.settings.currency, { compact: true })}</button>)}
        </div>
      </div>
    </Modal>
  )
}

export function Goals() {
  const { data } = useStore()
  const cur = data.settings.currency
  const [edit, setEdit] = useState<Goal | 'new' | null>(null)
  const [contrib, setContrib] = useState<Goal | null>(null)
  const total = data.goals.reduce((s, g) => s + g.target, 0)
  const saved = data.goals.reduce((s, g) => s + g.saved, 0)

  const monthsLeft = (deadline?: string) => {
    if (!deadline) return null
    const d = new Date(deadline)
    const n = new Date()
    return Math.max(0, (d.getFullYear() - n.getFullYear()) * 12 + d.getMonth() - n.getMonth())
  }

  return (
    <div className="stack page">
      <div className="card glass row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div className="muted">Jami yig'ilgan</div>
          <div className="kpi-value" style={{ fontSize: 30 }}>{fmt(saved, cur)} <span className="faint" style={{ fontSize: 16 }}>/ {fmt(total, cur)}</span></div>
        </div>
        <button className="btn primary" onClick={() => setEdit('new')}><Plus /> Maqsad qo'shish</button>
      </div>
      {data.goals.length ? (
        <div className="grid stagger" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))' }}>
          {data.goals.map((g) => {
            const p = pct(g.saved, g.target)
            const ml = monthsLeft(g.deadline)
            const need = ml ? Math.max(0, (g.target - g.saved) / ml) : 0
            return (
              <div key={g.id} className="card glass" style={{ textAlign: 'center' }}>
                <button className="icon-btn" style={{ position: 'absolute', top: 12, right: 12 }} onClick={() => setEdit(g)} aria-label="Tahrirlash"><Pencil /></button>
                <div style={{ position: 'relative', width: 120, height: 120, margin: '6px auto 12px' }}>
                  <Ring value={p} color={g.color} />
                  <div className="ring-center"><div><div style={{ fontSize: 28 }}>{g.emoji}</div><b>{p}%</b></div></div>
                </div>
                <h3 style={{ margin: '0 0 4px' }}>{g.name}</h3>
                <div className="muted mono">{fmt(g.saved, cur)} / {fmt(g.target, cur)}</div>
                <div className="small faint" style={{ margin: '8px 0 14px', minHeight: 18 }}>
                  {p >= 100 ? '🎉 Maqsadga erishildi!' : ml !== null ? (ml > 0 ? `Oyiga ${fmt(need, cur, { compact: true })} · ${ml} oy qoldi` : `Muddat: ${g.deadline! <= today() ? 'o\'tgan' : 'bu oy'}`) : 'Muddatsiz'}
                </div>
                <button className="btn" style={{ width: '100%' }} onClick={() => setContrib(g)}><Plus /> Pul qo'shish</button>
              </div>
            )
          })}
        </div>
      ) : <div className="card glass"><Empty icon={Flag} title="Maqsad yo'q" text="Orzuingizni maqsadga aylantiring va unga qadamma-qadam pul yig'ing" action={<button className="btn primary" onClick={() => setEdit('new')}><Plus /> Maqsad yaratish</button>} /></div>}
      {edit && <GoalModal g={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {contrib && <Contribute g={contrib} onClose={() => setContrib(null)} />}
    </div>
  )
}
