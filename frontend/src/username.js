// The same rule as the backend (AccountService.register): 3 to 40 characters, letters, digits, . _ -
// The backend ignores case, so upper case is allowed here. An email address is not a valid username (it has
// an @), so anything typed or pasted is cleaned while the user types, with a visible reason, instead of a
// rejection after the form is sent.
const NOT_ALLOWED = /[^A-Za-z0-9._-]/g

export const USERNAME_RULE = 'letters, digits, . _ - (3 to 40 characters)'

/** Returns the cleaned value and, when something was removed, a short explanation for the user. */
export function cleanUsername(value) {
  if (value.includes('@')) {
    const local = value.slice(0, value.indexOf('@')).replace(NOT_ALLOWED, '')
    return { value: local, hint: `A username cannot be an email address, so we kept the part before the @. Use ${USERNAME_RULE}.` }
  }
  const cleaned = value.replace(NOT_ALLOWED, '')
  if (cleaned === value) return { value, hint: null }
  return { value: cleaned, hint: `A username can only use ${USERNAME_RULE}.` }
}
