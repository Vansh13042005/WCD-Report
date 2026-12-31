import { useMemo, useState } from 'react'
import { buildReport, dedupe, normalize, pct } from './report.js'
import { buildPivot, prepareMany } from './distance.js'
import { COLS } from './status.js'
import { Badge, Icon, Kpi } from './ui.jsx'

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtDate = (d) => { const [, m, dd] = d.split('-'); return `${+dd} ${MON[+m - 1]}` }
const PALETTE = ['#f0b400', '#8ccf4a', '#4ecdc4', '#4f8fe0', '#9a5bd6', '#e0589c']
const niceMax = (v) => { const p = 10 ** Math.floor(Math.log10(v)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p }

function byDate(rows) {
  const m = new Map()
  rows.forEach((r) => {
    const d = r['Created At'].match(/\d{4}-\d{2}-\d{2}/)?.[0]
    if (!d) return
    const e = m.get(d) || { date: d, delivered: 0, pending: 0 }
    if (COLS.Delivered(r)) e.delivered++; else e.pending++
    m.set(d, e)
  })
  return [...m.values()].sort((a, b) => a.date.localeCompare(b.date))
}

function smooth(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`
  }
  return d
}

function TrendChart({ data }) {
  const [hover, setHover] = useState(null)
  const W = 720, H = 250, L = 46, R = 10, T = 14, B = 10
  const max = niceMax(Math.max(...data.map((d) => Math.max(d.delivered, d.pending)), 1))
  const x = (i) => L + (data.length < 2 ? (W - L - R) / 2 : (i * (W - L - R)) / (data.length - 1))
  const y = (v) => H - B - (v / max) * (H - T - B)
  const line = (k) => smooth(data.map((d, i) => [x(i), y(d[k])]))
  const area = `${line('delivered')} L${x(data.length - 1)},${H - B} L${x(0)},${H - B} Z`
  const step = Math.ceil(data.length / 7)
  const d = hover != null ? data[hover] : null
  const move = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    setHover(Math.min(data.length - 1, Math.max(0, Math.round(((px - L) / (W - L - R)) * (data.length - 1)))))
  }
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} onMouseMove={move} onMouseLeave={() => setHover(null)} role="img" aria-label="Date-wise delivered aur pending blocks">
        <defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4cc17f" stopOpacity=".28" /><stop offset="1" stopColor="#4cc17f" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={y((max * i) / 4)} y2={y((max * i) / 4)} stroke="var(--line)" strokeDasharray="4 5" />
            <text x="0" y={y((max * i) / 4) + 4} className="axis">{Math.round((max * i) / 4)}</text>
          </g>
        ))}
        <path d={area} fill="url(#gArea)" />
        <path d={line('pending')} fill="none" stroke="var(--bar)" strokeWidth="2.5" strokeLinecap="round" />
        <path d={line('delivered')} fill="none" stroke="var(--green)" strokeWidth="2.5" strokeLinecap="round" />
        {d && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--line)" />
            <circle cx={x(hover)} cy={y(d.pending)} r="5" fill="var(--card)" stroke="var(--muted)" strokeWidth="2" />
            <circle cx={x(hover)} cy={y(d.delivered)} r="5.5" fill="var(--green)" stroke="var(--card)" strokeWidth="2.5" />
          </g>
        )}
      </svg>
      {d && (
        <div className="tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(y(d.delivered) / H) * 100}%` }}>
          <small>{fmtDate(d.date)}</small><b>{d.delivered} delivered</b><span>{d.pending} pending</span>
        </div>
      )}
      <div className="xl">{data.map((q, i) => (i % step === 0 ? <span key={q.date} style={{ left: `${(x(i) / W) * 100}%` }}>{fmtDate(q.date)}</span> : null))}</div>
    </div>
  )
}

function Funnel({ stages }) {
  const H = 170
  return (
    <div className="funnel">
      {stages.map((s) => {
        const r = stages[0].n ? s.n / stages[0].n : 0
        return (
          <div className="fg" key={s.name}>
            <span className="fg-pct">{pct(r)}</span>
            <div className="bars" style={{ height: Math.max(r, 0.05) * H }}>{Array.from({ length: 9 }, (_, j) => <i key={j} className={j === 0 ? 'on' : ''} />)}</div>
            <div className="fg-bot"><span>{s.name}</span><b>{s.n}</b></div>
          </div>
        )
      })}
    </div>
  )
}

function Gauge({ ratio, value, label }) {
  const r = 78, C = 2 * Math.PI * r, arc = 0.75 * C
  return (
    <svg viewBox="0 0 200 200" className="gauge" role="img" aria-label={`${label}: ${value}`}>
      <g transform="rotate(135 100 100)">
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--bar)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${arc} ${C}`} />
        <circle cx="100" cy="100" r={r} fill="none" stroke="var(--green)" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${arc * ratio} ${C}`} />
      </g>
      <text x="100" y="106" textAnchor="middle" className="g-val">{value}</text>
      <text x="100" y="128" textAnchor="middle" className="g-lab">{label}</text>
    </svg>
  )
}

