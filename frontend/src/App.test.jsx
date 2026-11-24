import { renderToString } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App'

// Tests run in Node without a DOM. The hash router only reads window.location.hash on the first
// render, so a small stub is enough. The account is still loading on the first render.
function renderAt(path) {
  vi.stubGlobal('window', { location: { hash: '#' + path } })
  return renderToString(<App />)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

test.each(['/', '/goal', '/drill', '/result', '/skill-card', '/resume-report', '/job-trial', '/nope'])(
  'route %s renders while the account loads',
  (path) => {
    expect(renderAt(path)).toContain('Loading')
  },
)
