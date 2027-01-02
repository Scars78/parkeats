export function makeBackup(logs, wanted = {}) {
  return JSON.stringify({ app: 'parkeats', version: 1, logs, wanted }, null, 2)
}

// Older backups have no "Want to try" list, which reads as empty
export function readWanted(text) {
  const wanted = JSON.parse(text)?.wanted || {}
  return Object.fromEntries(Object.entries(wanted).filter(([id, parkId]) => /^\d+$/.test(id) && typeof parkId === 'string'))
}

export function readBackup(text) {
  const data = JSON.parse(text)
  if (data?.app !== 'parkeats' || !data.logs || typeof data.logs !== 'object') {
    throw new Error('Not a ParkEats backup')
  }
  const logs = {}
  for (const [id, e] of Object.entries(data.logs)) {
    if (!/^\d+$/.test(id) || typeof e?.parkId !== 'string') continue
    const entry = toEntry(e.parkId, (Array.isArray(e.visits) ? e.visits : [e]).map(cleanVisit))
    if (entry) logs[id] = entry
  }
  return logs
}

const cleanVisit = (v, i) => ({
  id: String(v?.id || `v${i}`),
  rating: Number(v?.rating) || 0,
  note: String(v?.note || ''),
  date: String(v?.date || ''),
})

// One food's log. The newest visit is copied to the top level for lists and stats.
export function toEntry(parkId, visits) {
  if (!visits.length) return null
  const sorted = [...visits].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))
  const { rating, note, date } = sorted[0]
  return { parkId, rating, note, date, visits: sorted }
}

// Logs saved before visit history hold a single visit
export function upgradeLogs(logs) {
  return Object.fromEntries(Object.entries(logs).map(([id, e]) => [
    id, e.visits ? e : toEntry(e.parkId, [cleanVisit(e, 0)]),
  ]))
}

// Adds foods and visit dates missing from this device. Existing visits are left as they are.
export function mergeLogs(current, incoming) {
  const merged = { ...current }
  for (const [id, entry] of Object.entries(incoming)) {
    const mine = merged[id]
    if (!mine) { merged[id] = entry; continue }
    const dates = new Set(mine.visits.map((v) => v.date))
    const extra = entry.visits.filter((v) => !dates.has(v.date))
      .map((v, i) => ({ ...v, id: `${v.id}-import-${Date.now()}-${i}` }))
    merged[id] = toEntry(mine.parkId, [...mine.visits, ...extra])
  }
  return merged
}
