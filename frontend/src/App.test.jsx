import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'

// Tests run in Node without a DOM. The hash router only reads window.location.hash
// on the first render, so a small stub is enough to render each screen.
function renderAt(path) {
  vi.stubGlobal('window', { location: { hash: '#' + path } })
  return renderToString(<App />)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test.each([
  ['/', 'Create your account'],
  ['/welcome', 'estimate'],
  ['/goal', 'estimate'],
  ['/drill', 'estimate'],
  ['/result', 'estimate'],
  ['/skill-card', 'estimate'],
  ['/resume-report', 'estimate'],
  ['/job-trial', 'estimate'],
  ['/interview', 'Start interview'],
])('route %s renders', (path, text) => {
  expect(renderAt(path)).toContain(text)
})

test('an unknown route falls back to sign up', () => {
  expect(renderAt('/does-not-exist')).toContain('Create your account')
})
