import { SUBS } from './names.js'

const ICONS = {
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  file: <><path d="M6 2.5h8l4.5 4.5v14.5H6z" /><path d="M14 2.5V7h4.5M9 12h6M9 16h6" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
  pin: <><path d="M12 21.5s-7-6.2-7-11.5a7 7 0 0 1 14 0c0 5.3-7 11.5-7 11.5z" /><circle cx="12" cy="10" r="2.5" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="1.8" /><path d="m21 15-5-5L5 21" /></>,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  collapse: <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 3v18M16 9l-3 3 3 3" /></>,
  calendar: <><rect x="3" y="4.5" width="18" height="16" rx="3" /><path d="M3 10h18M8 2.5v4M16 2.5v4" /></>,
  printer: <><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2" /><rect x="7" y="14" width="10" height="7" rx="1" /></>,
  up: <path d="M12 19V5M6 11l6-6 6 6" />,
  down: <path d="M12 5v14M6 13l6 6 6-6" />,
  chevron: <path d="m6 9 6 6 6-6" />,
}
export const Icon = ({ name, size = 20 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
)

export const Badge = ({ tone = '', children }) => <span className={`badge ${tone}`}>{children}</span>

export const Kpi = ({ label, value, sub, tone = '', badge }) => (
  <div className={`kpi ${tone}`}>
    <div className="kpi-top"><span>{label}</span>{badge != null && <Badge tone={tone}>{badge}</Badge>}</div>
    <div className="kpi-val">
      <b>{value}</b>
      {tone && <span className={`trend ${tone}`}><Icon name={tone === 'hot' ? 'down' : 'up'} size={12} /></span>}
    </div>
    {sub && <small>{sub}</small>}
  </div>
)
export const Kpis = ({ children }) => <section className="kpis">{children}</section>

// Page ka title (print mein nahi aata, taaki client report wahi rahe)
export const PageBand = ({ title, id }) => (
  <header className="band no-print"><div><h1>{title}</h1><p>{SUBS[id]}</p></div></header>
)
