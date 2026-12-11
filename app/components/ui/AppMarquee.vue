<script setup lang="ts">
const props = withDefaults(
  defineProps<{items: string[]; speed?: number; direction?: 1 | -1; separator?: string}>(),
  {speed: 60, direction: 1, separator: '✳'}
)

const track = ref<HTMLElement | null>(null)
const inner = ref<HTMLElement | null>(null)

// a belt of one copy leaves a gap once it scrolls by its own width, so there are
// as many copies as it takes to cover the track plus one more sliding in
const copies = ref(2)

onMounted(() => {
  const api = useMotion()
  if (!api || !inner.value || !track.value) return
  const {gsap, ScrollTrigger, reduced} = api
  if (reduced) return

  let tween: gsap.core.Tween | null = null
  let lastSize = ''

  const build = async () => {
    const unit = (inner.value?.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
    const view = track.value?.offsetWidth ?? 0
    if (!unit || !view) return

    const needed = Math.max(2, Math.ceil(view / unit) + 1)
    if (needed !== copies.value) {
      copies.value = needed
      await nextTick()
    }

    const size = `${unit}:${view}`
    if (size === lastSize && tween) return
    lastSize = size

    const timeScale = tween?.timeScale() ?? props.direction
    tween?.kill()
    tween = gsap.fromTo(inner.value, {x: 0}, {
      x: -unit,
      duration: unit / props.speed,
      ease: 'none',
      repeat: -1,
      modifiers: {
        x: (x: string) => `${gsap.utils.wrap(-unit, 0, parseFloat(x))}px`
      }
    })
    tween.timeScale(timeScale)
  }

  // widths are only right once the display font is in, and change with the viewport
  document.fonts.ready.then(build)
  const ro = new ResizeObserver(() => build())
  ro.observe(track.value)

  // scroll velocity speeds the belt up without ever flipping its base direction
  const st = ScrollTrigger.create({
    trigger: track.value,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self: any) => {
      if (!tween) return
      const v = gsap.utils.clamp(0, 3, Math.abs(self.getVelocity()) / 600)
      gsap.to(tween, {timeScale: props.direction * (1 + v), duration: 0.5, overwrite: true})
    }
  })

  onBeforeUnmount(() => {
    ro.disconnect()
    tween?.kill()
    st.kill()
  })
})
</script>

<template>
  <div ref="track" class="w-full overflow-hidden">
    <div ref="inner" class="flex w-max whitespace-nowrap will-change-transform">
      <span v-for="pass in copies" :key="pass" class="flex items-center">
        <span v-for="(item, i) in items" :key="`${pass}-${i}`" class="flex items-center">
          <span class="px-6"><slot :item="item">{{ item }}</slot></span>
          <span class="text-accent">{{ separator }}</span>
        </span>
      </span>
    </div>
  </div>
</template>
