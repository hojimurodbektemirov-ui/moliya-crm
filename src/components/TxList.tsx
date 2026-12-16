import { ArrowLeftRight, Pencil } from 'lucide-react'
import { useStore } from '../store'
import type { Transaction } from '../types'
import { dateLabel, fmt } from '../utils'
import { CatIcon } from './ui'

export function TxRow({ t, onEdit }: { t: Transaction; onEdit?: (t: Transaction) => void }) {
  const { data } = useStore()
  const cur = data.settings.currency
  const cat = data.categories.find((c) => c.id === t.categoryId)
  const acc = data.accounts.find((a) => a.id === t.accountId)
  const to = data.accounts.find((a) => a.id === t.toAccountId)
  const sign = t.kind === 'income' ? 1 : t.kind === 'expense' ? -1 : 0
  return (
    <div className="list-item" role={onEdit ? 'button' : undefined} tabIndex={onEdit ? 0 : undefined}
      onClick={() => onEdit?.(t)} onKeyDown={(e) => e.key === 'Enter' && onEdit?.(t)} style={{ cursor: onEdit ? 'pointer' : undefined }}>
      {t.kind === 'transfer' ? (
        <span className="cat-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-2)' }}><ArrowLeftRight /></span>
      ) : (
        <CatIcon icon={cat?.icon} color={cat?.color} />
      )}
      <div className="grow">
        <div className="ellipsis" style={{ fontWeight: 600 }}>{t.note || (t.kind === 'transfer' ? "O'tkazma" : cat?.name ?? '—')}</div>
        <div className="faint small ellipsis">
          {t.kind === 'transfer' ? `${acc?.name ?? '?'} → ${to?.name ?? '?'}` : `${cat?.name ?? '—'} · ${acc?.name ?? '?'}`}
        </div>
      </div>
      <div className={`amount ${sign > 0 ? 'pos' : ''}`}>{sign ? fmt(sign * t.amount, cur, { sign: true }) : fmt(t.amount, cur)}</div>
      {onEdit && <div className="actions"><span className="icon-btn" aria-hidden><Pencil /></span></div>}
    </div>
  )
}

export function TxGrouped({ txs, onEdit }: { txs: Transaction[]; onEdit?: (t: Transaction) => void }) {
  const { data } = useStore()
  const cur = data.settings.currency
  const groups = new Map<string, Transaction[]>()
  for (const t of txs) groups.set(t.date, [...(groups.get(t.date) ?? []), t])
  return (
    <div className="list">
      {[...groups.entries()].map(([date, items]) => {
        const net = items.reduce((s, t) => s + (t.kind === 'income' ? t.amount : t.kind === 'expense' ? -t.amount : 0), 0)
        return (
          <div key={date}>
            <div className="day-head"><span>{dateLabel(date)}</span><span className={net > 0 ? 'pos' : ''}>{fmt(net, cur, { sign: true })}</span></div>
            {items.map((t) => <TxRow key={t.id} t={t} onEdit={onEdit} />)}
          </div>
        )
      })}
    </div>
  )
}
