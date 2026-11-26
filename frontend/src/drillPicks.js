// Technologies that start selected in New Drill (from the GitHub analysis). Kept for the tab only and
// used once. Blocked storage just means nothing is preselected.
const PICKS_KEY = 'estimate:drill-picks'

export function savePicks(names, storage) {
  try {
    ;(storage ?? sessionStorage).setItem(PICKS_KEY, JSON.stringify(names))
  } catch {
    // storage blocked
  }
}

// `first` (the technology picked on the landing page) leads; no name twice.
export function loadPicks(first, storage) {
  let saved = []
  try {
    const value = JSON.parse((storage ?? sessionStorage).getItem(PICKS_KEY))
    if (Array.isArray(value)) saved = value.filter((name) => typeof name === 'string')
  } catch {
    // storage blocked or unreadable
  }
  return [...new Set([...(first ? [first] : []), ...saved])]
}

export function clearPicks(storage) {
  try {
    ;(storage ?? sessionStorage).removeItem(PICKS_KEY)
  } catch {
    // storage blocked
  }
}
