// The technologies still waiting after the current Drill (PDR-005): New Drill starts the first and
// queues the rest; Result starts the next. Kept in sessionStorage, so it is lost with the tab (E15).
// Storage may be blocked or hold anything: then the queue is simply empty.
export const QUEUE_KEY = 'estimate:drill-queue'

export function readQueue() {
  try {
    const list = JSON.parse(sessionStorage.getItem(QUEUE_KEY))
    return Array.isArray(list) ? list.filter((t) => typeof t === 'string') : []
  } catch {
    return []
  }
}

export function saveQueue(list) {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(list))
  } catch {
    // no storage: nothing more is queued
  }
}
