'use client'
import { useEffect, useRef } from 'react'

/** Animated "network" background: drifting nodes, links, and data packets travelling between them. */
export default function HeroCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const colors = ['34,211,238', '167,139,250', '163,230,53', '251,113,133']
    let w = 0, h = 0, raf = 0, running = true
    type Node = { x: number; y: number; vx: number; vy: number; c: string; r: number }
    type Packet = { a: number; b: number; t: number; s: number; c: string }
    let nodes: Node[] = []
    const packets: Packet[] = []
    const LINK = 150

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      w = rect.width; h = rect.height
      canvas.width = w * dpr; canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const count = Math.round(Math.min(90, (w * h) / 14000))
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        c: colors[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * colors.length)],
        r: Math.random() * 1.6 + 0.8,
      }))
    }

    const frame = () => {
      ctx.clearRect(0, 0, w, h)
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy
        if (n.x < 0 || n.x > w) n.vx *= -1
        if (n.y < 0 || n.y > h) n.vy *= -1
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < LINK) {
            ctx.strokeStyle = `rgba(${a.c},${(1 - d / LINK) * 0.22})`
            ctx.lineWidth = 1
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
            if (!reduce && packets.length < 18 && Math.random() < 0.0009) packets.push({ a: i, b: j, t: 0, s: 0.006 + Math.random() * 0.01, c: a.c })
          }
        }
      }
      for (const n of nodes) {
        ctx.fillStyle = `rgba(${n.c},0.85)`
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill()
      }
      for (let k = packets.length - 1; k >= 0; k--) {
        const p = packets[k]
        const a = nodes[p.a], b = nodes[p.b]
        p.t += p.s
        if (!a || !b || p.t >= 1 || Math.hypot(a.x - b.x, a.y - b.y) > LINK) { packets.splice(k, 1); continue }
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t
        const g = ctx.createRadialGradient(x, y, 0, x, y, 10)
        g.addColorStop(0, `rgba(${p.c},0.95)`); g.addColorStop(1, `rgba(${p.c},0)`)
        ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill()
      }
      if (running && !reduce) raf = requestAnimationFrame(frame)
    }

    resize()
    frame()
    const ro = new ResizeObserver(() => { resize(); if (reduce) frame() })
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      const vis = e.isIntersecting && !document.hidden
      if (vis && !running) { running = true; raf = requestAnimationFrame(frame) }
      if (!vis) { running = false; cancelAnimationFrame(raf) }
    })
    io.observe(canvas)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [])

  return <canvas ref={ref} className="hero-canvas" aria-hidden="true" />
}
