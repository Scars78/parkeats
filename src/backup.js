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
    logs[id] = {
      parkId: e.parkId,
      rating: Number(e.rating) || 0,
      note: String(e.note || ''),
      date: String(e.date || ''),
    }
  }
  return logs
}

// Adds logs from a backup. Anything already on this device is left as it is.
export function mergeLogs(current, incoming) {
  return { ...incoming, ...current }
}
