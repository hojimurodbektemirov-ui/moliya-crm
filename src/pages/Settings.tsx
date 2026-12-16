import { useRef, useState } from 'react'
import { Download, Moon, Plus, RotateCcw, Trash2, Upload } from 'lucide-react'
import { flushSync } from 'react-dom'
import { applyAppearance, LOOKS, PALETTES, PRESETS, themeWipe } from '../appearance'
import type { GlassLook } from '../types'
import { useStore } from '../store'
import type { AppData, Category } from '../types'
import { CURRENCIES, download, uid } from '../utils'
import { demoData, emptyData } from '../seed'
import { CatIcon, ColorPicker, ICONS, Modal, Tabs, Toggle } from '../components/ui'

function CategoryModal({ c, onClose }: { c?: Category; onClose: () => void }) {
  const { data, update, toast } = useStore()
  const [f, setF] = useState<Category>(c ?? { id: uid(), name: '', kind: 'expense', color: '#7c6dff', icon: 'more' })
  const used = c && data.transactions.some((t) => t.categoryId === c.id)
  const save = () => {
    if (!f.name.trim()) return
    update((d) => void (d.categories = c ? d.categories.map((x) => (x.id === c.id ? f : x)) : [...d.categories, f]))
    toast('Kategoriya saqlandi'); onClose()
  }
  const remove = () => {
    update((d) => { d.categories = d.categories.filter((x) => x.id !== c!.id); d.budgets = d.budgets.filter((b) => b.categoryId !== c!.id) })
    toast("Kategoriya o'chirildi"); onClose()
  }
  return (
    <Modal title={c ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'} onClose={onClose} footer={<>
      {c && !used && <button className="btn danger" style={{ marginRight: 'auto' }} onClick={remove}>O'chirish</button>}
      <button className="btn" onClick={onClose}>Bekor qilish</button><button className="btn primary" onClick={save}>Saqlash</button></>}>
      <div className="stack">
        <Tabs value={f.kind} onChange={(k) => setF({ ...f, kind: k })} options={[{ value: 'expense', label: 'Xarajat' }, { value: 'income', label: 'Daromad' }]} />
        <label className="field"><span>Nomi</span><input className="input" autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <div className="field"><span>Belgi</span>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            {Object.keys(ICONS).map((k) => (
              <button key={k} type="button" onClick={() => setF({ ...f, icon: k })} style={{ border: 0, background: 'none', padding: 0, borderRadius: 14, outline: f.icon === k ? `2px solid ${f.color}` : 'none' }} aria-label={k}>
                <CatIcon icon={k} color={f.color} size={36} />
              </button>
            ))}
          </div>
        </div>
        <div className="field"><span>Rang</span><ColorPicker value={f.color} onChange={(col) => setF({ ...f, color: col })} /></div>
        {used && <div className="small faint">Bu kategoriyada tranzaksiyalar bor, shuning uchun uni o'chirib bo'lmaydi.</div>}
      </div>
    </Modal>
  )
}

export function Settings() {
  const { data, setSettings, replace, toast } = useStore()
  const s = data.settings
  const file = useRef<HTMLInputElement>(null)
  const [cat, setCat] = useState<Category | 'new' | null>(null)
  const [confirm, setConfirm] = useState<'clear' | 'demo' | null>(null)

  const exportJson = () => { download(`moliya-crm-zaxira-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2)); toast('Zaxira nusxa yuklab olindi') }
  const importJson = (f: File) => {
    f.text().then((txt) => {
      try {
        const d = JSON.parse(txt) as AppData
        if (!Array.isArray(d.transactions) || !Array.isArray(d.accounts)) throw new Error()
        const base = emptyData()
        replace({ ...base, ...d, plans: d.plans ?? [], settings: { ...base.settings, ...d.settings } })
        toast('Ma\'lumotlar tiklandi')
      } catch { toast('Fayl noto\'g\'ri formatda') }
    })
  }

  return (
    <div className="stack page" style={{ maxWidth: 900 }}>
      <div className="card glass">
        <div className="card-head"><div><h3>Ko'rinish</h3><div className="sub">Har bir o'zgarish butun ilovaga darhol qo'llanadi</div></div>
          <button className="btn sm" onClick={() => setSettings({ look: 'aurora', accent: '#7c6dff', blur: 28, radius: 20, density: 'comfortable', motion: true, fontScale: 1 })}><RotateCcw /> Asl holiga</button>
        </div>
        <div className="stack">
          <div>
            <div className="field" style={{ marginBottom: 8 }}><span>Tayyor mavzular — bir bosishda</span></div>
            <div className="preset-grid">
              {PRESETS.map((p) => {
                const on = s.theme === p.theme && s.look === p.look && s.accent === p.accent
                return (
                  <button key={p.name} className={`preset ${on ? 'on' : ''}`} onClick={(e) => {
                    const next = { ...s, theme: p.theme, look: p.look, accent: p.accent, blur: p.blur, radius: p.radius }
                    const apply = () => { applyAppearance(next); flushSync(() => setSettings({ theme: p.theme, look: p.look, accent: p.accent, blur: p.blur, radius: p.radius })) }
                    if (p.theme !== s.theme) themeWipe(e, apply, s.motion); else apply()
                  }}>
                    <div className="preset-sw" style={{ background: p.theme === 'dark' ? `radial-gradient(circle at 20% 20%, ${p.accent}88, transparent 60%), #0d0f1c` : `radial-gradient(circle at 20% 20%, ${p.accent}66, transparent 60%), #eef0f8` }}>
                      <i style={{ background: p.look === 'sutli' ? (p.theme === 'dark' ? '#2a2930' : '#fff') : 'rgba(255,255,255,.22)', border: '1px solid rgba(255,255,255,.35)' }} />
                    </div>
                    <b>{p.name}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <div className="field" style={{ marginBottom: 8 }}><span>Shisha uslubi</span></div>
            <div className="look-grid">
              {(Object.keys(LOOKS) as GlassLook[]).map((k) => (
                <button key={k} className={`look-card ${s.look === k ? 'on' : ''}`} onClick={() => setSettings({ look: k })}>
                  <div className="look-prev" style={{ background: LOOKS[k].preview }}><span style={{ background: k === 'sutli' ? 'rgba(255,255,255,.85)' : k === 'billur' ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.3)', backdropFilter: 'blur(6px)' }} /></div>
                  <b>{LOOKS[k].name}</b>
                  <div className="small faint">{LOOKS[k].desc}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <b>Asosiy rang</b>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {PALETTES.map((p) => (
                <button key={p.color} className="btn sm" onClick={() => setSettings({ accent: p.color })} style={{ boxShadow: s.accent === p.color ? `0 0 0 2px ${p.color}` : 'none' }}>
                  <i style={{ width: 14, height: 14, borderRadius: 5, background: p.color }} /> {p.name}
                </button>
              ))}
              <label className="btn sm" style={{ position: 'relative' }} title="O'z rangingiz">
                <i style={{ width: 14, height: 14, borderRadius: 5, background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} /> O'zim tanlayman
                <input type="color" value={s.accent} onChange={(e) => setSettings({ accent: e.target.value })} style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
              </label>
            </div>
            <span />
          </div>
          {([
            ['Shisha xiraligi', 'blur', 0, 48, 1, 'px'],
            ['Burchaklar yumaloqligi', 'radius', 6, 32, 1, 'px'],
            ['Matn o\'lchami', 'fontScale', 0.9, 1.15, 0.05, '×'],
          ] as const).map(([label, key, min, max, step, unit]) => {
            const v = s[key] as number
            return (
              <div key={key} className="setting-row">
                <b>{label}</b>
                <input type="range" className="slider" min={min} max={max} step={step} value={v} aria-label={label}
                  style={{ ['--p' as string]: `${((v - min) / (max - min)) * 100}%` }}
                  onChange={(e) => setSettings({ [key]: Number(e.target.value) })} />
                <span className="mono faint" style={{ width: 48, textAlign: 'right' }}>{key === 'fontScale' ? `${Math.round(v * 100)}%` : `${v}${unit}`}</span>
              </div>
            )
          })}
          <div className="setting-row">
            <b>Zichlik</b>
            <Tabs value={s.density} onChange={(v) => setSettings({ density: v })} options={[{ value: 'comfortable', label: 'Keng' }, { value: 'compact', label: 'Ixcham' }]} />
            <span />
          </div>
          <div className="setting-row">
            <b>Menyu joylashuvi</b>
            <Tabs value={s.navMode === 'sidebar' ? (s.sidebarCollapsed ? 'collapsed' : 'sidebar') : s.navMode}
              onChange={(v) => setSettings(v === 'collapsed' ? { navMode: 'sidebar', sidebarCollapsed: true } : v === 'sidebar' ? { navMode: 'sidebar', sidebarCollapsed: false } : { navMode: v })}
              options={[{ value: 'sidebar', label: 'Ochiq panel' }, { value: 'collapsed', label: "Yig'ilgan" }, { value: 'dock', label: 'Suzuvchi dock' }, { value: 'top', label: 'Yuqori tablar' }]} />
            <span />
          </div>
          <div className="row"><Moon size={18} className="faint" /><div className="grow"><b>Tungi rejim</b><div className="small faint">Bosgan joyingizdan doira bo'lib ochiladi</div></div>
            <Toggle on={s.theme === 'dark'} label="Tungi rejim" onChange={(v) => {
              const next = { ...s, theme: v ? 'dark' as const : 'light' as const }
              themeWipe(null, () => { applyAppearance(next); flushSync(() => setSettings({ theme: next.theme })) }, s.motion)
            }} />
          </div>
          <div className="row"><span style={{ width: 18 }} /><div className="grow"><b>Animatsiyalar</b><div className="small faint">O'chirilsa, interfeys darhol almashadi</div></div><Toggle on={s.motion} label="Animatsiyalar" onChange={(v) => setSettings({ motion: v })} /></div>
        </div>
      </div>

      <div className="card glass">
        <div className="card-head"><h3>Profil</h3></div>
        <div className="stack">
          <div className="form-grid">
            <label className="field"><span>Ismingiz</span><input className="input" value={s.userName} onChange={(e) => setSettings({ userName: e.target.value })} /></label>
            <label className="field"><span>Valyuta</span>
              <select className="select input" value={s.currency} onChange={(e) => setSettings({ currency: e.target.value })}>
                {Object.entries(CURRENCIES).map(([k, v]) => <option key={k} value={k}>{k} — {v.label}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="card glass">
        <div className="card-head"><h3>Kategoriyalar</h3><button className="btn sm" onClick={() => setCat('new')}><Plus /> Qo'shish</button></div>
        {(['expense', 'income'] as const).map((k) => (
          <div key={k} style={{ marginBottom: 12 }}>
            <div className="faint small" style={{ margin: '4px 0 8px', fontWeight: 600 }}>{k === 'expense' ? 'XARAJAT' : 'DAROMAD'}</div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
              {data.categories.filter((c) => c.kind === k).map((c) => (
                <button key={c.id} className="btn sm" onClick={() => setCat(c)} style={{ paddingLeft: 4 }}>
                  <CatIcon icon={c.icon} color={c.color} size={24} /> {c.name}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card glass">
        <div className="card-head"><div><h3>Ma'lumotlar</h3><div className="sub">Barcha ma'lumotlar faqat shu brauzerda saqlanadi — hech qayerga yuborilmaydi</div></div></div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn" onClick={exportJson}><Download /> Zaxira nusxa (JSON)</button>
          <button className="btn" onClick={() => file.current?.click()}><Upload /> Zaxiradan tiklash</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          <button className="btn" onClick={() => setConfirm('demo')}><RotateCcw /> Namunaviy ma'lumotlar</button>
          <button className="btn danger" onClick={() => setConfirm('clear')}><Trash2 /> Hammasini tozalash</button>
        </div>
      </div>

      {cat && <CategoryModal c={cat === 'new' ? undefined : cat} onClose={() => setCat(null)} />}
      {confirm && (
        <Modal title={confirm === 'clear' ? "Hammasini o'chirish" : "Namunaviy ma'lumotlarni yuklash"} onClose={() => setConfirm(null)} footer={<>
          <button className="btn" onClick={() => setConfirm(null)}>Bekor qilish</button>
          <button className="btn primary" style={confirm === 'clear' ? { background: 'var(--red)', boxShadow: 'none' } : undefined} onClick={() => {
            const next = confirm === 'clear' ? emptyData() : demoData()
            replace({ ...next, settings: { ...s } })
            toast(confirm === 'clear' ? "Barcha ma'lumotlar o'chirildi" : "Namunaviy ma'lumotlar yuklandi")
            setConfirm(null)
          }}>{confirm === 'clear' ? "Ha, o'chirish" : 'Yuklash'}</button>
        </>}>
          <p className="muted" style={{ margin: 0 }}>
            {confirm === 'clear'
              ? `${data.transactions.length} ta tranzaksiya, ${data.accounts.length} ta hisob, maqsadlar va qarzlar butunlay o'chiriladi. Bu amalni ortga qaytarib bo'lmaydi — avval zaxira nusxa olishni tavsiya qilamiz.`
              : "Joriy ma'lumotlaringiz namunaviy ma'lumotlar bilan almashtiriladi. Avval zaxira nusxa oling."}
          </p>
        </Modal>
      )}
    </div>
  )
}
