import { currentDrill } from './api/client.js'

// The unfinished Drill the user left with Save and exit, or null.
export const openDrill = () =>
  currentDrill()
    .then((d) => (d?.status === 'ACTIVE' ? d : null))
    .catch(() => null)

// A user has one open Drill: starting a new one ends it, so ask first. True when it is fine to start.
export async function mayReplaceOpenDrill() {
  const d = await openDrill()
  return !d || window.confirm(`You have an unfinished ${d.technology} Drill (${d.answered} of ${d.questionCount} answered). Starting a new Drill ends it.`)
}
