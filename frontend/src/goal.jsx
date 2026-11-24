import { createContext, useContext, useState } from 'react'

// The Goal chosen on the Goal page is shown again during the Drill.
const GoalContext = createContext(null)

export function GoalProvider({ children }) {
  const [goal, setGoal] = useState({ role: 'Frontend', level: 'Mid-level', techs: ['React'] })
  return <GoalContext.Provider value={{ goal, setGoal }}>{children}</GoalContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- context hook lives next to its provider
export function useGoal() {
  return useContext(GoalContext)
}
