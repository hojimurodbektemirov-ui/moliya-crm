import type { AppData, Page, Transaction } from './types'
import { accountBalance, currentMonth, daysLeftInMonth, fmt, lastMonths, monthKey, monthTotals, netWorth, pct, toISO, today, uid } from './utils'

/**
 * Moliyaviy yordamchi — ma'lumotlaringiz asosida ishlaydigan qoidaga asoslangan "AI".
 * Hech qayerga hech narsa yubormaydi: barcha hisob-kitob brauzerda bajariladi.
 */

export interface BotReply {
  text: string
  draft?: Transaction
  links?: { label: string; page: Page }[]
}

const CAT_WORDS: Record<string, string[]> = {
  'c-food': ['ovqat', 'non', 'go\'sht', 'gosht', 'bozor', 'korzinka', 'makro', 'havas', 'sut', 'meva', 'sabzavot', 'oziq', 'magazin', 'do\'kon', 'dokon'],
  'c-cafe': ['kafe', 'cafe', 'restoran', 'evos', 'choyxona', 'kofe', 'coffee', 'lavash', 'burger', 'pizza', 'osh', 'tushlik', 'kechki ovqat'],
  'c-transport': ['taksi', 'taxi', 'yandex', 'metro', 'avtobus', 'benzin', 'gaz quyish', 'propan', 'metan', 'transport', 'mashina', 'parkovka'],
  'c-home': ['ijara', 'kommunal', 'svet', 'elektr', 'suv', 'gaz', 'uy', 'remont', 'ta\'mir'],
  'c-phone': ['internet', 'telefon', 'aloqa', 'paynet', 'beeline', 'ucell', 'mobiuz', 'uzmobile'],
  'c-health': ['dori', 'dorixona', 'apteka', 'shifokor', 'klinika', 'sport', 'zal', 'stomatolog', 'tish'],
  'c-edu': ['kurs', 'kitob', 'ta\'lim', 'talim', 'o\'qish', 'oqish', 'repetitor', 'kontrakt', 'universitet'],
  'c-clothes': ['kiyim', 'oyoq kiyim', 'poyabzal', 'krossovka', 'ko\'ylak', 'shim', 'kurtka'],
  'c-fun': ['kino', 'o\'yin', 'oyin', 'konsert', 'bouling', 'dam olish', 'sayohat'],
  'c-subs': ['obuna', 'spotify', 'youtube', 'netflix', 'icloud', 'chatgpt', 'telegram premium'],
  'c-gifts': ['sovg\'a', 'sovga', 'to\'y', 'toy', 'tug\'ilgan kun', 'gul'],
  'c-salary': ['maosh', 'oylik', 'zarplata', 'avans'],
  'c-freelance': ['frilans', 'freelance', 'buyurtma', 'loyiha', 'proekt'],
  'c-business': ['biznes', 'savdo', 'sotdim', 'foyda'],
  'c-gift-in': ['bonus', 'premiya', 'sovg\'a oldim', 'hadya'],
}
const INCOME_WORDS = ['maosh', 'oylik', 'zarplata', 'avans', 'daromad', 'tushdi', 'keldi', 'oldim', 'bonus', 'premiya', 'frilans', 'sotdim', 'foyda', 'kirim']

