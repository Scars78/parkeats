export function makeBackup(logs) {
  return JSON.stringify({ app: 'parkeats', version: 1, logs }, null, 2)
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
