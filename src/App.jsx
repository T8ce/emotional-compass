import { useEffect, useMemo, useState } from 'react'
import { auth, entries as entriesApi, settings as settingsApi } from './db'
import { AREAS, QUICK, SHIFT_OPTIONS, VALENCE, analyzeEntry } from './analyze'
import { STATES } from './emotions'

const DAY = 86400000
const tally = (list, key) => {
  const m = {}
  list.forEach((e) => { if (e[key]) m[e[key]] = (m[e[key]] || 0) + 1 })
  return Object.entries(m).sort((a, b) => b[1] - a[1])
}
const fmt = (iso) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

function Bars({ data, max = 5 }) {
  const rows = data.slice(0, max)
  const top = rows[0]?.[1] || 1
  if (!rows.length) return <p className="muted">No data yet.</p>
  return rows.map(([k, v]) => (
    <div className="bar" key={k}>
      <span>{k}</span>
      <div className="track"><div className="fill" style={{ width: `${(v / top) * 100}%` }} /></div>
      <b>{v}</b>
    </div>
  ))
}

function insights(list, prev, label) {
  if (!list.length) return ['Check in a few times to unlock insights.']
  const out = []
  const [emo] = tally(list, 'emotion')[0]
  const area = tally(list.filter((e) => e.emotion === emo), 'life_area').filter(([a]) => a !== 'Other')[0]
  if (area) out.push(`${emo} is most commonly associated with ${area[0]}.`)
  const val = (e) => VALENCE[e.category] || 'neutral'
  const pos = list.filter((e) => val(e) === 'pos').length
  const neg = list.filter((e) => val(e) === 'neg').length
  if (pos || neg) out.push(pos >= neg ? `You reported more positive than difficult emotions ${label}.` : `${label[0].toUpperCase() + label.slice(1)} had more difficult emotions. Small actions count.`)
  const joy = list.filter((e) => e.category === 'Joy').length, sad = list.filter((e) => e.category === 'Sadness').length
  if (joy > sad) out.push(`You reported more joy than sadness ${label}.`)
  const gr = list.filter((e) => e.emotion === 'Gratitude')
  if (gr.length) { const a = tally(gr, 'life_area')[0]; if (a) out.push(`Gratitude appears most often around ${a[0].toLowerCase()}.`) }
  if (prev.length) {
    const r = (l) => { const p = l.filter((e) => val(e) === 'pos').length, n = l.filter((e) => val(e) === 'neg').length; return p + n ? p / (p + n) : 0 }
    const diff = r(list) - r(prev)
    if (Math.abs(diff) > 0.05) out.push(diff > 0 ? 'Your share of positive emotions is up from the previous period.' : 'Your share of positive emotions dipped from the previous period. Be gentle with yourself.')
  }
  return out
}

function Auth() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [mode, setMode] = useState('in'), [msg, setMsg] = useState('')
  async function go(e) {
    e.preventDefault(); setMsg('')
    const { error } = mode === 'in' ? await auth.signIn(email, pw) : await auth.signUp(email, pw)
    if (error) setMsg(error.message)
    else if (mode === 'up') setMsg('Account created. If nothing happens, check your email to confirm, then sign in.')
  }
  return (
    <div className="page center">
      <h1>🧭 Emotional Compass</h1>
      <p className="muted">A 60-second daily check-in.</p>
      <form onSubmit={go} className="card">
        <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input type="password" placeholder="Password (6+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} minLength={6} required />
        <button className="btn primary">{mode === 'in' ? 'Sign in' : 'Create account'}</button>
        {msg && <p className="muted">{msg}</p>}
        <button type="button" className="link" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'New here? Create account' : 'Have an account? Sign in'}
        </button>
      </form>
    </div>
  )
}

