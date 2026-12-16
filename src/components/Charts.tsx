import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { fmt } from '../utils'

interface Series { name: string; color: string; values: number[] }

const niceMax = (v: number) => {
  if (v <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

function useWidth(ref: RefObject<HTMLElement | null>, fallback = 640) {
  const [w, setW] = useState(fallback)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, Math.round(e.contentRect.width))))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return w
}

function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; i: number } | null>(null)
  return { tip, setTip }
}

export function BarChart({ labels, series, currency, height = 260 }: { labels: string[]; series: Series[]; currency: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const W = useWidth(ref)
  const H = height
  const pad = { l: 8, r: 8, t: 12, b: 28 }
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)))
  const innerH = H - pad.t - pad.b
  const groupW = (W - pad.l - pad.r) / labels.length
  const barW = Math.min(22, (groupW * 0.62) / series.length)
  const { tip, setTip } = useTip()

  return (
    <div className="chart-wrap" ref={ref} onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
        {[0, 0.25, 0.5, 0.75, 1].map((k) => (
          <line key={k} x1={pad.l} x2={W - pad.r} y1={pad.t + innerH * (1 - k)} y2={pad.t + innerH * (1 - k)} stroke="var(--border)" strokeDasharray={k ? '3 5' : undefined} />
        ))}
        {labels.map((lab, i) => {
          const gx = pad.l + groupW * i
          const total = series.length * barW + (series.length - 1) * 6
          return (
            <g key={lab + i}
              onMouseMove={(e) => {
                const r = ref.current!.getBoundingClientRect()
                setTip({ x: e.clientX - r.left, y: e.clientY - r.top, i })
              }}>
              <rect x={gx} y={pad.t} width={groupW} height={innerH} fill={tip?.i === i ? 'var(--glass-hover)' : 'transparent'} rx={10} />
              {series.map((s, si) => {
                const h = (s.values[i] / max) * innerH
                const x = gx + (groupW - total) / 2 + si * (barW + 6)
                return (
                  <rect key={s.name} className="bar-anim" style={{ animationDelay: `${i * 0.05 + si * 0.08}s` }}
                    x={x} y={pad.t + innerH - h} width={barW} height={Math.max(h, 0)} rx={Math.min(7, barW / 2)} fill={s.color} opacity={tip && tip.i !== i ? 0.45 : 1} />
                )
              })}
              <text x={gx + groupW / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--text-3)">{lab}</text>
            </g>
          )
        })}
      </svg>
      {tip && (
        <div className="chart-tip glass" style={{ left: tip.x, top: tip.y }}>
          <b>{labels[tip.i]}</b>
          {series.map((s) => (
            <div key={s.name} className="row" style={{ gap: 6 }}>
              <i style={{ width: 8, height: 8, borderRadius: 3, background: s.color }} /> {s.name}: <b>{fmt(s.values[tip.i], currency)}</b>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function AreaChart({ labels, values, color = '#7c6dff', currency, height = 220 }: { labels: string[]; values: number[]; color?: string; currency: string; height?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const W = useWidth(ref)
  const H = height
  const pad = { l: 8, r: 8, t: 14, b: 28 }
  const id = useId().replace(/:/g, '')
  const min = Math.min(0, ...values)
  const max = niceMax(Math.max(1, ...values) - min) + min
  const iw = W - pad.l - pad.r
  const ih = H - pad.t - pad.b
  const x = (i: number) => pad.l + (values.length === 1 ? iw / 2 : (iw * i) / (values.length - 1))
  const y = (v: number) => pad.t + ih * (1 - (v - min) / (max - min || 1))
  // silliq egri chiziq (Catmull-Rom → Bezier)
  const pts = values.map((v, i) => [x(i), y(v)] as const)
  let d = pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`
  }
  const area = pts.length ? `${d} L${pts[pts.length - 1][0]},${pad.t + ih} L${pts[0][0]},${pad.t + ih} Z` : ''
  const { tip, setTip } = useTip()

  return (
    <div className="chart-wrap" ref={ref}
      onMouseMove={(e) => {
        const r = ref.current!.getBoundingClientRect()
        const rel = ((e.clientX - r.left) / r.width) * W
        const i = Math.round(((rel - pad.l) / iw) * (values.length - 1))
        const ci = Math.max(0, Math.min(values.length - 1, i))
        setTip({ x: (x(ci) / W) * r.width, y: (y(values[ci]) / H) * r.height, i: ci })
      }}
      onMouseLeave={() => setTip(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.45" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
          <filter id={`f${id}`}><feGaussianBlur stdDeviation="6" /></filter>
        </defs>
        {[0, 0.5, 1].map((k) => (
          <line key={k} x1={pad.l} x2={W - pad.r} y1={pad.t + ih * k} y2={pad.t + ih * k} stroke="var(--border)" strokeDasharray="3 5" />
        ))}
        {min < 0 && <line x1={pad.l} x2={W - pad.r} y1={y(0)} y2={y(0)} stroke="var(--text-3)" strokeWidth={1} />}
        <path d={area} fill={`url(#g${id})`} style={{ animation: 'fadeIn 1.2s ease' }} />
        <path d={d} fill="none" stroke={color} strokeWidth={6} opacity={0.35} filter={`url(#f${id})`} className="line-anim" />
        <path d={d} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" className="line-anim" />
        {labels.map((l, i) => (
          <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--text-3)">{l}</text>
        ))}
        {tip && (
          <>
            <line x1={x(tip.i)} x2={x(tip.i)} y1={pad.t} y2={pad.t + ih} stroke="var(--border-strong)" />
            <circle cx={x(tip.i)} cy={y(values[tip.i])} r={7} fill={color} stroke="#fff" strokeWidth={3} />
          </>
        )}
      </svg>
      {tip && (
        <div className="chart-tip glass" style={{ left: tip.x, top: tip.y - 8 }}>
          <div className="faint">{labels[tip.i]}</div>
          <b>{fmt(values[tip.i], currency)}</b>
        </div>
      )}
    </div>
  )
}

export function Donut({ items, currency, size = 200, centerLabel }: { items: { name: string; value: number; color: string }[]; currency: string; size?: number; centerLabel?: string }) {
  const total = items.reduce((s, i) => s + i.value, 0)
  const r = 80
  const C = 2 * Math.PI * r
  const [hover, setHover] = useState<number | null>(null)
  let acc = 0
  return (
    <div className="chart-wrap" style={{ width: size, height: size, margin: '0 auto' }}>
      <svg viewBox="0 0 200 200" width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--input)" strokeWidth="22" />
        {total > 0 && items.map((it, i) => {
          const len = (it.value / total) * C
          const gap = items.length > 1 ? 3 : 0
          const el = (
            <circle key={it.name} cx="100" cy="100" r={r} fill="none" stroke={it.color}
              strokeWidth={hover === i ? 28 : 22} strokeLinecap="butt"
              strokeDasharray={`${Math.max(0, len - gap)} ${C}`} strokeDashoffset={-acc}
              style={{ transition: 'stroke-width .3s cubic-bezier(.34,1.56,.64,1), opacity .3s', opacity: hover !== null && hover !== i ? 0.35 : 1, cursor: 'pointer', animation: `fadeIn .8s ${i * 0.06}s both` }}
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} />
          )
          acc += len
          return el
        })}
      </svg>
      <div className="ring-center">
        <div>
          <div className="faint small">{hover !== null ? items[hover].name : centerLabel ?? 'Jami'}</div>
          <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: '-0.02em' }}>
            {fmt(hover !== null ? items[hover].value : total, currency, { compact: true })}
          </div>
          {hover !== null && <div className="faint small">{Math.round((items[hover].value / total) * 100)}%</div>}
        </div>
      </div>
    </div>
  )
}

export function Sparkline({ values, color, width = 120, height = 36 }: { values: number[]; color: string; width?: number; height?: number }) {
  if (values.length < 2) return null
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * width},${height - 4 - ((v - min) / (max - min || 1)) * (height - 8)}`)
  return (
    <svg width={width} height={height} style={{ overflow: 'visible' }}>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="line-anim" />
    </svg>
  )
}