export default function Dashboard({ dailyParts, distParts, onSample }) {
  const rows = useMemo(() => dedupe(normalize(dailyParts.flatMap((p) => p.disp))), [dailyParts])
  const rep = useMemo(() => (rows.length ? buildReport(rows) : null), [rows])
  const trend = useMemo(() => byDate(rows), [rows])
  const dist = useMemo(() => prepareMany(distParts), [distParts])
  const piv = useMemo(() => (dist ? buildPivot(dist.rows, false) : null), [dist])

  const g = rep?.transporter.at(-1)
  const t = rep?.plantTotal
  const plantStats = rep ? Object.fromEntries(rep.transporter.filter((r) => r.kind === 'subtotal').map((r) => [r.plant.replace(/ Total$/, ''), r])) : {}
  const both = rep ? rows.filter((r) => COLS.Delivered(r) && COLS.Tracked(r)).length : 0
  const dg = piv?.rows.at(-1)
  const range = trend.length ? `${fmtDate(trend[0].date)} - ${fmtDate(trend[trend.length - 1].date)}` : null

  return (
    <div className="dash">
      <header className="band">
        <div><h1>Dashboard</h1><p>Daily dispatch, tracking aur distance ka overview</p></div>
        <div className="tools no-print">
          {range && <span className="pill"><Icon name="calendar" size={16} />{range}</span>}
          <button className="pill" onClick={() => window.print()}><Icon name="printer" size={16} />Print / PDF</button>
        </div>
      </header>

      {!rep && !piv && (
        <div className="empty-dash no-print">
          <p>Dashboard bharne ke liye Dispatch Summary aur/ya Distance Analysis page mein data upload karo.</p>
          <button onClick={onSample}>Sample data se dekho</button>
        </div>
      )}

      {rep && (
        <>
          <section className="kpis">
            <Kpi label="Total Trips" value={t.trips} badge={`${t.blocks} blocks`} sub="Trips (LR No) dispatch hui" />
            <Kpi label="Delivered" value={t.delivered} tone="ok" badge={pct(g.ratio)} sub={`Delivery ratio ${pct(g.ratio)}`} />
            <Kpi label="Pending" value={t.pending} tone="hot" badge={pct(1 - g.ratio)} sub="Abhi delivery baaki" />
            <Kpi label="Tracking Compliance" value={pct(g.compliance)} tone={g.compliance >= 0.9 ? 'ok' : 'hot'} badge={`${g.tracked} tracked`} sub="Tracked / total blocks" />
            <Kpi label="Untracked" value={g.untracked} tone="hot" badge={pct(1 - g.compliance)} sub="Tracking nahi hui" />
          </section>

          <section className="dgrid mid">
            <div className="card">
              <div className="card-head">
                <div><h2>Deliveries by date</h2><p className="sub">Date-wise delivered aur pending blocks</p></div>
                <div className="bignums">
                  <div><span><i className="dot g" />Delivered</span><b>{t.delivered}</b><Badge tone="ok">{pct(g.ratio)}</Badge></div>
                  <div><span><i className="dot gr" />Pending</span><b>{t.pending}</b><Badge tone="hot">{pct(1 - g.ratio)}</Badge></div>
                </div>
              </div>
              {trend.length ? <TrendChart data={trend} /> : <p className="sub">Created At se date nahi mili.</p>}
            </div>
            <div className="card">
              <div className="card-head">
                <div><h2>Delivery funnel</h2><p className="sub">Blocks se tracked aur delivered tak</p></div>
                <div className="bignums"><div><span>Delivered</span><b>{pct(g.ratio)}</b></div></div>
              </div>
              <Funnel stages={[{ name: 'Blocks', n: t.blocks }, { name: 'Tracked', n: g.tracked }, { name: 'Delivered', n: t.delivered }, { name: 'Both', n: both }]} />
            </div>
          </section>

          <section className="dgrid bot">
            <div className="card">
              <h2>Tracking</h2>
              <Gauge ratio={g.compliance} value={g.tracked} label="Tracked blocks" />
              <div className="dl"><span>Total blocks</span><b>{g.grand}</b></div>
            </div>
            <div className="card">
              <h2>Distance buckets</h2>
              {piv ? (
                <>
                  <div className="stats4">
                    <div><span>Trips analysed</span><b>{dg.total}</b></div>
                    <div><span>Plants</span><b>{piv.rows.filter((r) => r.kind === 'subtotal').length}</b></div>
                    <div><span>Blocks</span><b>{piv.rows.filter((r) => r.kind === 'row').length}</b></div>
                    <div><span>Missing</span><b>{piv.skipped}</b></div>
                  </div>
                  <div className="stack">{piv.buckets.map((b, i) => <i key={b} title={b} style={{ flex: dg.cells[i], background: PALETTE[i] }} />)}</div>
                  <ul className="legend2">{piv.buckets.map((b, i) => <li key={b}><i className="dot" style={{ background: PALETTE[i] }} />{b}<b>{dg.cells[i]}</b></li>)}</ul>
                </>
              ) : <p className="sub">Distance Analysis page mein data upload karo.</p>}
            </div>
            <div className="card">
              <h2>Plant summary</h2>
              <table className="mini">
                <thead><tr><th>Plant</th><th>Trips</th><th>Delivery</th></tr></thead>
                <tbody>
                  {rep.plantTrips.map((p) => {
                    const ratio = plantStats[p.plant].ratio
                    return (
                      <tr key={p.plant}>
                        <td>{p.plant}</td><td>{p.trips}</td>
                        <td><span className={`trend ${ratio >= 0.5 ? 'ok' : 'hot'}`}><Icon name={ratio >= 0.5 ? 'up' : 'down'} size={11} /></span>{pct(ratio)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {!rep && piv && (
        <section className="card">
          <h2>Distance buckets</h2>
          <div className="stack">{piv.buckets.map((b, i) => <i key={b} title={b} style={{ flex: dg.cells[i], background: PALETTE[i] }} />)}</div>
          <ul className="legend2">{piv.buckets.map((b, i) => <li key={b}><i className="dot" style={{ background: PALETTE[i] }} />{b}<b>{dg.cells[i]}</b></li>)}</ul>
        </section>
      )}
    </div>
  )
}
