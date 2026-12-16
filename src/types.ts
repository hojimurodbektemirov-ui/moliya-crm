export type TxKind = 'income' | 'expense' | 'transfer'
export type AccountType = 'naqd' | 'karta' | 'bank' | 'jamgarma' | 'investitsiya'

export interface Account {
  id: string
  name: string
  type: AccountType
  initialBalance: number
  color: string
  archived?: boolean
}

export interface Category {
  id: string
  name: string
  kind: 'income' | 'expense'
  color: string
  icon: string
}

export interface Transaction {
  id: string
  date: string // YYYY-MM-DD
  amount: number
  kind: TxKind
  accountId: string
  toAccountId?: string
  categoryId?: string
  note?: string
  createdAt: number
}

export interface Budget {
  id: string
  categoryId: string
  limit: number
}

export interface Goal {
  id: string
  name: string
  target: number
  saved: number
  deadline?: string
  color: string
  emoji: string
}

export interface Debt {
  id: string
  person: string
  phone?: string
  direction: 'lent' | 'borrowed' // lent = men berdim, borrowed = men oldim
  amount: number
  paid: number
  date: string
  dueDate?: string
  note?: string
}

export interface Recurring {
  id: string
  name: string
  amount: number
  categoryId: string
  accountId: string
  day: number
  active: boolean
  lastPaid?: string // YYYY-MM
}

export interface Settings {
  currency: string
  theme: 'dark' | 'light'
  userName: string
  sidebarCollapsed: boolean
}

export interface AppData {
  version: number
  accounts: Account[]
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  goals: Goal[]
  debts: Debt[]
  recurring: Recurring[]
  settings: Settings
}

export type Page =
  | 'dashboard'
  | 'transactions'
  | 'accounts'
  | 'budgets'
  | 'goals'
  | 'debts'
  | 'recurring'
  | 'reports'
  | 'settings'
