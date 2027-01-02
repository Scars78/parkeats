import { useState, useEffect } from 'react'
import { mergeLogs, toEntry, upgradeLogs } from './backup.js'

const KEY = 'parkeats_tracker_v1'

export function useTracker() {
  const [eaten, setEaten] = useState(() => {
    try {
      const raw = localStorage.getItem(KEY)
      return raw ? upgradeLogs(JSON.parse(raw)) : {}
    } catch {
      return {}
    }
  })

  // Persist every change
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(eaten))
    } catch (e) {
      console.warn('Could not save to localStorage', e)
    }
  }, [eaten])

  // With a visitId this edits that visit; without one it adds a new visit
  const saveVisit = (foodId, parkId, { rating, note, date }, visitId) => {
    const id = visitId || `v${Date.now()}`
    setEaten(prev => {
      const others = (prev[foodId]?.visits || []).filter((v) => v.id !== id)
      const old = prev[foodId]?.visits.find((v) => v.id === id)
      const visit = {
        id,
        rating,
        note,
        date: date || old?.date || new Date().toLocaleDateString('en-US', {
          month: 'short', day: 'numeric', year: 'numeric'
        })
      }
      return { ...prev, [foodId]: toEntry(parkId, [visit, ...others]) }
    })
  }

  // Removing the last visit removes the food from the tracker
  const removeVisit = (foodId, visitId) => {
    setEaten(prev => {
      const next = { ...prev }
      const entry = toEntry(prev[foodId].parkId, prev[foodId].visits.filter((v) => v.id !== visitId))
      if (entry) next[foodId] = entry
      else delete next[foodId]
      return next
    })
  }

  const restoreLogs = (incoming) => {
    setEaten(prev => mergeLogs(prev, incoming))
  }

  return { eaten, saveVisit, removeVisit, restoreLogs }
}
