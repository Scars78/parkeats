import { useEffect, useState } from 'react'
import { useTracker } from './useTracker.js'
import { useInstallPrompt } from './useInstallPrompt.js'
import { useFoodData } from './useFoodData.js'
import { PARKS_FALLBACK } from './data/fallback.js'
import { PARK_META, PARK_NAME_OVERRIDES } from './data/parkMeta.js'
import { makeBackup, readBackup, readWanted } from './backup.js'
import { useWishlist } from './useWishlist.js'
import './redesign.css'

// ─── CONFIG ────────────────────────────────────────────────────────────────
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbx-Pz_64Scdl5eeBkD97Eroz5aZGgsK_ossm8M8fWLtreaK8x4g9n8h3SBPl_Si5zjL/exec'

// ─── Division layout (park IDs only — names come from the sheet) ───────────
const DIVISIONS = ['AL East', 'AL Central', 'AL West', 'NL East', 'NL Central', 'NL West']
const DIVISION_IDS = {
  'AL East': ['yankees', 'redsox', 'bluejays', 'rays', 'orioles'],
  'AL Central': ['whitesox', 'guardians', 'tigers', 'royals', 'twins'],
  'AL West': ['astros', 'angels', 'athletics', 'mariners', 'rangers'],
  'NL East': ['braves', 'marlins', 'mets', 'phillies', 'nationals'],
  'NL Central': ['cubs', 'reds', 'brewers', 'pirates', 'cardinals'],
  'NL West': ['diamondbacks', 'rockies', 'dodgers', 'padres', 'giants'],
}

// Chips show in this order; any category found in the sheet but not listed here is added after.
const CATEGORY_ORDER = ['Classic', 'Seafood', 'Sandwiches', 'Sides', 'Snacks', 'Dessert', 'BBQ', 'Mexican', 'Pizza', 'Healthy', 'Asian', 'Burgers', 'Drinks', 'Gluten-Free']

const DEFAULT_META = { abbr: 'MLB', c1: '#1c2433', accent: '#FFC72C', ink: '#0B0F17' }
const catOf = (f) => (f.category || '').trim() || 'Other'
const metaFor = (id) => PARK_META[id] || DEFAULT_META
const teamVars = (id) => {
  const m = metaFor(id)
  return { '--c1': m.c1, '--accent': m.accent, '--ink': m.ink }
}
const parkName = (p) => (p && (PARK_NAME_OVERRIDES[p.id] || p.park)) || ''

function StarRating({ value, onChange, readonly = false }) {
  return (
    <div className={`stars ${readonly ? 'ro' : ''}`}>
      {[1, 2, 3, 4, 5].map((star) =>
        readonly ? (
          <span key={star} className={star <= value ? 'on' : ''}>★</span>
        ) : (
          <button key={star} type="button" className={star <= value ? 'on' : ''}
            aria-label={`${star} star${star > 1 ? 's' : ''}`} onClick={() => onChange(star)}>★</button>
        )
      )}
    </div>
  )
}

const YEAR = new Date().getFullYear()

// Blank counts as active. FALSE or "no" in the sheet hides an item from menus, not from the Tracker.
const isActive = (f) => !['false', 'no'].includes(String(f.active ?? '').trim().toLowerCase())

