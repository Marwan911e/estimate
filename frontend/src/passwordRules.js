// The same rules as the backend (AccountService.register).
export const RULES = [
  { label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { label: 'An uppercase letter', test: (p) => /\p{Lu}/u.test(p) },
  { label: 'A number', test: (p) => /\p{Nd}/u.test(p) },
  { label: 'A symbol', test: (p) => /[^\p{L}\p{N}]/u.test(p) },
]

export const RULES_ERROR = 'Your password does not meet all the rules below the password field.'

export const meetsRules = (password) => RULES.every((r) => r.test(password))

// The rules error is outdated as soon as the password meets them; every other error stays.
export const visibleError = (error, password) => (error === RULES_ERROR && meetsRules(password) ? null : error)
