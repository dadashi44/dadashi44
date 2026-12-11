<script setup lang="ts">
const {menuOpen} = useAppState()
const {festive} = useSeason()
const {t} = useI18n()
const localePath = useLocalePath()
const header = ref<HTMLElement | null>(null)
const route = useRoute()

const links = computed(() => [
  {label: t('nav.work'), to: localePath('/work')},
  {label: t('nav.about'), to: localePath('/about')},
  {label: t('nav.blog'), to: localePath('/blog')},
  {label: t('nav.contact'), to: localePath('/contact')}
])

onMounted(() => {
  const api = useMotion()
  if (!api || !header.value) return
  const {gsap, ScrollTrigger} = api

  // -140% instead of -100%: the garland hangs below the header and has to hide with it
  const show = gsap.from(header.value, {yPercent: -140, paused: true, duration: 0.5}).progress(1)

  const st = ScrollTrigger.create({
    start: 'top -120',
    end: 'max',
    onUpdate: (self: any) => {
      if (menuOpen.value) return
      self.direction === -1 ? show.play() : show.reverse()
    },
    onLeaveBack: () => show.play()
  })

  onBeforeUnmount(() => st.kill())
})

watch(
  menuOpen,
  (open) => {
    const api = useMotion()
    if (!api) return
    open ? api.lenis.stop() : api.lenis.start()
  },
  {flush: 'post'}
)
</script>

<template>
  <header
    ref="header"
    class="fixed inset-x-0 top-0 z-[80] border-b border-line/10 bg-surface/70 backdrop-blur-md"
  >
    <div class="container flex h-16 items-center justify-between lg:h-20">
      <NuxtLink
        v-cursor="'link'"
        :to="localePath('/')"
        class="group flex items-center gap-3"
        @click="menuOpen = false"
      >
        <span class="relative">
          <span class="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-ink">
            <span class="font-display text-sm leading-none text-surface">D</span>
          </span>
          <!-- seasonal: a Santa hat that sways on its brim -->
          <svg
            v-if="festive"
            viewBox="0 0 24 22"
            class="santa-hat pointer-events-none absolute -right-2 -top-3 h-[18px] w-5"
            aria-hidden="true"
          >
            <path d="M3 17C4 9 9 3 16 3c3 0 5 2 5.5 5.5L19 9c-1.5-1-3-.5-4 1.5L13 17z" fill="#d93a2b" />
            <path d="M16 3c3 0 5 2 5.5 5.5L19 9c-.5-2.5-1.5-4.5-3-6z" fill="#a82619" />
            <circle cx="20.5" cy="10" r="2.6" fill="#fff" stroke="rgb(10 10 10 / 0.15)" stroke-width="0.6" />
            <rect x="1" y="15.5" width="14.5" height="4.5" rx="2.25" fill="#fff" stroke="rgb(10 10 10 / 0.15)" stroke-width="0.6" />
          </svg>
        </span>
        <span class="font-display text-sm uppercase tracking-[0.28em]">dadashi</span>
      </NuxtLink>

      <nav class="hidden items-center gap-9 md:flex">
        <NuxtLink
          v-for="link in links"
          :key="link.to"
          v-cursor="'link'"
          :to="link.to"
          class="link-underline text-sm uppercase tracking-[0.18em]"
          :class="route.path.startsWith(link.to) ? 'text-ink' : 'text-ink-soft hover:text-ink'"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2 sm:gap-3">
        <LangSwitch />
        <SnowToggle v-if="festive" />
        <ThemeToggle />
        <button
          v-cursor="'link'"
          type="button"
          class="flex h-9 w-9 flex-col items-center justify-center gap-[5px] rounded-full border border-line/25 md:hidden"
          aria-controls="site-menu"
          :aria-expanded="menuOpen"
          :aria-label="t('nav.toggleMenu')"
          @click="menuOpen = !menuOpen"
        >
          <span
            class="block h-px w-4 bg-ink transition-transform duration-500 ease-expo"
            :class="menuOpen ? 'translate-y-[3px] rotate-45' : ''"
          />
          <span
            class="block h-px w-4 bg-ink transition-transform duration-500 ease-expo"
            :class="menuOpen ? '-translate-y-[3px] -rotate-45' : ''"
          />
        </button>
      </div>
    </div>
    <template v-if="festive">
      <GarlandLights :count="8" class="md:hidden" />
      <GarlandLights :count="16" class="hidden md:block" />
    </template>
  </header>
</template>

<style scoped>
/* pivots on the brim, so the tip with the pompom swings the most */
.santa-hat {
  transform-origin: 30% 85%;
  animation: hat-sway 2.8s ease-in-out infinite;
}

.group:hover .santa-hat {
  animation-duration: 0.9s;
}

@keyframes hat-sway {
  0%,
  100% {
    transform: rotate(14deg);
  }
  50% {
    transform: rotate(4deg);
  }
}
</style>
