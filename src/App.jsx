import { useState } from 'react'
import Dashboard from './Dashboard.jsx'
import TripReport from './TripReport.jsx'
import StatusPivot from './StatusPivot.jsx'
import DistanceReport from './DistanceReport.jsx'
import { dailySample, distanceSample } from './sample.js'
import { usePersisted } from './persist.js'
import { NAMES } from './names.js'
import { Icon } from './ui.jsx'

const KEY = 'dash-logo'
const store = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (v) => { try { localStorage.setItem(KEY, v) } catch { /* ignore */ } },
}
const NAV = [['dash', NAMES.dash, 'home'], ['daily', NAMES.daily, 'file'], ['status', NAMES.status, 'list'], ['distance', NAMES.distance, 'pin']]
const count = (parts) => parts.reduce((s, p) => s + p.disp.length, 0)

export default function App() {
  const [view, setView] = useState('dash')
  const [collapsed, setCollapsed] = useState(false)
  // Har page ka data alag aur sirf is browser mein save hota hai
  const [dailyParts, setDailyParts] = usePersisted('daily')
  const [statusParts, setStatusParts] = usePersisted('status')
  const [distParts, setDistParts] = usePersisted('distance')
  const [sure, setSure] = useState(false)
  const [logo, setLogo] = useState(store.get() || '/amul-logo.png')

  const onLogo = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const rd = new FileReader()
    rd.onload = () => { setLogo(rd.result); store.set(rd.result) }
    rd.readAsDataURL(f)
  }

  return (
    <div className={`app${collapsed ? ' collapsed' : ''}`}>
      <aside className="side no-print">
        <div className="side-top">
          <div className="side-brand">
            {logo ? <img src={logo} alt="Logo" onError={() => setLogo(null)} /> : <><span className="logo-sq">A</span><b className="brand-name">Amul</b></>}
          </div>
          <button className="icon-btn" aria-label={collapsed ? 'Sidebar kholo' : 'Sidebar chhota karo'} onClick={() => setCollapsed((c) => !c)}><Icon name="collapse" size={18} /></button>
        </div>
        <nav aria-label="Main">
          {NAV.map(([id, label, icon]) => (
            <button key={id} className="nav" title={label} aria-current={view === id ? 'page' : undefined} onClick={() => setView(id)}>
              <Icon name={icon} /><span className="nav-label">{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-bottom">
          <p className="side-data">Daily {count(dailyParts)} · Status {count(statusParts)} · Distance {count(distParts)} rows. Data sirf is browser mein save hota hai.</p>
          <label className="nav" title="Logo lagao"><Icon name="image" /><span className="nav-label">Logo lagao</span><input type="file" accept="image/*" onChange={onLogo} hidden /></label>
          <button className="nav" title="Saved data hatao" onClick={() => {
            if (!sure) { setSure(true); return }
            setDailyParts([]); setStatusParts([]); setDistParts([]); setSure(false)
          }}><Icon name="trash" /><span className="nav-label">{sure ? 'Pakka? Dobara dabao' : 'Saved data hatao'}</span></button>
        </div>
      </aside>
      <main className="content">
        <div hidden={view !== 'dash'}>
          <Dashboard dailyParts={dailyParts} distParts={distParts} onSample={() => { setDailyParts(dailySample()); setDistParts(distanceSample()) }} />
        </div>
        <div hidden={view !== 'daily'}><TripReport parts={dailyParts} setParts={setDailyParts} /></div>
        <div hidden={view !== 'status'}><StatusPivot parts={statusParts} setParts={setStatusParts} /></div>
        <div hidden={view !== 'distance'}><DistanceReport parts={distParts} setParts={setDistParts} /></div>
      </main>
    </div>
  )
}
