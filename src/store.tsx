import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, Settings } from './types'
import { demoData, emptyData } from './seed'
import { applyAppearance } from './appearance'

const KEY = 'moliya-crm:v1'

function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as AppData
      const base = emptyData()
      return { ...base, ...parsed, plans: parsed.plans ?? demoData().plans, settings: { ...base.settings, ...parsed.settings } }
    }
  } catch {
    /* localStorage mavjud emas — xotirada ishlaymiz */
  }
  return demoData()
}

type Updater = (draft: AppData) => AppData | void

interface Store {
  data: AppData
  update: (fn: Updater) => void
  setSettings: (s: Partial<Settings>) => void
  replace: (d: AppData) => void
  toast: (msg: string) => void
  toastMsg: string | null
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(load)
  const [toastMsg, setToast] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data))
    } catch {
      /* ignore */
    }
  }, [data])

  useEffect(() => applyAppearance(data.settings), [data.settings])

  const update = useCallback((fn: Updater) => {
    setData((prev) => {
      const draft = structuredClone(prev)
      return fn(draft) ?? draft
    })
  }, [])

  const toast = useCallback((msg: string) => {
    setToast(msg)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])

  const value = useMemo<Store>(
    () => ({
      data,
      update,
      setSettings: (s) => update((d) => void Object.assign(d.settings, s)),
      replace: (d) => setData(d),
      toast,
      toastMsg,
    }),
    [data, update, toast, toastMsg],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider yo\'q')
  return s
}

// eslint-disable-next-line react-refresh/only-export-components
export function useMoney() {
  const { data } = useStore()
  return data.settings.currency
}
