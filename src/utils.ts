import type { Account, AppData, Transaction } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const pad = (n: number) => String(n).padStart(2, '0')
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => toISO(new Date())
export const monthKey = (date: string) => date.slice(0, 7)
export const currentMonth = () => today().slice(0, 7)

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr']
export const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek']

export const monthLabel = (key: string, short = false) => {
  const [y, m] = key.split('-').map(Number)
  return short ? MONTHS_SHORT[m - 1] : `${MONTHS[m - 1]} ${y}`
}

export const dateLabel = (iso: string) => {
  const t = today()
  const y = new Date()
  y.setDate(y.getDate() - 1)
  if (iso === t) return 'Bugun'
  if (iso === toISO(y)) return 'Kecha'
  const [yy, mm, dd] = iso.split('-').map(Number)
  return `${dd}-${MONTHS[mm - 1].toLowerCase()}${yy !== new Date().getFullYear() ? ` ${yy}` : ''}`
}

/** Oxirgi n oy kalitlari, eskidan yangiga */
export const lastMonths = (n: number) => {
  const out: string[] = []
  const d = new Date()
  d.setDate(1)
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1)
    out.push(`${x.getFullYear()}-${pad(x.getMonth() + 1)}`)
  }
  return out
}

export const CURRENCIES: Record<string, { label: string; suffix?: string; prefix?: string; decimals: number }> = {
  UZS: { label: "O'zbek so'mi", suffix: " so'm", decimals: 0 },
  USD: { label: 'AQSh dollari', prefix: '$', decimals: 2 },
  EUR: { label: 'Yevro', prefix: '€', decimals: 2 },
  RUB: { label: 'Rossiya rubli', suffix: ' ₽', decimals: 0 },
}

export function fmt(n: number, currency = 'UZS', opts: { compact?: boolean; sign?: boolean } = {}) {
  const c = CURRENCIES[currency] ?? CURRENCIES.UZS
  const abs = Math.abs(n)
  let body: string
  if (opts.compact && abs >= 1_000_000) {
    const units: [number, string][] = [[1e12, ' trln'], [1e9, ' mlrd'], [1e6, ' mln']]
    const [v, s] = units.find(([v]) => abs >= v)!
    body = (abs / v).toFixed(abs / v >= 100 ? 0 : 1).replace('.', ',').replace(',0', '') + s
  } else if (opts.compact && abs >= 10_000) {
    body = Math.round(abs / 1000) + ' ming'
  } else {
    body = abs
      .toFixed(c.decimals)
      .replace('.', ',')
      .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  }
  const sign = n < 0 ? '−' : opts.sign && n > 0 ? '+' : ''
  return `${sign}${c.prefix ?? ''}${body}${c.suffix ?? ''}`
}

export function accountBalance(acc: Account, txs: Transaction[]) {
  let b = acc.initialBalance
  for (const t of txs) {
    if (t.kind === 'income' && t.accountId === acc.id) b += t.amount
    else if (t.kind === 'expense' && t.accountId === acc.id) b -= t.amount
    else if (t.kind === 'transfer') {
      if (t.accountId === acc.id) b -= t.amount
      if (t.toAccountId === acc.id) b += t.amount
    }
  }
  return b
}

export function netWorth(data: AppData) {
  const accs = data.accounts.reduce((s, a) => s + accountBalance(a, data.transactions), 0)
  const debts = data.debts.reduce((s, d) => s + (d.direction === 'lent' ? 1 : -1) * (d.amount - d.paid), 0)
  return accs + debts
}

export function monthTotals(txs: Transaction[], key: string) {
  let income = 0
  let expense = 0
  for (const t of txs) {
    if (monthKey(t.date) !== key) continue
    if (t.kind === 'income') income += t.amount
    else if (t.kind === 'expense') expense += t.amount
  }
  return { income, expense, net: income - expense }
}

export const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100))

export const daysLeftInMonth = () => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate() + 1
}

export function download(filename: string, content: string, type = 'application/json') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
