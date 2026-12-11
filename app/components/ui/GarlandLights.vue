<script setup lang="ts">
/**
 * Seasonal garland: a thin wire that sags between evenly spaced hooks, with
 * one accent-coloured bulb at the bottom of every sag. The wire stretches with
 * the viewport (non-scaling stroke), the bulbs are positioned in percent so
 * they always sit on it. Twinkle delays are derived from the index, not
 * random, so server and client render the same markup.
 */
const props = withDefaults(defineProps<{count?: number}>(), {count: 14})

// a quadratic sag with control point at SAG bottoms out at SAG / 2
const SAG = 22
const HEIGHT = 14

const wire = computed(() => {
  let d = 'M0 0'
  for (let i = 0; i < props.count; i++) d += ` Q${i * 100 + 50} ${SAG} ${(i + 1) * 100} 0`
  return d
})

const bulbs = computed(() =>
  Array.from({length: props.count}, (_, i) => ({
    left: `${((i + 0.5) / props.count) * 100}%`,
    delay: `${((i * 37) % 17) / 10}s`,
    duration: `${2.2 + ((i * 13) % 7) / 5}s`
  }))
)
</script>

<template>
  <div class="pointer-events-none absolute inset-x-0 top-full" :style="{height: `${HEIGHT + 10}px`}" aria-hidden="true">
    <svg
      :viewBox="`0 0 ${count * 100} ${HEIGHT}`"
      preserveAspectRatio="none"
      class="absolute inset-x-0 top-0 w-full"
      :style="{height: `${HEIGHT}px`}"
    >
      <path :d="wire" fill="none" class="stroke-line/30" stroke-width="1" vector-effect="non-scaling-stroke" />
    </svg>
    <span
      v-for="(bulb, i) in bulbs"
      :key="i"
      class="garland-bulb absolute"
      :style="{left: bulb.left, top: `${SAG / 2 - 1}px`, animationDelay: bulb.delay, animationDuration: bulb.duration}"
    />
  </div>
</template>

<style scoped>
/* a dark socket on top, the glowing bulb hanging under it */
.garland-bulb {
  width: 5px;
  height: 8px;
  margin-left: -2.5px;
  border-radius: 1px 1px 50% 50% / 1px 1px 60% 60%;
  background: linear-gradient(to bottom, rgb(var(--c-ink) / 0.5) 0 2px, rgb(var(--c-accent)) 2px);
  box-shadow: 0 3px 8px 1px rgb(var(--c-accent) / 0.55);
  animation: twinkle ease-in-out infinite;
}

@keyframes twinkle {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.35;
    box-shadow: 0 3px 4px 0 rgb(var(--c-accent) / 0.2);
  }
}
</style>
