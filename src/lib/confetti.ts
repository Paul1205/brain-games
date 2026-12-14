const COLORS = ['#5b5bd6', '#1f9d55', '#f5b700', '#e5484d', '#12a5c9', '#f76b15']

/**
 * A short burst of confetti over the whole page, drawn on a temporary canvas that removes itself.
 * Skipped for people who ask their system for reduced motion.
 */
export function launchConfetti(durationMs = 2600): void {
  if (typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.className = 'confetti'
  canvas.setAttribute('aria-hidden', 'true')
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas.remove()

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = (canvas.width = innerWidth * dpr)
  const h = (canvas.height = innerHeight * dpr)
  // two bursts from the lower corners, angled up and inwards
  const pieces = Array.from({ length: 160 }, (_, i) => {
    const left = i % 2 === 0
    const angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.9
    const speed = (14 + Math.random() * 12) * dpr
    return {
      x: left ? 0 : w,
      y: h * 0.85,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: (6 + Math.random() * 6) * dpr,
      color: COLORS[i % COLORS.length],
      spin: Math.random() * Math.PI,
      spinSpeed: (Math.random() - 0.5) * 0.3,
    }
  })

  const start = performance.now()
  const frame = (now: number) => {
    const elapsed = now - start
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, elapsed - durationMs * 0.7) / (durationMs * 0.3))
    for (const p of pieces) {
      p.vy += 0.45 * dpr // gravity
      p.vx *= 0.985 // air
      p.vy *= 0.985
      p.x += p.vx
      p.y += p.vy
      p.spin += p.spinSpeed
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.spin)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
      ctx.restore()
    }
    if (elapsed < durationMs) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