// Logs store dates as "Jun 1, 2026"; the date input needs "2026-06-01"
const toInputDate = (stored) => {
  const d = stored ? new Date(stored) : new Date()
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA')
}
const toStoredDate = (value) => {
  if (!value) return ''
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export default function App() {
  const [view, setView] = useState('browse')
  const [selectedPark, setSelectedPark] = useState(null)
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterNew, setFilterNew] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [parkSearch, setParkSearch] = useState('')
  const [pendingRating, setPendingRating] = useState(0)
  const [pendingNote, setPendingNote] = useState('')
  const [pendingDate, setPendingDate] = useState('')
  const [showLogModal, setShowLogModal] = useState(false)
  const [modalFood, setModalFood] = useState(null)
  useEffect(() => { if (selectedPark) window.scrollTo(0, 0) }, [selectedPark])

  const { eaten, saveVisit, removeVisit, restoreLogs } = useTracker()
  const { wanted, toggleWanted, restoreWanted } = useWishlist()
  const [backupMsg, setBackupMsg] = useState('')
  const { showBanner, install, dismiss } = useInstallPrompt()
  const { foodData: FOOD_DATA, parks: PARKS_LIVE, status: dataStatus } = useFoodData(SHEET_URL)

  const FOOD_DATA_ACTIVE = FOOD_DATA || {}
  const PARKS = PARKS_LIVE || PARKS_FALLBACK

  // Pass a visit to edit it; leave it out to add a new one
  const openModal = (food, parkId, visit) => {
    setModalFood({ ...food, parkId, visitId: visit?.id })
    setPendingRating(visit?.rating || 0)
    setPendingNote(visit?.note || '')
    setPendingDate(toInputDate(visit?.date))
    setShowLogModal(true)
  }

  const saveLog = () => {
    if (!modalFood) return
    saveVisit(modalFood.id, modalFood.parkId, { rating: pendingRating, note: pendingNote, date: toStoredDate(pendingDate) }, modalFood.visitId)
    setShowLogModal(false)
  }

  const exportLogs = () => {
    const url = URL.createObjectURL(new Blob([makeBackup(eaten, wanted)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `parkeats-backup-${new Date().toLocaleDateString('en-CA')}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setBackupMsg('Backup created. Check your downloads.')
  }

  const importLogs = async (e) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const incoming = readBackup(text)
      restoreWanted(readWanted(text))
      const added = Object.entries(incoming).reduce((sum, [id, e]) => sum + e.visits.filter((v) => !eaten[id]?.visits.some((m) => m.date === v.date)).length, 0)
      restoreLogs(incoming)
      setBackupMsg(`Added ${added} ${added === 1 ? 'visit' : 'visits'} from the backup, plus any Want to try items.`)
    } catch {
      setBackupMsg("That file isn't a ParkEats backup.")
    }
    input.value = ''
  }

  const allFoods = Object.entries(FOOD_DATA_ACTIVE).flatMap(([parkId, foods]) => foods.map((f) => ({ ...f, parkId })))
  const eatenList = Object.entries(eaten).map(([id, data]) => {
    const food = allFoods.find((f) => f.id === parseInt(id))
    const park = PARKS.find((p) => p.id === data.parkId)
    return food ? { ...food, ...data, park } : null
  }).filter(Boolean)

  // Logged foods drop off the list, and come back if the log is removed
  const wantedList = allFoods.filter((f) => wanted[f.id] && !eaten[f.id] && isActive(f))
  const wantedParks = PARKS.filter((p) => wantedList.some((f) => f.parkId === p.id))

  const parkFoods = selectedPark ? (FOOD_DATA_ACTIVE[selectedPark.id] || []).filter(isActive) : []
  const filtered = parkFoods.filter((f) =>
    (filterCategory === 'All' || catOf(f) === filterCategory) &&
    (!filterNew || f.isNew) &&
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  )
  const present = new Set(parkFoods.map(catOf))
  const categories = ['All', ...CATEGORY_ORDER.filter((c) => present.has(c)), ...[...present].filter((c) => !CATEGORY_ORDER.includes(c)).sort()]

  const totalEaten = Object.keys(eaten).length
  const ratings = Object.values(eaten).flatMap((e) => e.visits.map((v) => v.rating)).filter(Boolean)
  const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '—'
  const parksVisited = new Set(Object.values(eaten).map((e) => e.parkId)).size
  const newItemsTotal = allFoods.filter((f) => f.isNew && isActive(f)).length

  const q = parkSearch.toLowerCase()
  const filteredParks = PARKS.filter((p) => [p.team, parkName(p), p.city].some((s) => (s || '').toLowerCase().includes(q)))

  if (!FOOD_DATA) {
    return (
      <div className="pe-app loading">
        <div className="ball">⚾</div>
        <div>Loading ParkEats...</div>
      </div>
    )
  }

  const goBrowse = () => { setView('browse'); setSelectedPark(null) }

  return (
    <div className="pe-app" style={{ paddingBottom: showBanner ? 146 : 56 }}>
      <main>
        {view === 'browse' && !selectedPark && (
          <div className="page">
            <h1 className="title">Park<span>Eats</span></h1>
            <p className="sub">
              All 30 ballparks{newItemsTotal > 0 && <> · <b className="green">{newItemsTotal} new items for {YEAR}</b></>}
              {dataStatus === 'live' && <span className="status">● live</span>}
              {dataStatus === 'cached' && <span className="status">● cached</span>}
              {dataStatus === 'fallback' && <span className="status warn">● offline mode</span>}
            </p>
            <input className="search" placeholder="Search team, park, or city..." value={parkSearch}
              onChange={(e) => setParkSearch(e.target.value)} />
            {DIVISIONS.map((div) => {
              const divParks = filteredParks.filter((p) => DIVISION_IDS[div].includes(p.id))
              if (!divParks.length) return null
              return (
                <section key={div}>
                  <h2 className="divlabel">{div}</h2>
                  <div className="park-grid">
                    {divParks.map((park) => {
                      const foods = (FOOD_DATA_ACTIVE[park.id] || []).filter(isActive)
                      const tried = foods.filter((f) => eaten[f.id]).length
                      const newCount = foods.filter((f) => f.isNew).length
                      const m = metaFor(park.id)
                      return (
                        <button key={park.id} className="park-card" style={teamVars(park.id)}
                          onClick={() => { setSelectedPark(park); setFilterCategory('All'); setFilterNew(false); setSearchQuery('') }}>
                          <span className="abbr-bg">{m.abbr}</span>
                          <span className="stripe" />
                          {newCount > 0 && <span className="tag-new">{newCount} NEW</span>}
                          <span className="pill">{tried > 0 ? `${tried}/${foods.length} tried` : `${foods.length} eats`}</span>
                          <span className="card-text">
                            <span className="team">{park.team}</span>
                            <span className="park">{parkName(park)}</span>
                            <span className="city">{park.city}</span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        {view === 'browse' && selectedPark && (
          <div className="park-view" style={teamVars(selectedPark.id)}>
            <header className="park-header">
              <span className="abbr-bg">{metaFor(selectedPark.id).abbr}</span>
              <button className="back" onClick={() => setSelectedPark(null)} aria-label="Back to all parks">‹</button>
              <span className="pill">{parkFoods.filter((f) => eaten[f.id]).length} of {parkFoods.length} tried</span>
              <div className="card-text">
                <span className="team">{selectedPark.team}</span>
                <span className="park">{parkName(selectedPark)}</span>
                <span className="city">{selectedPark.city}</span>
                <span role="progressbar" aria-label="Menu items tried" aria-valuemin={0} aria-valuemax={parkFoods.length}
                  aria-valuenow={parkFoods.filter((f) => eaten[f.id]).length}
                  style={{ display: 'block', height: 8, marginTop: 10, borderRadius: 4, overflow: 'hidden', background: 'rgba(255,255,255,0.35)' }}>
                  <span style={{ display: 'block', height: '100%', background: 'var(--accent)',
                    width: `${parkFoods.length ? (parkFoods.filter((f) => eaten[f.id]).length / parkFoods.length) * 100 : 0}%` }} />
                </span>
              </div>
            </header>

            {parkFoods.some((f) => f.isNew) && (
              <p className="new-banner"><b>{parkFoods.filter((f) => f.isNew).length} new items</b> confirmed for the {YEAR} season</p>
            )}

            <div className="chips">
              {categories.map((cat) => (
                <button key={cat} className={`chip ${filterCategory === cat ? 'on' : ''}`} onClick={() => setFilterCategory(cat)}>{cat}</button>
              ))}
              {parkFoods.some((f) => f.isNew) && (
                <button className={`chip new ${filterNew ? 'on' : ''}`} onClick={() => setFilterNew((v) => !v)}>{YEAR} New</button>
              )}
            </div>
            <div className="pad">
              <input className="search" placeholder="Search this menu..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>

            {filtered.length === 0 ? (
              <p className="empty">No items match</p>
            ) : (
              <div className="items">
                {filtered.map((food) => {
                  const entry = eaten[food.id]
                  return (
                    <article key={food.id} className={`item ${food.isNew ? 'is-new' : ''}`}>
                      <div className="item-top">
                        <h3>{food.name}{food.isNew && <span className="new">NEW</span>}</h3>
                        <span className="price">{/^\d/.test(food.price) ? `$${food.price}` : food.price}</span>
                      </div>
                      <div className="meta">{catOf(food)} · {food.section}</div>
                      <p>{food.description}</p>
                      {entry?.rating > 0 && <StarRating value={entry.rating} readonly />}
                      <button className={`tried ${entry ? 'on' : ''}`} onClick={() => openModal(food, selectedPark.id)}>
                        {entry ? `Logged ✓ ${entry.visits.length > 1 ? `${entry.visits.length}× ` : ''}· Add visit` : 'Log this'}
                      </button>
                      {!entry && (
                        <button className={`tried ${wanted[food.id] ? 'on' : ''}`} style={{ marginLeft: 8 }} aria-pressed={!!wanted[food.id]} onClick={() => toggleWanted(food.id, selectedPark.id)}>
                          {wanted[food.id] ? '★ Want to try' : '☆ Want to try'}
                        </button>
                      )}
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {view === 'tracker' && (
          <div className="page">
            <h1 className="title">My tracker</h1>
            <p className="sub">Everything you have tried across all 30 ballparks</p>
            <div className="stats">
              <div><strong>{totalEaten}</strong><span>Items tried</span></div>
              <div><strong>{parksVisited}<small style={{ fontSize: '0.5em' }}> of {PARKS.length}</small></strong><span>Parks visited</span></div>
              <div><strong>{avgRating}</strong><span>Avg rating</span></div>
            </div>
            {eatenList.length === 0 ? (
              <p className="empty">Nothing logged yet. Open a ballpark and tap "Log this."</p>
            ) : (
              eatenList.map((item) => (
                <div key={item.id} className="log-row" style={teamVars(item.parkId)}>
                  <span className="tile">{metaFor(item.parkId).abbr}</span>
                  <div className="log-body">
                    <strong>{item.name}{item.season && (
                      <span style={{ marginLeft: 8, padding: '1px 8px', border: '1px solid var(--line)', borderRadius: 999, fontSize: 12, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{item.season}</span>
                    )}</strong>
                    <small>{parkName(item.park)}</small>
                    {item.visits.map((visit) => (
                      <div key={visit.id} style={{ borderTop: '1px solid var(--line)', marginTop: 8, paddingTop: 8 }}>
                        <small>{visit.date}</small>
                        {visit.rating > 0 && <div><StarRating value={visit.rating} readonly /></div>}
                        {visit.note && <div><em>"{visit.note}"</em></div>}
                        <div className="log-actions" style={{ flexDirection: 'row', marginTop: 6 }}>
                          <button onClick={() => { const food = allFoods.find((f) => f.id === item.id); if (food) openModal(food, item.parkId, visit) }}>Edit</button>
                          <button className="danger" onClick={() => removeVisit(item.id, visit.id)}>Remove</button>
                        </div>
                      </div>
                    ))}
                    <button className="chip" style={{ alignSelf: 'flex-start', marginTop: 8 }} onClick={() => { const food = allFoods.find((f) => f.id === item.id); if (food) openModal(food, item.parkId) }}>+ Add visit</button>
                  </div>
                </div>
              ))
            )}

            <h2 className="divlabel">Want to try</h2>
            {wantedList.length === 0 && <p className="sub">Tap "☆ Want to try" on a food to save it here.</p>}
            {wantedParks.map((park) => (
              <div key={park.id}>
                <p className="sub">{parkName(park)}</p>
                {wantedList.filter((f) => f.parkId === park.id).map((food) => (
                  <div key={food.id} className="log-row" style={teamVars(park.id)}>
                    <span className="tile">{metaFor(park.id).abbr}</span>
                    <div className="log-body">
                      <strong>{food.name}</strong>
                      <small>{food.section}</small>
                    </div>
                    <div className="log-actions">
                      <button onClick={() => openModal(food, park.id)}>Log</button>
                      <button className="danger" onClick={() => toggleWanted(food.id, park.id)}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {parksVisited > 0 && (
              <>
                <h2 className="divlabel">Parks visited</h2>
                {PARKS.filter((p) => Object.values(eaten).some((e) => e.parkId === p.id)).map((park) => {
                  const count = Object.values(eaten).filter((e) => e.parkId === park.id).length
                  return (
                    <div key={park.id} className="log-row" style={teamVars(park.id)}>
                      <span className="tile">{metaFor(park.id).abbr}</span>
                      <div className="log-body">
                        <strong>{parkName(park)}</strong>
                        <small>{count} {count === 1 ? 'item' : 'items'} tried</small>
                      </div>
                    </div>
                  )
                })}
              </>
            )}

            <h2 className="divlabel">Backup</h2>
            <div className="chips">
              <button className="chip" onClick={exportLogs} disabled={totalEaten === 0 && Object.keys(wanted).length === 0}>Export logs</button>
              <label className="chip" style={{ display: 'inline-flex', alignItems: 'center', cursor: 'pointer' }}>
                Import logs
                <input type="file" accept=".json,application/json" onChange={importLogs} hidden />
              </label>
            </div>
            {backupMsg && <p className="sub" role="status">{backupMsg}</p>}
          </div>
        )}
      </main>

      {showLogModal && modalFood && (
        <div className="modal" onClick={() => setShowLogModal(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <h3>{modalFood.name}</h3>
            <small>{parkName(PARKS.find((p) => p.id === modalFood.parkId))}</small>
            <label>Date tried</label>
            <input type="date" value={pendingDate} max={toInputDate()} onChange={(e) => setPendingDate(e.target.value)} style={{ display: 'block', boxSizing: 'border-box', width: '100%', minHeight: 44, fontSize: 16, padding: '0 12px', border: '1px solid var(--line)', borderRadius: 10, background: 'var(--surface)', color: 'inherit' }} />
            <label>Your rating</label>
            <StarRating value={pendingRating} onChange={setPendingRating} />
            <label>Notes (optional)</label>
            <textarea rows={3} placeholder="What did you think? Any tips?" value={pendingNote} onChange={(e) => setPendingNote(e.target.value)} onFocus={(e) => e.target.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
            <button className="save" onClick={saveLog}>Save to tracker</button>
            <button className="cancel" onClick={() => setShowLogModal(false)}>Cancel</button>
          </div>
        </div>
      )}

      <nav className="tabbar">
        <button className={view === 'browse' ? 'on' : ''} onClick={goBrowse}>Parks</button>
        <button className={view === 'tracker' ? 'on' : ''} onClick={() => setView('tracker')}>
          Tracker{totalEaten > 0 ? ` (${totalEaten})` : ''}
        </button>
      </nav>

      {showBanner && (
        <div className="install-banner">
          <div className="install-banner-text">
            <strong>Add ParkEats to your home screen</strong>
            Works offline · No app store needed
          </div>
          <button className="install-btn" onClick={install}>Install</button>
          <button className="dismiss-btn" onClick={dismiss}>×</button>
        </div>
      )}
    </div>
  )
}
