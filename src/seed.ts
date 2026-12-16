import type { AppData, Category, Transaction } from './types'
import { toISO, uid } from './utils'

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'c-salary', name: 'Maosh', kind: 'income', color: '#22c55e', icon: 'briefcase' },
  { id: 'c-freelance', name: 'Frilans', kind: 'income', color: '#14b8a6', icon: 'laptop' },
  { id: 'c-business', name: 'Biznes', kind: 'income', color: '#0ea5e9', icon: 'store' },
  { id: 'c-gift-in', name: "Sovg'a / bonus", kind: 'income', color: '#a3e635', icon: 'gift' },
  { id: 'c-other-in', name: 'Boshqa daromad', kind: 'income', color: '#84cc16', icon: 'plus' },
  { id: 'c-food', name: 'Oziq-ovqat', kind: 'expense', color: '#f97316', icon: 'shopping-cart' },
  { id: 'c-cafe', name: 'Kafe va restoran', kind: 'expense', color: '#fb7185', icon: 'coffee' },
  { id: 'c-transport', name: 'Transport', kind: 'expense', color: '#3b82f6', icon: 'car' },
  { id: 'c-home', name: 'Uy va kommunal', kind: 'expense', color: '#8b5cf6', icon: 'home' },
  { id: 'c-phone', name: 'Aloqa va internet', kind: 'expense', color: '#06b6d4', icon: 'wifi' },
  { id: 'c-health', name: "Sog'liq", kind: 'expense', color: '#ef4444', icon: 'heart' },
  { id: 'c-edu', name: "Ta'lim", kind: 'expense', color: '#eab308', icon: 'book' },
  { id: 'c-clothes', name: 'Kiyim', kind: 'expense', color: '#ec4899', icon: 'shirt' },
  { id: 'c-fun', name: "Ko'ngilochar", kind: 'expense', color: '#d946ef', icon: 'gamepad' },
  { id: 'c-subs', name: 'Obunalar', kind: 'expense', color: '#6366f1', icon: 'repeat' },
  { id: 'c-gifts', name: "Sovg'alar", kind: 'expense', color: '#f43f5e', icon: 'gift' },
  { id: 'c-other', name: 'Boshqa xarajat', kind: 'expense', color: '#94a3b8', icon: 'more' },
]

export function emptyData(): AppData {
  return {
    version: 1,
    accounts: [
      { id: 'a-cash', name: 'Naqd pul', type: 'naqd', initialBalance: 0, color: '#22c55e' },
      { id: 'a-card', name: 'Uzcard', type: 'karta', initialBalance: 0, color: '#6d5efc' },
    ],
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    budgets: [],
    goals: [],
    debts: [],
    recurring: [],
    plans: [],
    settings: {
      currency: 'UZS', theme: 'dark', userName: 'Xojimurod', sidebarCollapsed: false,
      look: 'aurora', accent: '#7c6dff', blur: 28, radius: 20, density: 'comfortable', motion: true, fontScale: 1, navMode: 'sidebar',
    },
  }
}

