// The Skill Card chart is a pentagon of the user's strongest five assessed technologies.
// Fewer than five assessed: the remaining axes stay empty (no label, no value).

// Backend levels on the chart's four rings (Beginner .. Senior). "+" sits halfway to the next step.
export const RING = { Beginner: 1, Junior: 2, 'Junior+': 2.5, 'Mid-level': 3, 'Mid-level+': 3.5, Senior: 4 }
export const AXES = 5

// Chart labels sit outside the chart; long custom names are clipped there (the list shows them in full).
export const clip = (t) => (t.length > 18 ? `${t.slice(0, 17).trimEnd()}…` : t)

// skills: [{ technology, level, drills }] as the backend sends them. Strongest first; ties: more Drills, then name.
export function strongestAxes(skills) {
  const top = skills
    .filter((s) => RING[s.level])
    .sort((a, b) => RING[b.level] - RING[a.level] || (b.drills ?? 0) - (a.drills ?? 0) || a.technology.localeCompare(b.technology))
    .slice(0, AXES)
    .map((s) => ({ name: s.technology, short: clip(s.technology), level: RING[s.level], label: s.level }))
  return [...top, ...Array.from({ length: AXES - top.length }, () => ({ name: '', short: '', level: 0 }))]
}