const norm = (s: string) => s.toLowerCase().replace(/[‘’`ʻʼ]/g, "'")

/** "taksi 25 000", "korzinka 150k", "maosh 9,5 mln" kabi matndan summani topadi */
export function parseAmount(text: string): number | null {
  const t = norm(text)
  const m = t.match(/(\d[\d\s.,]*)\s*(mln|million|mlrd|ming|k|m)?\b/)
  if (!m) return null
  let raw = m[1].trim().replace(/\s+/g, '')
  const unit = m[2]
  if (unit) raw = raw.replace(',', '.')
  else raw = raw.replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')
  let n = parseFloat(raw)
  if (!Number.isFinite(n) || n <= 0) return null
  if (unit === 'ming' || unit === 'k') n *= 1_000
  else if (unit === 'mln' || unit === 'million' || unit === 'm') n *= 1_000_000
  else if (unit === 'mlrd') n *= 1_000_000_000
  return Math.round(n)
}

export function parseQuickAdd(text: string, data: AppData): Transaction | null {
  const t = norm(text)
  const amount = parseAmount(t)
  if (!amount) return null
  const words = t.replace(/(\d[\d\s.,]*)\s*(mln|million|mlrd|ming|k|m)?\b/, ' ').trim()
  if (!/[a-z]/.test(words)) return null
  const isIncome = INCOME_WORDS.some((w) => words.includes(w)) && !/(to'ladim|toladim|berdim|sarfladim|xarid)/.test(words)
  let categoryId = isIncome ? 'c-other-in' : 'c-other'
  for (const [id, keys] of Object.entries(CAT_WORDS)) {
    const cat = data.categories.find((c) => c.id === id)
    if (!cat || (cat.kind === 'income') !== isIncome) continue
    if (keys.some((k) => words.includes(k))) { categoryId = id; break }
  }
  // foydalanuvchi o'zi yaratgan kategoriya nomi bo'yicha
  const own = data.categories.find((c) => (c.kind === 'income') === isIncome && words.includes(norm(c.name)))
  if (own) categoryId = own.id
  if (!data.categories.some((c) => c.id === categoryId)) categoryId = data.categories.find((c) => (c.kind === 'income') === isIncome)?.id ?? ''
  const accs = data.accounts.filter((a) => !a.archived)
  const acc = accs.find((a) => words.includes(norm(a.name))) ?? (/(naqd|cash)/.test(words) ? accs.find((a) => a.type === 'naqd') : undefined) ?? (/(karta|card)/.test(words) || isIncome ? accs.find((a) => a.type === 'karta') : undefined) ?? accs[0]
  const d = new Date()
  if (/kecha/.test(words)) d.setDate(d.getDate() - 1)
  const note = words.replace(/\b(kecha|bugun|naqd|karta|uzcard|humo|so'm|som|sum|uchun|ga|to'ladim|toladim|sarfladim|berdim|oldim|tushdi|keldi)\b/g, ' ').replace(/\s+/g, ' ').trim()
  return {
    id: uid(), kind: isIncome ? 'income' : 'expense', amount, accountId: acc?.id ?? '', categoryId,
    date: toISO(d), note: note ? note[0].toUpperCase() + note.slice(1) : undefined, createdAt: Date.now(),
  }
}

const catName = (data: AppData, id?: string) => data.categories.find((c) => c.id === id)?.name ?? '—'

function spendIn(data: AppData, from: string, to: string) {
  const by = new Map<string, number>()
  let total = 0
  for (const t of data.transactions) {
    if (t.kind !== 'expense' || t.date < from || t.date > to) continue
    total += t.amount
    by.set(t.categoryId ?? '', (by.get(t.categoryId ?? '') ?? 0) + t.amount)
  }
  return { total, top: [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3) }
}

function avgMonthlySaving(data: AppData) {
  const ms = lastMonths(4).slice(0, 3)
  return ms.reduce((s, m) => s + monthTotals(data.transactions, m).net, 0) / ms.length
}

export const SUGGESTIONS = [
  'Bu oy qancha sarfladim?',
  'Eng ko\'p pul qayerga ketyapti?',
  'Hisoblarimda qancha pul bor?',
  'Byudjetlarim qanday?',
  'Maqsadlarimga qachon yetaman?',
  'Qanday qilib tejasam bo\'ladi?',
  'Korzinka 185 000',
  'Taksi 32k naqd',
]

export function answer(input: string, data: AppData): BotReply {
  const q = norm(input).trim()
  const cur = data.settings.currency
  const cm = currentMonth()
  const t = today()
  const money = (n: number) => `**${fmt(n, cur)}**`

  if (/^(salom|assalom|hi|hello|privet|qalay)/.test(q))
    return { text: `Salom, ${data.settings.userName || 'do\'stim'}! 👋 Men moliyaviy yordamchingizman. Savol bering yoki xarajatni oddiy yozing, masalan: "taksi 25000" yoki "maosh 9,5 mln". Men uni tranzaksiyaga aylantiraman.` }

  // Tez qo'shish: matnda summa + so'z bo'lsa va savol bo'lmasa
  if (!/\?|qancha|qachon|qanday|nima/.test(q)) {
    const draft = parseQuickAdd(input, data)
    if (draft) {
      const acc = data.accounts.find((a) => a.id === draft.accountId)?.name
      return {
        text: `Tushundim: ${draft.kind === 'income' ? 'daromad' : 'xarajat'} ${money(draft.amount)}, kategoriya **${catName(data, draft.categoryId)}**, hisob **${acc}**${draft.date !== t ? ', kecha' : ''}. Tasdiqlaysizmi?`,
        draft,
      }
    }
  }

  if (/(balans|hisob|qancha pul|pulim|boylik|kartada)/.test(q)) {
    const lines = data.accounts.filter((a) => !a.archived).map((a) => `• ${a.name}: ${money(accountBalance(a, data.transactions))}`)
    return { text: `Hisoblaringizda:\n${lines.join('\n')}\n\nSof boylik (qarzlar bilan): ${money(netWorth(data))}.`, links: [{ label: 'Hisoblar', page: 'accounts' }] }
  }

  if (/(byudjet|limit)/.test(q)) {
    if (!data.budgets.length) return { text: "Hali byudjet qo'ymagansiz. Byudjet bo'limida kategoriyalarga oylik limit qo'yishingiz mumkin.", links: [{ label: 'Byudjet', page: 'budgets' }] }
    const rows = data.budgets.map((b) => {
      const spent = data.transactions.filter((x) => x.kind === 'expense' && x.categoryId === b.categoryId && monthKey(x.date) === cm).reduce((s, x) => s + x.amount, 0)
      const p = pct(spent, b.limit)
      return { name: catName(data, b.categoryId), p, left: b.limit - spent }
    }).sort((a, b) => b.p - a.p)
    const over = rows.filter((r) => r.p > 100)
    return {
      text: `${over.length ? `⚠️ ${over.length} ta byudjet oshib ketgan.` : '✅ Hamma byudjetlar nazoratda.'}\n${rows.map((r) => `• ${r.name}: ${r.p}% (${r.left >= 0 ? `${fmt(r.left, cur)} qoldi` : `${fmt(-r.left, cur)} ortiqcha`})`).join('\n')}\n\nOy oxirigacha ${daysLeftInMonth()} kun qoldi.`,
      links: [{ label: 'Byudjet', page: 'budgets' }],
    }
  }

  if (/(maqsad|yig'|noutbuk|sayohat|jamg'arma)/.test(q)) {
    if (!data.goals.length) return { text: "Hali maqsad yo'q. Maqsadlar bo'limida yarating, men qachon yetishingizni hisoblab beraman.", links: [{ label: 'Maqsadlar', page: 'goals' }] }
    const save = Math.max(0, avgMonthlySaving(data))
    const share = save / data.goals.filter((g) => g.saved < g.target).length || 0
    const rows = data.goals.map((g) => {
      const left = g.target - g.saved
      if (left <= 0) return `• ${g.emoji} ${g.name}: 🎉 erishildi`
      const months = share > 0 ? Math.ceil(left / share) : null
      return `• ${g.emoji} ${g.name}: ${pct(g.saved, g.target)}%, yana ${fmt(left, cur)}${months ? `, taxminan **${months} oyda**` : ''}`
    })
    return { text: `Oxirgi 3 oyda o'rtacha oyiga ${money(save)} tejayapsiz. Shu sur'atda:\n${rows.join('\n')}`, links: [{ label: 'Maqsadlar', page: 'goals' }] }
  }

  if (/(qarz)/.test(q)) {
    const open = data.debts.filter((d) => d.paid < d.amount)
    if (!open.length) return { text: "Ochiq qarzlar yo'q. 👍", links: [{ label: 'Qarzlar', page: 'debts' }] }
    return {
      text: `Ochiq qarzlar:\n${open.map((d) => `• ${d.person}: ${d.direction === 'lent' ? 'sizga qaytarishi kerak' : 'siz qaytarishingiz kerak'} ${money(d.amount - d.paid)}${d.dueDate ? ` (muddat: ${d.dueDate})` : ''}`).join('\n')}`,
      links: [{ label: 'Qarzlar', page: 'debts' }],
    }
  }

  if (/(obuna|doimiy|to'lov|tolov|ijara)/.test(q)) {
    const act = data.recurring.filter((r) => r.active)
    const total = act.reduce((s, r) => s + r.amount, 0)
    const due = act.filter((r) => r.lastPaid !== cm)
    return {
      text: `Oylik doimiy to'lovlar: ${money(total)} (yiliga ${fmt(total * 12, cur)}).\n${due.length ? `Bu oy hali to'lanmagan: ${due.map((r) => `${r.name} (${r.day}-sana)`).join(', ')}.` : 'Bu oy hammasi to\'langan ✓'}`,
      links: [{ label: "Doimiy to'lovlar", page: 'recurring' }, { label: 'Tejash markazi', page: 'savings' }],
    }
  }

  if (/(tejash|tejas|maslahat|kamaytir|iqtisod)/.test(q)) {
    const ms = lastMonths(4).slice(0, 3)
    const avg = (id: string) => ms.reduce((s, m) => s + data.transactions.filter((x) => x.kind === 'expense' && x.categoryId === id && monthKey(x.date) === m).reduce((a, x) => a + x.amount, 0), 0) / 3
    const cafe = avg('c-cafe'), fun = avg('c-fun'), tr = avg('c-transport')
    const tips = [
      cafe > 0 && `• Kafe va restoranlarni 30% kamaytirsangiz, oyiga ~${fmt(cafe * 0.3, cur, { compact: true })} tejaysiz.`,
      tr > 0 && `• Taksini qisman metro/avtobusga almashtirsangiz, ~${fmt(tr * 0.25, cur, { compact: true })} tejaladi.`,
      fun > 0 && `• Ko'ngilochar xarajatlarga oylik limit qo'ying (hozir o'rtacha ${fmt(fun, cur, { compact: true })}).`,
      `• Maoshdan keyingi kuniyoq 10–20% ni jamg'armaga o'tkazing: "avval o'zingga to'la" qoidasi.`,
    ].filter(Boolean)
    return { text: `Ma'lumotlaringiz asosida tavsiyalar:\n${tips.join('\n')}`, links: [{ label: 'Tejash markazi', page: 'savings' }] }
  }

  if (/(daromad|topdim|kirim|maosh)/.test(q)) {
    const now = monthTotals(data.transactions, cm)
    const prev = monthTotals(data.transactions, lastMonths(2)[0])
    return { text: `Bu oy daromad: ${money(now.income)}. O'tgan oy: ${fmt(prev.income, cur)}.\nTejash darajasi: **${now.income ? Math.round((now.net / now.income) * 100) : 0}%**.`, links: [{ label: 'Hisobotlar', page: 'reports' }] }
  }

  if (/(eng ko'p|qayerga|kategoriya|nimaga)/.test(q) || /(sarf|xarajat|ketdi|ishlatdim)/.test(q)) {
    let from = `${cm}-01`, to = t, label = 'Bu oy'
    if (/bugun/.test(q)) { from = t; label = 'Bugun' }
    else if (/kecha/.test(q)) { const d = new Date(); d.setDate(d.getDate() - 1); from = to = toISO(d); label = 'Kecha' }
    else if (/hafta/.test(q)) { const d = new Date(); d.setDate(d.getDate() - 6); from = toISO(d); label = 'Oxirgi 7 kunda' }
    else if (/o'tgan oy|otgan oy/.test(q)) { const m = lastMonths(2)[0]; from = `${m}-01`; to = `${m}-31`; label = "O'tgan oy" }
    const s = spendIn(data, from, to)
    if (!s.total) return { text: `${label} xarajat yozilmagan.` }
    return {
      text: `${label} ${money(s.total)} sarfladingiz. Eng ko'p:\n${s.top.map(([id, v], i) => `${i + 1}. ${catName(data, id)}: ${fmt(v, cur)} (${pct(v, s.total)}%)`).join('\n')}`,
      links: [{ label: 'Tranzaksiyalar', page: 'transactions' }, { label: 'Hisobotlar', page: 'reports' }],
    }
  }

  return {
    text: "Buni hali tushunmadim 🤔 Mana nima qila olaman:\n• Xarajat yoki daromad qo'shish: \"korzinka 150 ming\", \"maosh 9,5 mln\"\n• Savollar: \"bu oy qancha sarfladim?\", \"hisoblarimda qancha pul bor?\", \"byudjetlarim qanday?\", \"maqsadlarimga qachon yetaman?\", \"qarzlarim\", \"qanday tejasam bo'ladi?\"",
  }
}
