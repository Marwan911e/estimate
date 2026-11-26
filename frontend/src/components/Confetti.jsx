import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const SHOWN_KEY = 'estimate:confetti' // ids of the results that already had their confetti
const MAX_IDS = 200
const TOKENS = ['--accent', '--accent-weak', '--goal', '--goal-soft-line', '--ok-text']

const shownIds = () => JSON.parse(localStorage.getItem(SHOWN_KEY)) ?? []

// True once per id: not with reduced motion, and not when storage is blocked (so it cannot repeat).
function firstTime(id) {
  if (!id || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return !shownIds().includes(id)
  } catch {
    return false
  }
}

// A one-off confetti burst over the whole page for a finished result, `id`. `big` when the result is at or
// above the Goal. Draws on a pointer-events-none canvas for about 2 s, then removes itself.
export default function Confetti({ id, big = false }) {
  const ref = useRef(null)
  const [on, setOn] = useState(() => firstTime(id))

  useEffect(() => {
    const canvas = ref.current
    if (!on || !canvas) return
    try {
      localStorage.setItem(SHOWN_KEY, JSON.stringify([...shownIds().filter((s) => s !== id), id].slice(-MAX_IDS)))
    } catch {
      // storage blocked: skip it, or it would fire on every visit
      const frame = requestAnimationFrame(() => setOn(false))
      return () => cancelAnimationFrame(frame)
    }

    const style = getComputedStyle(document.documentElement)
    const colors = TOKENS.map((t) => style.getPropertyValue(t).trim()).filter(Boolean)
    const dpr = window.devicePixelRatio || 1
    const w = window.innerWidth
    const h = window.innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)

    const duration = big ? 2400 : 1700
    const count = Math.round((big ? 170 : 90) * Math.min(1, w / 900 + 0.35))
    const speed = Math.max(h, 500) * (big ? 1.9 : 1.6) // px/s, so it reaches about the same height on any screen
    // Two cannons in the bottom corners, aimed up and inwards.
    const pieces = Array.from({ length: count }, (_, i) => {
      const left = i % 2 === 0
      const angle = 0.15 + Math.random() * 0.45 // from vertical
      const v = speed * (0.55 + Math.random() * 0.45)
      return {
        x: left ? 0 : w,
        y: h,
        vx: (left ? 1 : -1) * Math.sin(angle) * v,
        vy: -Math.cos(angle) * v,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 12,
        tilt: Math.random() * Math.PI,
        color: colors[i % colors.length] || '#888',
      }
    })

    let frame
    let start
    let last
    const tick = (now) => {
      start ??= now
      const dt = Math.min((now - (last ?? now)) / 1000, 0.05)
      last = now
      const t = (now - start) / duration
      if (t >= 1) {
        setOn(false)
        return
      }
      ctx.clearRect(0, 0, w, h)
      ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3
      for (const p of pieces) {
        p.vx *= 1 - 1.6 * dt // air drag
        p.vy = p.vy * (1 - 1.6 * dt) + h * 1.4 * dt // gravity
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += p.spin * dt
        p.tilt += 8 * dt
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rot)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, (p.size / 2) * Math.abs(Math.cos(p.tilt)) + 1)
        ctx.restore()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [on, id, big])

  if (!on) return null
  return createPortal(
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 1000 }}
    />,
    document.body,
  )
}
