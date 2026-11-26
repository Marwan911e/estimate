import { useEffect, useRef } from 'react'

// Falling code glyphs behind the landing page. Glyphs near the pointer light up
// and move away from it. A click sends a ripple through the rain.
// Colors come from the theme tokens, so it works in light and dark mode.
const GLYPHS = '{}[]()<>=/;:+*.#$01λ→⌘'.split('')
const WORDS = ['const', 'await', 'React', 'SELECT', 'git', 'docker', 'fn', 'map', 'null', 'try', 'λ', 'import']
const CELL = 18
const RADIUS = 150

export default function CodeRain() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: -9999, y: -9999 }
    const ripples = []
    let cols = []
    let w = 0
    let h = 0
    let raf = 0
    let colors = {}

    const readColors = () => {
      const s = getComputedStyle(document.documentElement)
      colors = {
        dim: s.getPropertyValue('--line-strong').trim() || '#3a404b',
        mid: s.getPropertyValue('--accent').trim() || '#3557e8',
        hot: s.getPropertyValue('--accent-text').trim() || '#93a8ff',
      }
    }

    const newColumn = (x) => {
      const word = Math.random() < 0.25 ? WORDS[(Math.random() * WORDS.length) | 0] : null
      return {
        x,
        y: Math.random() * -h,
        speed: 0.6 + Math.random() * 1.6,
        len: 6 + ((Math.random() * 16) | 0),
        chars: Array.from({ length: 24 }, (_, i) => (word ? word[i % word.length] : GLYPHS[(Math.random() * GLYPHS.length) | 0])),
      }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth
      h = canvas.clientHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.font = `500 ${CELL - 4}px 'JetBrains Mono', ui-monospace, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      cols = Array.from({ length: Math.ceil(w / CELL) }, (_, i) => newColumn(i * CELL + CELL / 2))
      readColors()
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const now = performance.now()
      for (const c of cols) {
        if (!reduce) c.y += c.speed
        if (c.y - c.len * CELL > h) Object.assign(c, newColumn(c.x), { y: -CELL * 2 })
        if (Math.random() < 0.02) c.chars[(Math.random() * c.chars.length) | 0] = GLYPHS[(Math.random() * GLYPHS.length) | 0]

        for (let i = 0; i < c.len; i++) {
          let x = c.x
          let y = c.y - i * CELL
          if (y < -CELL || y > h + CELL) continue

          // Pointer: push the glyph away and light it up.
          const dx = x - pointer.x
          const dy = y - pointer.y
          const d = Math.hypot(dx, dy)
          let heat = 0
          if (d < RADIUS) {
            heat = 1 - d / RADIUS
            x += (dx / (d || 1)) * heat * 22
            y += (dy / (d || 1)) * heat * 22
          }
          // Ripples from clicks.
          for (const r of ripples) {
            const ring = Math.abs(Math.hypot(c.x - r.x, c.y - i * CELL - r.y) - (now - r.t) * 0.6)
            if (ring < 30) heat = Math.max(heat, (1 - ring / 30) * (1 - (now - r.t) / 1400))
          }

          const head = i === 0
          ctx.globalAlpha = Math.min(1, (1 - i / c.len) * 0.55 + heat)
          ctx.fillStyle = heat > 0.35 || head ? colors.hot : heat > 0.1 ? colors.mid : colors.dim
          ctx.fillText(c.chars[i % c.chars.length], x, y)
        }
      }
      ctx.globalAlpha = 1
      while (ripples.length && now - ripples[0].t > 1400) ripples.shift()
      raf = requestAnimationFrame(draw)
    }

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect()
      pointer.x = e.clientX - r.left
      pointer.y = e.clientY - r.top
    }
    const onLeave = () => {
      pointer.x = pointer.y = -9999
    }
    const onDown = (e) => {
      if (e.target.closest('input, button, a, label, form')) return
      onMove(e)
      ripples.push({ x: pointer.x, y: pointer.y, t: performance.now() })
    }
    // The theme toggle changes data-theme on <html>; re-read the colors then.
    const themeObserver = new MutationObserver(readColors)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    resize()
    draw()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={ref} className="code-rain" aria-hidden="true" />
}
