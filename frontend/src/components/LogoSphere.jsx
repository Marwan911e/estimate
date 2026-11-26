import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { LOGOS, MONO } from './techIcons.js'
import { labelBox } from '../sphereLabel.js'

// Set when a logo is picked on the landing page; New Drill reads it.
export const PICK_KEY = 'estimate:pick'

// A 3D sphere of framework logos on a canvas.
// - Drag to spin it; it keeps turning with momentum, then settles to a slow drift.
// - Hover a logo: the sphere holds still, the logo and its links light up, its name shows.
// - Click a logo: onPick(name). The picked logo stays marked.
// - charge(true) pulls the sphere in (CTA hover). warp() collapses it (CTA click).
const NAMES = Object.keys(LOGOS).filter((n) => n !== 'HTML' && n !== 'CSS')
const COUNT = 72
const IDLE = 0.0012

const LogoSphere = forwardRef(function LogoSphere({ onPick, picked }, ref) {
  const canvasRef = useRef(null)
  const props = useRef({ onPick, picked })
  useEffect(() => {
    props.current = { onPick, picked }
  })
  const api = useRef({ charge: () => {}, warp: () => Promise.resolve() })
  useImperativeHandle(ref, () => ({
    charge: (on) => api.current.charge(on),
    warp: () => api.current.warp(),
  }))

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const paths = Object.fromEntries(NAMES.map((n) => [n, new Path2D(LOGOS[n].path)]))

    // Fibonacci sphere: even spread of points on a unit sphere.
    const golden = Math.PI * (3 - Math.sqrt(5))
    const pts = Array.from({ length: COUNT }, (_, i) => {
      const y = 1 - (i / (COUNT - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      return { x: Math.cos(golden * i) * r, y, z: Math.sin(golden * i) * r, name: NAMES[i % NAMES.length], delay: Math.random() * 900 }
    })
    // Two nearest neighbours per point, for the constellation lines.
    const links = []
    pts.forEach((p, i) => {
      pts
        .map((q, j) => [j, (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2])
        .filter(([j]) => j > i)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 2)
        .forEach(([j]) => links.push([i, j]))
    })

    const s = {
      w: 0, h: 0, cx: 0, cy: 0, R: 0,
      rotX: -0.3, rotY: 0, vx: 0, vy: IDLE,
      scale: 0, scaleV: 0,
      pointer: null, hovered: null, drag: null, charged: false, warpAt: 0, start: performance.now(),
      colors: {},
    }

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement)
      const v = (k, d) => cs.getPropertyValue(k).trim() || d
      s.colors = { surface: v('--surface', '#181b21'), line: v('--line', '#2c313a'), text: v('--text', '#ecedef'), accent: v('--accent', '#3557e8'), accentText: v('--accent-text', '#93a8ff') }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      s.w = canvas.clientWidth
      s.h = canvas.clientHeight
      canvas.width = s.w * dpr
      canvas.height = s.h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      s.cx = s.w / 2
      s.cy = s.h / 2
      s.R = Math.min(s.w, s.h) * (s.w < 720 ? 0.4 : 0.36)
      readColors()
    }

    let raf = 0
    const frame = (now) => {
      const t = now - s.start
      // Spring the sphere size toward its target.
      const target = s.warpAt ? 0 : s.charged ? 0.85 : 1
      s.scaleV += (target - s.scale) * (s.warpAt ? 0.05 : 0.02)
      s.scaleV *= s.warpAt ? 0.8 : 0.86
      s.scale += s.scaleV

      // Spin. While dragging, the pointer sets the velocity (see onMove).
      // Otherwise it eases back to a slow drift, or holds still over a logo.
      if (!s.drag && !reduce) {
        const still = s.hovered && !s.warpAt
        const tvy = still ? 0 : IDLE + (s.charged ? 0.004 : 0) + (s.warpAt ? 0.08 : 0)
        s.vx += (0 - s.vx) * (still ? 0.15 : 0.02)
        s.vy += (tvy - s.vy) * (still ? 0.15 : 0.02)
      }
      s.rotX += s.vx
      s.rotY += s.vy

      const cosX = Math.cos(s.rotX), sinX = Math.sin(s.rotX), cosY = Math.cos(s.rotY), sinY = Math.sin(s.rotY)
      const proj = pts.map((p, i) => {
        // Fly-in: each logo grows out of the centre with its own delay.
        const k = reduce ? 1 : Math.min(1, Math.max(0, (t - p.delay) / 1100))
        const land = 1 - Math.pow(1 - k, 3)
        const x1 = p.x * cosY - p.z * sinY
        const z1 = p.x * sinY + p.z * cosY
        const y2 = p.y * cosX - z1 * sinX
        const z2 = p.y * sinX + z1 * cosX
        const r = s.R * s.scale * (0.15 + 0.85 * land)
        const persp = 1 / (1 + z2 * 0.35)
        return { i, name: p.name, x: s.cx + x1 * r * persp, y: s.cy + y2 * r * persp, z: z2, persp, alpha: land }
      })

      // The logo under the pointer (front half only, not while dragging).
      let hovered = null
      if (s.pointer && !s.drag) {
        let best = 44
        for (const p of proj) {
          const d = Math.hypot(p.x - s.pointer.x, p.y - s.pointer.y)
          if (p.z < 0.2 && d < best) {
            best = d
            hovered = p
          }
        }
      }
      s.hovered = hovered
      const lit = new Set(hovered ? [hovered.i] : [])

      ctx.clearRect(0, 0, s.w, s.h)
      const { colors } = s

      // Constellation lines, fainter at the back. The hovered logo's links light up.
      for (const [a, b] of links) {
        const A = proj[a], B = proj[b]
        const on = hovered && (a === hovered.i || b === hovered.i)
        if (on) lit.add(a).add(b)
        ctx.lineWidth = on ? 1.5 : 1
        ctx.strokeStyle = on ? colors.accentText : colors.accent
        ctx.globalAlpha = (on ? 0.9 : 0.05 * ((2 - A.z - B.z) / 4)) * Math.min(A.alpha, B.alpha)
        ctx.beginPath()
        ctx.moveTo(A.x, A.y)
        ctx.lineTo(B.x, B.y)
        ctx.stroke()
      }

      // Logos, back to front.
      const picked = props.current.picked
      proj.sort((a, b) => b.z - a.z)
      let hoveredTile = 0
      for (const p of proj) {
        const front = (1 - p.z) / 2 // 0 back, 1 front
        const isHover = p === hovered
        const isPicked = p.name === picked
        const size = (18 + front * 22) * p.persp * (isHover ? 1.25 : 1)
        // The sphere stays in the background (45%). Hovered and picked logos show in full, the
        // hovered logo's neighbours at 80%, and everything else fades further while a logo is hovered.
        const strength = isHover || isPicked ? 1 : lit.has(p.i) ? 0.8 : hovered ? 0.2 : 0.45
        ctx.globalAlpha = p.alpha * (0.15 + front * 0.85) * strength
        if (isHover) hoveredTile = size * 1.7

        if (front > 0.45 || isPicked) {
          const tile = size * 1.7
          ctx.fillStyle = colors.surface
          ctx.strokeStyle = isHover || isPicked ? colors.accentText : colors.line
          ctx.lineWidth = isHover || isPicked ? 2 : 1
          ctx.beginPath()
          ctx.roundRect(p.x - tile / 2, p.y - tile / 2, tile, tile, tile * 0.28)
          ctx.fill()
          ctx.stroke()
        }
        if (isHover || isPicked) {
          ctx.shadowColor = colors.accent
          ctx.shadowBlur = 16
        }
        ctx.save()
        ctx.translate(p.x - size / 2, p.y - size / 2)
        ctx.scale(size / 24, size / 24)
        ctx.fillStyle = MONO.has(p.name) ? colors.text : '#' + LOGOS[p.name].hex
        ctx.fill(paths[p.name])
        ctx.restore()
        ctx.shadowBlur = 0
      }

      if (hovered) {
        ctx.globalAlpha = 1
        ctx.font = "500 13px 'JetBrains Mono', ui-monospace, monospace"
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const name = hovered.name === picked ? `${hovered.name} ✓` : hovered.name
        const box = labelBox(hovered, hoveredTile, ctx.measureText(name).width)
        ctx.fillStyle = colors.surface
        ctx.strokeStyle = colors.line
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(box.left, box.top, box.width, box.height, box.height / 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = colors.text
        ctx.fillText(name, hovered.x, box.textY)
      }
      ctx.globalAlpha = 1
      canvas.style.cursor = s.drag ? 'grabbing' : hovered ? 'pointer' : 'grab'
      raf = requestAnimationFrame(frame)
    }

    const local = (e) => {
      const r = canvas.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const onMove = (e) => {
      const p = local(e)
      if (s.drag) {
        const dx = p.x - s.pointer.x
        const dy = p.y - s.pointer.y
        s.drag.moved += Math.abs(dx) + Math.abs(dy)
        s.vy = dx * 0.006
        s.vx = dy * 0.006
      }
      s.pointer = p
    }
    const onDown = (e) => {
      if (e.target.closest('button, a, input, header')) return
      s.pointer = local(e)
      s.drag = { moved: 0, hovered: s.hovered }
    }
    const onUp = () => {
      if (!s.drag) return
      const { moved, hovered } = s.drag
      s.drag = null
      if (moved > 6) return // a drag, not a click: momentum carries on
      if (hovered) props.current.onPick?.(hovered.name)
    }
    const onLeave = () => {
      s.pointer = null
      s.drag = null
    }
    const themeObserver = new MutationObserver(readColors)
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    api.current = {
      charge: (on) => {
        s.charged = on
      },
      warp: () =>
        new Promise((resolve) => {
          if (reduce) return resolve()
          s.warpAt = performance.now()
          setTimeout(resolve, 520)
        }),
    }

    resize()
    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return <canvas ref={canvasRef} className="logo-sphere" aria-hidden="true" />
})

export default LogoSphere
