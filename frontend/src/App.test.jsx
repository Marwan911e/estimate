import { renderToString } from 'react-dom/server'
import { expect, test } from 'vitest'
import App from './App'

test('App renders the start page', () => {
  expect(renderToString(<App />)).toContain('Get started')
})
