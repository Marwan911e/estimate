import { expect, test } from 'vitest'
import { labelBox } from './sphereLabel.js'

// The tile of a hovered logo grows with its depth: from about 60px to about 90px.
test.each([60, 75, 90])('the name sits below a %ipx tile, clear of its border', (tile) => {
  const box = labelBox({ x: 300, y: 200 }, tile, 50)
  expect(box.top).toBeGreaterThanOrEqual(200 + tile / 2 + 6)
})

test('the name has a padded background centred under the logo', () => {
  const box = labelBox({ x: 300, y: 200 }, 80, 50)
  expect(box.left + box.width / 2).toBe(300)
  expect(box.width).toBeGreaterThan(50)
  expect(box.textY).toBe(box.top + box.height / 2)
})
