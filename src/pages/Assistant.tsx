import { Fragment, useEffect, useRef, useState } from 'react'
import { ArrowUp, Bot, Check, Sparkles, Trash2, X } from 'lucide-react'
import { useStore } from '../store'
import type { Page, Transaction } from '../types'
import { answer, SUGGESTIONS, type BotReply } from '../assistant'
import { currentMonth, fmt, monthTotals } from '../utils'
import { CatIcon } from '../components/ui'

interface Msg { id: string; role: 'user' | 'bot'; text: string; draft?: Transaction; draftState?: 'pending' | 'added' | 'cancelled'; links?: BotReply['links']; at: number }

const KEY = 'moliya-crm:chat'
const loadChat = (): Msg[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Msg[] } catch { return [] }
}

/** **qalin** va yangi qatorlarni ko'rsatadi (HTML ishlatmasdan) */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split(/(\*\*[^*]+\*\*)/).map((part, j) => (part.startsWith('**') ? <b key={j}>{part.slice(2, -2)}</b> : <Fragment key={j}>{part}</Fragment>))}
        </Fragment>
      ))}
    </>
  )
}

export function Assistant({ go }: { go: (p: Page) => void }) {
  const { data, update, toast } = useStore()
  const cur = data.settings.currency
  const [msgs, setMsgs] = useState<Msg[]>(loadChat)
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [stream, setStream] = useState<{ id: string; n: number } | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-60))) } catch { /* ignore */ }
  }, [msgs])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs.length, typing, stream?.n])

  // Javobni harf-baharf "yozib" chiqarish
  useEffect(() => {
    if (!stream) return
    const m = msgs.find((x) => x.id === stream.id)
    if (!m || stream.n >= m.text.length) { setStream(null); return }
    const id = window.setTimeout(() => setStream({ ...stream, n: stream.n + Math.max(2, Math.ceil(m.text.length / 60)) }), data.settings.motion ? 16 : 0)
    return () => clearTimeout(id)
  }, [stream, msgs, data.settings.motion])

  const send = (text: string) => {
    const q = text.trim()
    if (!q || typing) return
    const user: Msg = { id: crypto.randomUUID(), role: 'user', text: q, at: Date.now() }
    setMsgs((m) => [...m, user])
    setInput('')
    setTyping(true)
    window.setTimeout(() => {
      const r = answer(q, data)
      const bot: Msg = { id: crypto.randomUUID(), role: 'bot', text: r.text, draft: r.draft, draftState: r.draft ? 'pending' : undefined, links: r.links, at: Date.now() }
      setTyping(false)
      setMsgs((m) => [...m, bot])
      setStream({ id: bot.id, n: 0 })
    }, data.settings.motion ? 550 + Math.random() * 400 : 0)
  }

  const confirm = (m: Msg, ok: boolean) => {
    if (ok && m.draft) {
      const tx = m.draft
      update((d) => {
        d.transactions = [tx, ...d.transactions]
        d.transactions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      })
      toast(`${tx.kind === 'income' ? 'Daromad' : 'Xarajat'} qo'shildi: ${fmt(tx.amount, cur)}`)
    }
    setMsgs((all) => all.map((x) => (x.id === m.id ? { ...x, draftState: ok ? 'added' : 'cancelled' } : x)))
  }

  const now = monthTotals(data.transactions, currentMonth())
  const added = msgs.filter((m) => m.draftState === 'added').slice(-5).reverse()

  return (
    <div className="grid page assistant-grid">
      <div className="card glass chat">
        <div className="chat-head">
          <span className="bot-ava"><Bot size={20} /></span>
          <div className="grow"><b>Moliyaviy yordamchi</b><div className="small faint"><span className="live-dot" /> Ma'lumotlaringiz shu brauzerda tahlil qilinadi</div></div>
          {msgs.length > 0 && <button className="icon-btn" onClick={() => setMsgs([])} aria-label="Suhbatni tozalash" title="Suhbatni tozalash"><Trash2 /></button>}
        </div>
        <div className="chat-body">
          {msgs.length === 0 && (
            <div className="chat-empty">
              <span className="bot-ava big"><Sparkles size={28} /></span>
              <h3>Savol bering yoki xarajatni yozing</h3>
              <p className="muted">Masalan, <b>"korzinka 185 ming"</b> deb yozsangiz, men uni tranzaksiyaga aylantiraman. <b>"Bu oy qancha sarfladim?"</b> deb so'rasangiz, hisoblab beraman.</p>
            </div>
          )}
          {msgs.map((m) => {
            const shown = stream?.id === m.id ? m.text.slice(0, stream.n) : m.text
            const done = stream?.id !== m.id
            const cat = m.draft && data.categories.find((c) => c.id === m.draft!.categoryId)
            return (
              <div key={m.id} className={`bubble-row ${m.role}`}>
                {m.role === 'bot' && <span className="bot-ava sm"><Bot size={15} /></span>}
                <div className={`bubble ${m.role}`}>
                  <Rich text={shown} />
                  {done && m.draft && (
                    <div className={`draft ${m.draftState}`}>
                      <CatIcon icon={cat?.icon} color={cat?.color} size={34} />
                      <div className="grow">
                        <b>{m.draft.note || cat?.name}</b>
                        <div className="small faint">{cat?.name} · {data.accounts.find((a) => a.id === m.draft!.accountId)?.name}</div>
                      </div>
                      <b className={m.draft.kind === 'income' ? 'pos' : ''}>{fmt(m.draft.kind === 'income' ? m.draft.amount : -m.draft.amount, cur, { sign: true })}</b>
                      {m.draftState === 'pending' ? (
                        <div className="row" style={{ gap: 4 }}>
                          <button className="btn sm primary" onClick={() => confirm(m, true)}><Check size={14} /> Qo'shish</button>
                          <button className="icon-btn" onClick={() => confirm(m, false)} aria-label="Bekor qilish"><X /></button>
                        </div>
                      ) : <span className={`chip ${m.draftState === 'added' ? 'green' : 'red'}`}>{m.draftState === 'added' ? "Qo'shildi ✓" : 'Bekor qilindi'}</span>}
                    </div>
                  )}
                  {done && m.links && <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 10 }}>{m.links.map((l) => <button key={l.page} className="btn sm" onClick={() => go(l.page)}>{l.label} →</button>)}</div>}
                </div>
              </div>
            )
          })}
          {typing && <div className="bubble-row bot"><span className="bot-ava sm"><Bot size={15} /></span><div className="bubble bot typing"><i /><i /><i /></div></div>}
          <div ref={endRef} />
        </div>
        <div className="chips-row">
          {SUGGESTIONS.map((s) => <button key={s} className="chip-btn" onClick={() => send(s)}>{s}</button>)}
        </div>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input) }}>
          <textarea ref={inputRef} rows={1} className="input" placeholder='Yozing: "taksi 25000" yoki "bu hafta qancha sarfladim?"' value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) } }} aria-label="Xabar" />
          <button className="btn primary send" type="submit" disabled={!input.trim() || typing} aria-label="Yuborish"><ArrowUp /></button>
        </form>
      </div>

      <div className="stack">
        <div className="card glass">
          <div className="card-head"><h3>Bu oy</h3></div>
          <div className="stack" style={{ gap: 10 }}>
            <div className="row"><span className="grow muted">Daromad</span><b className="pos mono">{fmt(now.income, cur)}</b></div>
            <div className="row"><span className="grow muted">Xarajat</span><b className="mono">{fmt(now.expense, cur)}</b></div>
            <div className="row"><span className="grow muted">Qoldiq</span><b className={`mono ${now.net >= 0 ? 'pos' : 'neg'}`}>{fmt(now.net, cur, { sign: true })}</b></div>
          </div>
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Chat orqali qo'shilganlar</h3></div>
          {added.length ? added.map((m) => {
            const c = data.categories.find((x) => x.id === m.draft!.categoryId)
            return (
              <div key={m.id} className="row" style={{ padding: '6px 0' }}>
                <CatIcon icon={c?.icon} color={c?.color} size={30} />
                <span className="grow ellipsis">{m.draft!.note || c?.name}</span>
                <b className="mono small">{fmt(m.draft!.amount, cur, { compact: true })}</b>
              </div>
            )
          }) : <div className="faint small">Hali yo'q. Chatga "non 8000" deb yozib ko'ring.</div>}
        </div>
        <div className="card glass">
          <div className="card-head"><h3>Qanday yozish mumkin</h3></div>
          <div className="small muted" style={{ lineHeight: 1.8 }}>
            <div><b>korzinka 185 ming</b> → Oziq-ovqat</div>
            <div><b>taksi 32k naqd</b> → Transport, naqd pul</div>
            <div><b>kecha kafe 120000 humo</b> → kechagi sana</div>
            <div><b>maosh 9,5 mln</b> → Daromad</div>
          </div>
        </div>
      </div>
    </div>
  )
}