function CheckIn({ preset, onSave }) {
  const [text, setText] = useState(''), [pick, setPick] = useState(preset || ''), [res, setRes] = useState(null)
  const [thinking, setThinking] = useState(false), [area, setArea] = useState('Other'), [busy, setBusy] = useState(false), [listening, setListening] = useState(false), [done, setDone] = useState(false)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition
  useEffect(() => { if (preset) setPick(preset) }, [preset])

  function listen() {
    const r = new SR(); r.lang = 'en-US'
    r.onresult = (e) => setText((t) => (t + ' ' + e.results[0][0].transcript).trim())
    r.onend = () => setListening(false)
    setListening(true); r.start()
  }
  async function run() { setThinking(true); const r = await analyzeEntry(text, pick); setRes(r); setArea(r.area); setThinking(false) }
  async function save() {
    setBusy(true)
    await onSave({ emotion_no: res.emotion_no, input_label: res.inputLabel, analysis_source: res.source, emotion: res.emotion, category: res.category, state: res.state, trigger: res.trigger, notes: text, life_area: area })
    setRes(null); setText(''); setPick(''); setBusy(false); setDone(true); setTimeout(() => setDone(false), 2500)
  }

  if (res) return (
    <div className="card">
      <h2>{res.symbol} {res.emotion === 'Unclear' && res.inputLabel ? res.inputLabel : res.emotion}</h2>
      <div className="tags">{res.category && <span className="tag">{res.category}</span>}<span className="tag">{STATES[res.state].label}</span></div>
      <p>{res.explain}</p>
      <p className="muted">Approach: {STATES[res.state].approach}</p>
      {res.trigger && <p className="muted">Possible trigger: {res.trigger}</p>}
      <div className="action"><b>Try this (2 min)</b><p>{res.action}</p></div>
      <p className="label">Life area</p>
      <div className="chips">{AREAS.map((a) => <button key={a} className={'chip' + (a === area ? ' on' : '')} onClick={() => setArea(a)}>{a}</button>)}</div>
      <button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save entry'}</button>
      <button className="link" onClick={() => setRes(null)}>Back</button>
    </div>
  )

  return (
    <div className="card">
      <h2>How are you feeling right now?</h2>
      <div className="chips">{QUICK.map((q) => <button key={q} className={'chip' + (q === pick ? ' on' : '')} onClick={() => setPick(q === pick ? '' : q)}>{q}</button>)}</div>
      <textarea rows={3} placeholder="Type a few words (optional)" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        {SR && <button className={'btn' + (listening ? ' on' : '')} onClick={listen}>🎤 {listening ? 'Listening…' : 'Voice'}</button>}
        <button className="btn primary" disabled={thinking || (!text.trim() && !pick)} onClick={run}>{thinking ? 'Reading…' : 'Get insight'}</button>
      </div>
      {done && <p className="ok">Saved ✓</p>}
    </div>
  )
}

function Dashboard({ all }) {
  const [range, setRange] = useState('week')
  const days = { today: 1, week: 7, month: 30 }[range]
  const now = Date.now()
  const list = all.filter((e) => now - new Date(e.created_at) < days * DAY)
  const prev = all.filter((e) => { const a = now - new Date(e.created_at); return a >= days * DAY && a < 2 * days * DAY })
  const label = { today: 'today', week: 'this week', month: 'this month' }[range]
  const perDay = useMemo(() => {
    const n = Math.min(days === 1 ? 1 : days, 14), out = []
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now - i * DAY).toDateString()
      const day = list.filter((e) => new Date(e.created_at).toDateString() === d)
      const val = (e) => VALENCE[e.category] || 'neutral'
      out.push({ d: new Date(now - i * DAY).toLocaleDateString([], { weekday: 'narrow' }), pos: day.filter((e) => val(e) === 'pos').length, neg: day.filter((e) => val(e) === 'neg').length, neu: day.filter((e) => val(e) === 'neutral').length })
    }
    return out
  }, [list.length, range])
  const maxDay = Math.max(1, ...perDay.map((x) => x.pos + x.neg + x.neu))
  return (
    <>
      <div className="seg">{['today', 'week', 'month'].map((r) => <button key={r} className={r === range ? 'on' : ''} onClick={() => setRange(r)}>{r[0].toUpperCase() + r.slice(1)}</button>)}</div>
      <div className="card"><h3>Insights</h3>{insights(list, prev, label).map((t, i) => <p key={i}>{t}</p>)}</div>
      <div className="card"><h3>Top emotions</h3><Bars data={tally(list, 'emotion')} /></div>
      <div className="card"><h3>Categories</h3><Bars data={tally(list, 'category')} /></div>
      <div className="card"><h3>States</h3><Bars data={tally(list, 'state').map(([k, v]) => [STATES[k]?.label || k, v])} /></div>
      <div className="card"><h3>Life areas</h3><Bars data={tally(list, 'life_area')} /></div>
      <div className="card"><h3>Timeline</h3>
        <div className="cols">{perDay.map((x, i) => (
          <div key={i} className="col"><div className="stack" style={{ height: `${((x.pos + x.neg + x.neu) / maxDay) * 100}%` }}>
            <i className="neg" style={{ flex: x.neg }} /><i className="neu" style={{ flex: x.neu }} /><i className="pos" style={{ flex: x.pos }} /></div><small>{x.d}</small></div>
        ))}</div>
        <p className="muted">Green = Joy/Love/Trust, orange = difficult, grey = Surprise/Anticipation</p>
        {list.slice(0, 8).map((e) => <div className="entry" key={e.id}><b>{e.emotion}</b> <span className="muted">· {e.life_area} · {fmt(e.created_at)}</span>{e.notes && <p>{e.notes}</p>}</div>)}
      </div>
    </>
  )
}

