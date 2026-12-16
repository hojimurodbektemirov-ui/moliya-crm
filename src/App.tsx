import { useEffect, useRef, useState } from 'react'
import {
  BarChart3, ChevronLeft, CircleCheck, Flag, HandCoins, LayoutDashboard, Menu, Moon, Plus, Receipt, Repeat,
  Bot, PiggyBank, Search, Settings as Cog, ShoppingBag, Sun, Target, TrendingUp, Wallet, type LucideIcon,
} from 'lucide-react'
import { flushSync } from 'react-dom'
import { applyAppearance, themeWipe } from './appearance'
import { CommandPalette } from './components/CommandPalette'
import { NotificationBell } from './components/Notifications'
import { Plans } from './pages/Plans'
import { Assistant } from './pages/Assistant'
import { Savings } from './pages/Savings'
import { Dock } from './components/Dock'
import { StoreProvider, useStore } from './store'
import type { Page, Transaction, TxKind } from './types'
import { currentMonth, today } from './utils'
import { useLiquidPill } from './components/ui'
import { TxModal } from './components/TxModal'
import { Dashboard } from './pages/Dashboard'
import { Transactions } from './pages/Transactions'
import { Accounts } from './pages/Accounts'
import { Budgets } from './pages/Budgets'
import { Goals } from './pages/Goals'
import { Debts } from './pages/Debts'
import { Recurring } from './pages/Recurring'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'

const NAV: { section?: string; key: Page; label: string; icon: LucideIcon; sub: string }[] = [
  { section: 'Asosiy', key: 'dashboard', label: 'Boshqaruv paneli', icon: LayoutDashboard, sub: "Moliyaviy holatingiz bir qarashda" },
  { key: 'transactions', label: 'Tranzaksiyalar', icon: Receipt, sub: 'Barcha daromad va xarajatlar' },
  { key: 'assistant', label: 'Yordamchi', icon: Bot, sub: 'Savol bering yoki xarajatni oddiy so\'z bilan yozing' },
  { key: 'accounts', label: 'Hisoblar', icon: Wallet, sub: 'Kartalar, naqd pul va jamg\'armalar' },
  { section: 'Rejalashtirish', key: 'budgets', label: 'Byudjet', icon: Target, sub: 'Oylik limitlar va nazorat' },
  { key: 'goals', label: 'Maqsadlar', icon: Flag, sub: "Orzular uchun pul yig'ish" },
  { key: 'plans', label: 'Xaridlar rejasi', icon: ShoppingBag, sub: "Nimani qachon olish — bosqichma-bosqich" },
  { key: 'recurring', label: "Doimiy to'lovlar", icon: Repeat, sub: 'Obunalar, ijara va kommunal' },
  { key: 'debts', label: 'Qarzlar', icon: HandCoins, sub: 'Kimga berdim, kimdan oldim' },
  { section: 'Tahlil', key: 'reports', label: 'Hisobotlar', icon: BarChart3, sub: 'Chuqur tahlil va trendlar' },
  { key: 'savings', label: 'Tejash markazi', icon: PiggyBank, sub: 'Qayerda tejash mumkin va bu nima beradi' },
  { key: 'settings', label: 'Sozlamalar', icon: Cog, sub: 'Profil, kategoriyalar va zaxira' },
]

function greeting() {
  const h = new Date().getHours()
  return h < 5 ? 'Xayrli tun' : h < 12 ? 'Xayrli tong' : h < 18 ? 'Xayrli kun' : 'Xayrli kech'
}

