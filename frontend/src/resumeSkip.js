// "Not familiar with this" replaces the answer with an empty one, so a typed answer needs a yes first.
export const maySkip = (draft, ask) => !draft.trim() || ask('Skip this question and delete the answer you typed?')
