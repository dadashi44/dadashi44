<script setup lang="ts">
/**
 * Turns the falling snow on and off; the choice is remembered. Shown only in
 * season. When off, the flake is struck through and the button dims.
 */
const {snow, setSnow} = useSeason()
const {t} = useI18n()
</script>

<template>
  <button
    v-cursor="'link'"
    type="button"
    class="group relative flex h-9 w-9 items-center justify-center rounded-full border border-line/25 transition-colors duration-300 hover:border-line/60"
    :aria-label="t('snow.toggle')"
    :aria-pressed="snow"
    @click="setSnow(!snow)"
  >
    <svg
      viewBox="0 0 20 20"
      class="h-[18px] w-[18px] transition-[transform,opacity] duration-700 ease-expo group-hover:rotate-[60deg]"
      :class="snow ? 'opacity-100' : 'opacity-50'"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <!-- three axes, each with a pair of little branches at both ends -->
      <g v-for="angle in [0, 60, 120]" :key="angle" :transform="`rotate(${angle} 10 10)`">
        <path d="M10 2.5v15" />
        <path d="M7.8 4.3 10 6.3l2.2-2M7.8 15.7l2.2-2 2.2 2" />
      </g>
    </svg>
    <!-- the strike-through for "off" -->
    <span
      class="absolute h-px w-5 rotate-45 bg-accent transition-transform duration-500 ease-expo"
      :class="snow ? 'scale-x-0' : 'scale-x-100'"
      aria-hidden="true"
    />
  </button>
</template>