function Shell() {
  const { data, setSettings, toastMsg } = useStore()
  const s = data.settings
  const [page, setPage] = useState<Page>(() => (location.hash.slice(1) as Page) || 'dashboard')
  const [tx, setTx] = useState<{ tx?: Transaction; kind?: TxKind } | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [palette, setPalette] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const topRef = useRef<HTMLDivElement>(null)
  const pill = useLiquidPill(navRef, page)
  const topPill = useLiquidPill(topRef, page, 'x')
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  const toggleTheme = (e?: { clientX: number; clientY: number }) => {
    const next = { ...s, theme: s.theme === 'dark' ? 'light' as const : 'dark' as const }
    themeWipe(e ?? null, () => { applyAppearance(next); flushSync(() => setSettings({ theme: next.theme })) }, s.motion)
  }

  useEffect(() => {
    const onHash = () => setPage((location.hash.slice(1) as Page) || 'dashboard')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v); return }
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [role=dialog]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'n' || e.key === 'т') { e.preventDefault(); setTx({ kind: 'expense' }) }
      if (e.key === 'd') { e.preventDefault(); setTx({ kind: 'income' }) }
      if (e.key === '[') setSettings({ sidebarCollapsed: !s.sidebarCollapsed })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [s.sidebarCollapsed, setSettings])

  const go = (p: Page) => {
    setPage(p)
    history.replaceState(null, '', `#${p}`)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const cm = currentMonth()
  const dueCount = data.recurring.filter((r) => r.active && r.lastPaid !== cm && r.day <= new Date().getDate()).length
  const overdueDebts = data.debts.filter((d) => d.dueDate && d.dueDate < today() && d.paid < d.amount).length
  const badges: Partial<Record<Page, number>> = { recurring: dueCount, debts: overdueDebts }
  const current = NAV.find((n) => n.key === page) ?? NAV[0]
  const onEdit = (t: Transaction) => setTx({ tx: t })

  return (
    <div className={`app ${s.sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
      <div className="aurora"><span /><span /><span /></div>
      <div className="grain" />
      {mobileOpen && <div className="scrim" onClick={() => setMobileOpen(false)} />}

      <aside className="sidebar glass">
        <div className="brand">
          <div className="brand-logo"><TrendingUp size={22} /></div>
          <div className="fade-label"><b>Moliya CRM</b><small>Shaxsiy moliya</small></div>
        </div>
        <button className="collapse-btn" onClick={() => setSettings({ sidebarCollapsed: !s.sidebarCollapsed })} aria-label="Panelni yig'ish" title="Panelni yig'ish [ ]"><ChevronLeft size={16} /></button>
        <nav className="nav" ref={navRef}>
          <div className="liquid-pill" style={pill} />
          {NAV.map((n) => (
            <div key={n.key} style={{ display: 'contents' }}>
              {n.section && <div className="nav-section fade-label">{n.section}</div>}
              <button data-key={n.key} className={`nav-item ${page === n.key ? 'active' : ''}`} onClick={() => go(n.key)} title={s.sidebarCollapsed ? n.label : undefined} aria-current={page === n.key ? 'page' : undefined}>
                <n.icon />
                <span className="fade-label">{n.label}</span>
                {!!badges[n.key] && <span className="badge">{badges[n.key]}</span>}
              </button>
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="nav-item" onClick={(e) => toggleTheme(e)}>
            {s.theme === 'dark' ? <Sun /> : <Moon />}
            <span className="fade-label">{s.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}</span>
          </button>
          <div className="profile">
            <span className="avatar">{(s.userName || 'U')[0].toUpperCase()}</span>
            <div className="fade-label"><b>{s.userName || 'Foydalanuvchi'}</b><div className="small faint">Shaxsiy hisob</div></div>
          </div>
        </div>
      </aside>

      <main className="main">
        <div className="topnav glass">
          <div className="brand"><div className="brand-logo"><TrendingUp size={20} /></div><b>Moliya CRM</b></div>
          <div className="topnav-tabs" ref={topRef}>
            <div className="liquid-pill" style={topPill} />
            {NAV.map((n) => (
              <button key={n.key} data-key={n.key} className={`nav-item ${page === n.key ? 'active' : ''}`} onClick={() => go(n.key)} title={n.label}>
                <n.icon /><span>{n.label}</span>{!!badges[n.key] && <span className="badge">{badges[n.key]}</span>}
              </button>
            ))}
          </div>
          <button className="icon-btn" onClick={(e) => toggleTheme(e)} aria-label="Rejimni almashtirish">{s.theme === 'dark' ? <Sun /> : <Moon />}</button>
          <span className="avatar" style={{ width: 34, height: 34 }}>{(s.userName || 'U')[0].toUpperCase()}</span>
        </div>
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)} aria-label="Menyu"><Menu /></button>
          <div>
            <h1>{page === 'dashboard' ? `${greeting()}, ${s.userName || 'do\'stim'} 👋` : current.label}</h1>
            <p className="hide-sm">{current.sub}</p>
          </div>
          <div className="spacer" />
          <button className="search-trigger hide-sm" onClick={() => setPalette(true)}><Search /> Qidirish… <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd></button>
          <button className="icon-btn menu-search" onClick={() => setPalette(true)} aria-label="Qidirish" style={{ width: 40, height: 40 }}><Search /></button>
          <NotificationBell go={go} />
          <button className="btn hide-sm" onClick={() => setTx({ kind: 'income' })} title="Daromad qo'shish (D)"><Plus /> Daromad</button>
          <button className="btn primary hide-sm" onClick={() => setTx({ kind: 'expense' })} title="Xarajat qo'shish (N)"><Plus /> Xarajat</button>
        </header>

        <div key={page}>
          {page === 'dashboard' && <Dashboard go={go} onEdit={onEdit} />}
          {page === 'transactions' && <Transactions onEdit={onEdit} onAdd={() => setTx({ kind: 'expense' })} />}
          {page === 'accounts' && <Accounts />}
          {page === 'budgets' && <Budgets />}
          {page === 'goals' && <Goals />}
          {page === 'plans' && <Plans />}
          {page === 'recurring' && <Recurring />}
          {page === 'debts' && <Debts />}
          {page === 'reports' && <Reports />}
          {page === 'assistant' && <Assistant go={go} />}
          {page === 'savings' && <Savings />}
          {page === 'settings' && <Settings />}
        </div>
      </main>

      <Dock items={NAV} page={page} go={go} badges={badges} extra={
        <button className="dock-item" onClick={(e) => toggleTheme(e)} aria-label="Rejimni almashtirish">{s.theme === 'dark' ? <Sun /> : <Moon />}<span className="dock-tip">{s.theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}</span></button>
      } />
      <button className="fab" onClick={() => setTx({ kind: 'expense' })} aria-label="Tranzaksiya qo'shish"><Plus size={26} /></button>
      {palette && <CommandPalette onClose={() => setPalette(false)} nav={NAV} go={go} addTx={(k) => setTx({ kind: k })} editTx={(t) => setTx({ tx: t })} toggleTheme={() => toggleTheme()} />}
      {tx && <TxModal tx={tx.tx} defaultKind={tx.kind} onClose={() => setTx(null)} />}
      {toastMsg && <div className="toast glass" role="status"><CircleCheck size={18} className="pos" /> {toastMsg}</div>}
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
