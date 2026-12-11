<script setup lang="ts">
/**
 * Seasonal snow on one full-screen canvas under the header.
 *
 * - Flakes are white on the dark theme and a cool slate on the light one.
 *   Smaller flakes fall slower and fainter, a cheap sense of depth.
 * - They part around the cursor: a soft push that fades with distance.
 * - A click on empty space (not a link or a control) throws a puff of snow.
 * - Flakes that reach the top edge of the footer (`[data-snow-ground]`) settle
 *   there into a drift: a height per 6px column that slumps into its
 *   neighbours, so it grows into a soft uneven bank instead of spikes.
 *
 * Skipped entirely for visitors who prefer reduced motion, paused while the
 * tab is hidden.
 */
const {theme} = useTheme()
const canvas = ref<HTMLCanvasElement | null>(null)

const COLORS = {dark: '255, 255, 255', light: '120, 138, 165'} as const

/** cursor push: radius in px and peak speed in px/s */
const REPEL_RADIUS = 90
const REPEL_FORCE = 900
/** drift: column width, max height and the steepest step allowed between columns */
const BIN = 6
const DRIFT_MAX = 18
const SLOPE = 1.5

const INTERACTIVE = 'a, button, input, textarea, select, label, summary, [role="button"], [contenteditable]'

interface Flake {
  x: number
  y: number
  r: number
  speed: number
  drift: number
  phase: number
  alpha: number
  vx: number
  vy: number
}

interface Puff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  life: number
}

onMounted(() => {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!el || !ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return

  let width = 0
  let height = 0
  let flakes: Flake[] = []
  let puffs: Puff[] = []
  let drift = new Float32Array(0)
  let ground: Element | null = null
  let frame = 0
  let last = performance.now()
  const pointer = {x: 0, y: 0, active: false}

  const spawn = (anywhere: boolean): Flake => {
    const depth = Math.random() // 0 = far, 1 = near
    return {
      x: Math.random() * width,
      y: anywhere ? Math.random() * height : -10,
      r: 0.8 + depth * 2.2,
      speed: 20 + depth * 45,
      drift: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.35 + depth * 0.5,
      vx: 0,
      vy: 0
    }
  }

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2)
    const oldWidth = width
    width = innerWidth
    height = innerHeight
    el.width = width * dpr
    el.height = height * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const count = Math.min(140, Math.round((width * height) / 11000))
    flakes = flakes.slice(0, count)
    while (flakes.length < count) flakes.push(spawn(true))
    // a new width means new columns; mobile browsers resize on scroll (URL bar), keep the drift then
    if (width !== oldWidth) drift = new Float32Array(Math.ceil(width / BIN) + 1)
  }

  /** where the drift sits on screen, or null when the footer is out of view */
  const groundTop = () => {
    if (!ground?.isConnected) ground = document.querySelector('[data-snow-ground]')
    if (!ground) return null
    const top = ground.getBoundingClientRect().top
    return top > 0 && top < height + DRIFT_MAX ? top : null
  }

  const column = (x: number) => Math.min(drift.length - 1, Math.max(0, Math.floor(x / BIN)))

  const settle = (x: number, amount: number) => {
    const i = column(x)
    drift[i] = Math.min(DRIFT_MAX, drift[i]! + amount)
  }

  // snow slides off any column that stands too far above its neighbour
  const slump = () => {
    for (let i = 0; i < drift.length - 1; i++) {
      const diff = drift[i]! - drift[i + 1]!
      if (Math.abs(diff) <= SLOPE) continue
      const move = (diff - Math.sign(diff) * SLOPE) / 2
      drift[i] = drift[i]! - move
      drift[i + 1] = drift[i + 1]! + move
    }
  }

  const drawDrift = (top: number, color: string) => {
    ctx.beginPath()
    ctx.moveTo(0, top)
    ctx.lineTo(0, top - drift[0]!)
    // curves through column midpoints keep the bank soft
    for (let i = 1; i < drift.length; i++) {
      const x0 = (i - 1) * BIN
      const x1 = i * BIN
      ctx.quadraticCurveTo(x0, top - drift[i - 1]!, (x0 + x1) / 2, top - (drift[i - 1]! + drift[i]!) / 2)
    }
    ctx.lineTo(width, top)
    ctx.closePath()
    ctx.fillStyle = `rgba(${color}, 0.9)`
    ctx.fill()
  }

  const tick = (now: number) => {
    // clamp the step so a long frame (tab switch, jank) does not teleport flakes
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const color = COLORS[theme.value]
    const top = groundTop()
    const damping = Math.exp(-4 * dt)
    ctx.clearRect(0, 0, width, height)

    for (const f of flakes) {
      if (pointer.active) {
        const dx = f.x - pointer.x
        const dy = f.y - pointer.y
        const d = Math.hypot(dx, dy)
        if (d < REPEL_RADIUS && d > 0.1) {
          const push = (1 - d / REPEL_RADIUS) ** 2 * REPEL_FORCE * dt
          f.vx += (dx / d) * push
          f.vy += (dy / d) * push
        }
      }
      f.vx *= damping
      f.vy *= damping
      f.phase += dt * 0.8
      f.x += (Math.sin(f.phase) * f.drift + f.vx) * dt
      f.y += (f.speed + f.vy) * dt

      if (top !== null && f.y >= top - drift[column(f.x)]! && f.y < top + 20) {
        settle(f.x, f.r * 0.5)
        Object.assign(f, spawn(false))
      } else if (f.y > height + 10) {
        Object.assign(f, spawn(false))
      }
      if (f.x < -10) f.x = width + 10
      else if (f.x > width + 10) f.x = -10

      ctx.beginPath()
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${color}, ${f.alpha})`
      ctx.fill()
    }

    puffs = puffs.filter((p) => (p.life -= dt) > 0)
    for (const p of puffs) {
      p.vy += 420 * dt
      p.vx *= damping
      p.x += p.vx * dt
      p.y += p.vy * dt
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      ctx.fillStyle = `rgba(${color}, ${Math.min(1, p.life * 1.4)})`
      ctx.fill()
    }

    if (top !== null) {
      slump()
      drawDrift(top, color)
    }
    frame = requestAnimationFrame(tick)
  }

  const start = () => {
    cancelAnimationFrame(frame)
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  const onVisibility = () => (document.hidden ? cancelAnimationFrame(frame) : start())

  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.active = true
  }
  const onLeave = () => (pointer.active = false)
  // a finger that lifted should not keep pushing snow from where it was
  const onUp = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') pointer.active = false
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element | null)?.closest?.(INTERACTIVE)) return
    for (let i = 0; i < 16; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = 80 + Math.random() * 180
      puffs.push({
        x: e.clientX,
        y: e.clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 90,
        r: 1 + Math.random() * 1.8,
        life: 0.6 + Math.random() * 0.5
      })
    }
  }

  resize()
  start()
  addEventListener('resize', resize)
  addEventListener('pointermove', onMove, {passive: true})
  addEventListener('pointerdown', onDown, {passive: true})
  addEventListener('pointerup', onUp, {passive: true})
  addEventListener('pointercancel', onUp, {passive: true})
  document.documentElement.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    removeEventListener('resize', resize)
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerdown', onDown)
    removeEventListener('pointerup', onUp)
    removeEventListener('pointercancel', onUp)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    document.removeEventListener('visibilitychange', onVisibility)
  })
})
</script>

<template>
  <canvas ref="canvas" class="pointer-events-none fixed inset-0 z-[60] h-full w-full" aria-hidden="true" />
</template>