/** Ilovani birinchi ochganda ko'rinadigan namunaviy ma'lumotlar (Sozlamalardan tozalash mumkin) */
export function demoData(): AppData {
  const d = emptyData()
  d.accounts = [
    { id: 'a-cash', name: 'Naqd pul', type: 'naqd', initialBalance: 1_800_000, color: '#22c55e' },
    { id: 'a-card', name: 'Uzcard', type: 'karta', initialBalance: 3_500_000, color: '#6d5efc' },
    { id: 'a-humo', name: 'Humo', type: 'karta', initialBalance: 1_200_000, color: '#0ea5e9' },
    { id: 'a-save', name: "Jamg'arma (omonat)", type: 'jamgarma', initialBalance: 12_000_000, color: '#f59e0b' },
  ]

  let seed = 42
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const round = (n: number) => Math.round(n / 1000) * 1000

  const txs: Transaction[] = []
  const now = new Date()
  const add = (date: Date, kind: Transaction['kind'], amount: number, accountId: string, categoryId?: string, note?: string, toAccountId?: string) => {
    if (date > now) return
    txs.push({ id: uid(), date: toISO(date), kind, amount: round(amount), accountId, categoryId, note, toAccountId, createdAt: date.getTime() })
  }

  const expenseRules: [string, number, number, number, string[]][] = [
    // category, times per month, min, max, notes
    ['c-food', 9, 60_000, 380_000, ['Korzinka', 'Makro', 'Bozor', 'Havas']],
    ['c-cafe', 5, 45_000, 220_000, ['Evos', 'Kafe', 'Choyxona', 'Bon!']],
    ['c-transport', 8, 12_000, 70_000, ['Yandex Go', 'Metro', 'Benzin']],
    ['c-clothes', 1, 150_000, 700_000, ['Kiyim-kechak']],
    ['c-fun', 2, 60_000, 250_000, ['Kino', 'Bouling', "Do'stlar bilan"]],
    ['c-health', 1, 40_000, 300_000, ['Dorixona', 'Klinika']],
    ['c-gifts', 1, 100_000, 400_000, ["Tug'ilgan kun sovg'asi"]],
    ['c-other', 1, 20_000, 150_000, ['Mayda xarajatlar']],
  ]

  for (let m = 5; m >= 0; m--) {
    const y = now.getFullYear()
    const mo = now.getMonth() - m
    add(new Date(y, mo, 5), 'income', 9_500_000, 'a-card', 'c-salary', 'Oylik maosh')
    if (rnd() > 0.35) add(new Date(y, mo, 12 + Math.floor(rnd() * 10)), 'income', 1_500_000 + rnd() * 2_500_000, 'a-humo', 'c-freelance', pick(['Veb-sayt loyihasi', 'Dizayn buyurtma', 'Konsultatsiya']))
    if (rnd() > 0.7) add(new Date(y, mo, 20), 'income', 300_000 + rnd() * 700_000, 'a-cash', 'c-gift-in', 'Bonus')
    add(new Date(y, mo, 3), 'expense', 2_800_000, 'a-card', 'c-home', 'Ijara')
    add(new Date(y, mo, 10), 'expense', 350_000 + rnd() * 150_000, 'a-card', 'c-home', 'Kommunal (gaz, svet, suv)')
    add(new Date(y, mo, 1), 'expense', 120_000, 'a-card', 'c-phone', 'Internet')
    add(new Date(y, mo, 2), 'expense', 59_000, 'a-humo', 'c-phone', 'Mobil aloqa')
    add(new Date(y, mo, 8), 'expense', 115_000, 'a-card', 'c-subs', 'Spotify + YouTube Premium')
    add(new Date(y, mo, 15), 'expense', 600_000, 'a-card', 'c-edu', 'Ingliz tili kursi')
    add(new Date(y, mo, 6), 'transfer', 1_000_000, 'a-card', undefined, "Jamg'armaga", 'a-save')
    add(new Date(y, mo, 5), 'transfer', 1_500_000, 'a-card', undefined, 'Bankomatdan naqd yechish', 'a-cash')
    for (const [cat, times, min, max, notes] of expenseRules) {
      const n = Math.max(0, Math.round(times * (0.7 + rnd() * 0.6)))
      for (let i = 0; i < n; i++) {
        const day = 1 + Math.floor(rnd() * 28)
        add(new Date(y, mo, day), 'expense', min + rnd() * (max - min), pick(['a-cash', 'a-card', 'a-humo']), cat, pick(notes))
      }
    }
  }
  d.transactions = txs.sort((a, b) => b.date.localeCompare(a.date))

  d.budgets = [
    { id: uid(), categoryId: 'c-food', limit: 2_200_000 },
    { id: uid(), categoryId: 'c-cafe', limit: 700_000 },
    { id: uid(), categoryId: 'c-transport', limit: 450_000 },
    { id: uid(), categoryId: 'c-fun', limit: 400_000 },
    { id: uid(), categoryId: 'c-clothes', limit: 500_000 },
  ]

  const plusMonths = (n: number) => toISO(new Date(now.getFullYear(), now.getMonth() + n, 1))
  d.goals = [
    { id: uid(), name: 'Zaxira jamg\'arma (6 oy)', target: 30_000_000, saved: 14_500_000, deadline: plusMonths(10), color: '#22c55e', emoji: '🛡️' },
    { id: uid(), name: 'Yangi noutbuk', target: 15_000_000, saved: 9_200_000, deadline: plusMonths(3), color: '#6d5efc', emoji: '💻' },
    { id: uid(), name: 'Sayohat — Istanbul', target: 12_000_000, saved: 2_600_000, deadline: plusMonths(7), color: '#f59e0b', emoji: '✈️' },
  ]

  const ago = (days: number) => toISO(new Date(now.getTime() - days * 864e5))
  const inDays = (days: number) => toISO(new Date(now.getTime() + days * 864e5))
  d.debts = [
    { id: uid(), person: 'Aziz', phone: '+998 90 123 45 67', direction: 'lent', amount: 2_000_000, paid: 500_000, date: ago(40), dueDate: inDays(12), note: 'Mashina ta\'miri uchun' },
    { id: uid(), person: 'Dilshod aka', direction: 'borrowed', amount: 3_000_000, paid: 1_000_000, date: ago(70), dueDate: inDays(25), note: 'Noutbuk uchun' },
    { id: uid(), person: 'Sardor', direction: 'lent', amount: 400_000, paid: 400_000, date: ago(90), note: 'Qaytardi' },
  ]

  d.recurring = [
    { id: uid(), name: 'Ijara', amount: 2_800_000, categoryId: 'c-home', accountId: 'a-card', day: 3, active: true },
    { id: uid(), name: 'Internet', amount: 120_000, categoryId: 'c-phone', accountId: 'a-card', day: 1, active: true },
    { id: uid(), name: 'Mobil aloqa', amount: 59_000, categoryId: 'c-phone', accountId: 'a-humo', day: 2, active: true },
    { id: uid(), name: 'Spotify + YouTube', amount: 115_000, categoryId: 'c-subs', accountId: 'a-card', day: 8, active: true },
    { id: uid(), name: 'Ingliz tili kursi', amount: 600_000, categoryId: 'c-edu', accountId: 'a-card', day: 15, active: true },
    { id: uid(), name: 'Sport zal', amount: 350_000, categoryId: 'c-health', accountId: 'a-humo', day: 20, active: false },
  ]
  d.plans = [
    { id: uid(), title: 'iPhone 17 Pro', price: 16_500_000, stage: 'idea', priority: 'orta', categoryId: 'c-other', note: 'Kuzgi chegirmani kutish', createdAt: Date.now() - 9e8 },
    { id: uid(), title: 'Kitob javoni', price: 1_200_000, stage: 'idea', priority: 'past', categoryId: 'c-home', createdAt: Date.now() - 8e8 },
    { id: uid(), title: 'Noutbuk (MacBook Air)', price: 15_000_000, stage: 'saving', priority: 'yuqori', categoryId: 'c-edu', note: 'Ish uchun kerak', createdAt: Date.now() - 7e8 },
    { id: uid(), title: 'Qishki kurtka', price: 1_400_000, stage: 'saving', priority: 'orta', categoryId: 'c-clothes', createdAt: Date.now() - 6e8 },
    { id: uid(), title: 'Simsiz quloqchin', price: 850_000, stage: 'ready', priority: 'orta', categoryId: 'c-fun', createdAt: Date.now() - 5e8 },
    { id: uid(), title: 'Sport poyabzal', price: 950_000, stage: 'bought', priority: 'past', categoryId: 'c-clothes', createdAt: Date.now() - 4e8 },
  ]

  const cm = toISO(now).slice(0, 7)
  for (const r of d.recurring) if (r.active && r.day <= now.getDate()) r.lastPaid = cm
  return d
}