function Settings({ s, onSave, onSignOut, theme, setTheme }) {
  const [v, setV] = useState({ shift_start: '', shift_end: '', reminder_freq: 'normal', ...s })
  const [saved, setSaved] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  async function save() {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission()
    await onSave(v); setSaved(true); setTimeout(() => setSaved(false), 2000)
  }
  return (
    <div className="card">
      <h2>Settings</h2>
      <p className="label">Work shift (optional)</p>
      <div className="row"><input type="time" value={v.shift_start || ''} onChange={set('shift_start')} /><input type="time" value={v.shift_end || ''} onChange={set('shift_end')} /></div>
      <p className="label">Reminder frequency</p>
      <select value={v.reminder_freq} onChange={set('reminder_freq')}>
        <option value="off">Off</option><option value="low">Low (every ~2 days)</option><option value="normal">Normal (daily)</option><option value="high">High (twice a day)</option>
      </select>
      <button className="btn primary" onClick={save}>{saved ? 'Saved ✓' : 'Save settings'}</button>
      <button className="btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀️ Light mode' : '🌙 Dark mode'}</button>
      <button className="link" onClick={onSignOut}>Sign out</button>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined), [tab, setTab] = useState('check'), [all, setAll] = useState([]), [cfg, setCfg] = useState({})
  const [preset, setPreset] = useState(''), [banner, setBanner] = useState(null)
  const [theme, setTheme] = useState(() => localStorage.getItem('ec-theme') || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))

  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('ec-theme', theme) }, [theme])
  useEffect(() => { auth.session().then(setSession); const { data } = auth.onChange(setSession); return () => data.subscription.unsubscribe() }, [])

  const load = async () => {
    const { data } = await entriesApi.since(new Date(Date.now() - 62 * DAY).toISOString()); setAll(data || [])
  }
  useEffect(() => { if (session) { load(); settingsApi.get().then(({ data }) => setCfg(data || {})) } }, [session?.user?.id])

  // Gentle in-app reminders: shift-end prompt, then "haven't checked in" nudge. Max one banner at a time.
  useEffect(() => {
    if (!session) return
    const check = () => {
      const now = new Date(), mins = now.getHours() * 60 + now.getMinutes()
      if (cfg.shift_end) {
        const [h, m] = cfg.shift_end.split(':').map(Number)
        const left = (h * 60 + m - mins + 1440) % 1440
        if (left <= 60 && sessionStorage.getItem('ec-shift') !== now.toDateString()) { setBanner('shift'); return }
      }
      const gap = { off: Infinity, low: 2 * DAY, normal: DAY, high: DAY / 2 }[cfg.reminder_freq || 'normal']
      const last = all[0] ? Date.now() - new Date(all[0].created_at) : Infinity
      if (last > gap && gap !== Infinity && sessionStorage.getItem('ec-nudge') !== now.toDateString()) setBanner('nudge')
    }
    check(); const t = setInterval(check, 60000); return () => clearInterval(t)
  }, [session, cfg, all])

  useEffect(() => {
    if (banner && 'Notification' in window && Notification.permission === 'granted' && document.hidden)
      new Notification('Emotional Compass', { body: banner === 'shift' ? 'Before you wrap up your shift, how are you feeling today?' : 'Quick emotional check-in?' })
  }, [banner])

  const dismiss = () => { sessionStorage.setItem(banner === 'shift' ? 'ec-shift' : 'ec-nudge', new Date().toDateString()); setBanner(null) }
  const start = (opt) => { setPreset(opt === 'Other' ? '' : opt); setTab('check'); dismiss() }

  if (session === undefined) return <div className="page center"><p className="muted">Loading…</p></div>
  if (!session) return <Auth />

  return (
    <div className="page">
      <header><h1>🧭 Emotional Compass</h1></header>
      {banner && (
        <div className="card banner">
          <p>{banner === 'shift' ? 'Before you wrap up your shift, how are you feeling today?' : 'Quick emotional check-in? You haven’t checked in recently.'}</p>
          {banner === 'shift' && <div className="chips">{SHIFT_OPTIONS.map((o) => <button key={o} className="chip" onClick={() => start(o)}>{o}</button>)}</div>}
          {banner === 'nudge' && <button className="btn primary" onClick={() => start('')}>Check in</button>}
          <button className="link" onClick={dismiss}>Not now</button>
        </div>
      )}
      {tab === 'check' && <CheckIn preset={preset} onSave={async (e) => { await entriesApi.add(e); await load() }} />}
      {tab === 'dash' && <Dashboard all={all} />}
      {tab === 'settings' && <Settings s={cfg} theme={theme} setTheme={setTheme} onSignOut={auth.signOut}
        onSave={async (v) => { const row = { ...v, user_id: session.user.id }; await settingsApi.save(row); setCfg(row) }} />}
      <nav>
        <button className={tab === 'check' ? 'on' : ''} onClick={() => setTab('check')}>✏️<small>Check in</small></button>
        <button className={tab === 'dash' ? 'on' : ''} onClick={() => setTab('dash')}>📊<small>Trends</small></button>
        <button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>⚙️<small>Settings</small></button>
      </nav>
    </div>
  )
}
