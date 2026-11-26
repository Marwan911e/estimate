import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import PasswordInput from './PasswordInput'

// Tests run in Node without a DOM, so only the first render is checked here; the click is checked in the browser.
test('starts hidden, with a button to show the password', () => {
  const html = renderToString(<PasswordInput id="pw" value="secret" onChange={() => {}} />)
  expect(html).toContain('type="password"')
  expect(html).toContain('aria-label="Show password"')
  expect(html).toContain('aria-pressed="false"')
  expect(html).toContain('aria-controls="pw"')
})

test('passes field attributes through to the input', () => {
  const html = renderToString(<PasswordInput id="pw" value="" onChange={() => {}} autoComplete="new-password" required />)
  expect(html).toContain('id="pw"')
  expect(html).toMatch(/autocomplete="new-password"/i)
  expect(html).toContain('required')
})
