import { useState, useEffect } from 'react'

const KEY = 'parkeats_wishlist_v1'

// Foods starred to try, saved on this device as { foodId: parkId }
export function useWishlist() {
  const [wanted, setWanted] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
  })

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(wanted)) } catch {}
  }, [wanted])

  const toggleWanted = (foodId, parkId) => {
    setWanted((prev) => {
      const next = { ...prev }
      if (next[foodId]) delete next[foodId]
      else next[foodId] = parkId
      return next
    })
  }

  const restoreWanted = (incoming) => setWanted((prev) => ({ ...incoming, ...prev }))

  return { wanted, toggleWanted, restoreWanted }
}
